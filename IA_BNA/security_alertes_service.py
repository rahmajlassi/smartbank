from datetime import datetime, timedelta

HEURE_DEBUT_SUSPECTE = 0
HEURE_FIN_SUSPECTE = 5
FENETRE_ECHECS_MINUTES = 15
SEUIL_ECHECS_MOYENNE = 3
SEUIL_ECHECS_ELEVEE = 5
NB_HISTORIQUE_MIN_HORAIRE = 3
NB_HISTORIQUE_MIN_IP = 3


def _parser_date_heure(date_heure_str: str) -> datetime:
    """
    Parse une chaîne ISO-8601 en gérant le cas où la partie fractionnaire
    dépasse 6 chiffres (Java/Spring produit parfois des nanosecondes,
    ex: '2026-08-31T16:50:07.579751500', que Python < 3.11 refuse).
    """
    if "." in date_heure_str:
        base, reste = date_heure_str.split(".", 1)
        # séparer la fraction de secondes d'un éventuel suffixe timezone
        i = 0
        while i < len(reste) and reste[i].isdigit():
            i += 1
        frac, tz = reste[:i], reste[i:]
        frac = (frac[:6]).ljust(6, "0") if frac else "000000"
        date_heure_str = f"{base}.{frac}{tz}"
    return datetime.fromisoformat(date_heure_str)


def detecter_anomalies(email: str, ip_address: str, date_heure_str: str, succes: bool, historique: list) -> list:
    anomalies = []
    date_heure = _parser_date_heure(date_heure_str)

    anomalies += _detecter_echecs_repetes(date_heure, succes, historique)
    anomalies += _detecter_horaire_inhabituel(date_heure, historique)
    anomalies += _detecter_ip_inhabituelle(ip_address, historique)
    anomalies += _detecter_localisation_inhabituelle(ip_address, historique)

    return anomalies


def _detecter_echecs_repetes(date_heure: datetime, succes: bool, historique: list) -> list:
    if succes:
        return []

    borne = date_heure - timedelta(minutes=FENETRE_ECHECS_MINUTES)
    echecs_recents = 1  # la tentative actuelle compte
    for h in historique:
        h_date = _parser_date_heure(h["dateHeure"])
        if h_date >= borne and not h["succes"]:
            echecs_recents += 1

    if echecs_recents >= SEUIL_ECHECS_ELEVEE:
        return [{
            "typeAnomalie": "ECHECS_REPETES",
            "description": f"{echecs_recents} échecs de connexion en moins de {FENETRE_ECHECS_MINUTES} minutes.",
            "severite": "ELEVEE"
        }]
    elif echecs_recents >= SEUIL_ECHECS_MOYENNE:
        return [{
            "typeAnomalie": "ECHECS_REPETES",
            "description": f"{echecs_recents} échecs de connexion en moins de {FENETRE_ECHECS_MINUTES} minutes.",
            "severite": "MOYENNE"
        }]
    return []


def _detecter_horaire_inhabituel(date_heure: datetime, historique: list) -> list:
    connexions_reussies = [h for h in historique if h["succes"]]
    if len(connexions_reussies) < NB_HISTORIQUE_MIN_HORAIRE:
        return []

    heure_actuelle = date_heure.hour
    if not (HEURE_DEBUT_SUSPECTE <= heure_actuelle <= HEURE_FIN_SUSPECTE):
        return []

    deja_connecte_a_cette_heure = any(
        HEURE_DEBUT_SUSPECTE <= _parser_date_heure(h["dateHeure"]).hour <= HEURE_FIN_SUSPECTE
        for h in connexions_reussies
    )

    if deja_connecte_a_cette_heure:
        return []

    return [{
        "typeAnomalie": "HORAIRE_INHABITUEL",
        "description": f"Connexion à {heure_actuelle}h, horaire jamais observé pour cet utilisateur.",
        "severite": "FAIBLE"
    }]


def _detecter_ip_inhabituelle(ip_address: str, historique: list) -> list:
    connexions_reussies = [h for h in historique if h["succes"]]
    if len(connexions_reussies) < NB_HISTORIQUE_MIN_IP:
        return []

    ips_connues = {h["ipAddress"] for h in connexions_reussies}
    if ip_address in ips_connues:
        return []

    return [{
        "typeAnomalie": "IP_INHABITUELLE",
        "description": f"Connexion depuis une adresse IP jamais utilisée par cet utilisateur ({ip_address}).",
        "severite": "MOYENNE"
    }]


def _prefixe_reseau(ip: str) -> str:
    parties = ip.split(".")
    return ".".join(parties[:2]) if len(parties) >= 2 else ip


def _detecter_localisation_inhabituelle(ip_address: str, historique: list) -> list:
    connexions_reussies = [h for h in historique if h["succes"]]
    if len(connexions_reussies) < NB_HISTORIQUE_MIN_IP:
        return []

    prefixe_actuel = _prefixe_reseau(ip_address)
    prefixes_connus = {_prefixe_reseau(h["ipAddress"]) for h in connexions_reussies}

    if prefixe_actuel in prefixes_connus:
        return []

    return [{
        "typeAnomalie": "LOCALISATION_INHABITUELLE",
        "description": "Connexion depuis un réseau/une zone géographique inhabituelle pour cet utilisateur.",
        "severite": "ELEVEE"
    }]