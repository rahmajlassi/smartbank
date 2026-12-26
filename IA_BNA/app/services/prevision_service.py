import json
import os
import re
from datetime import datetime
from typing import List, Dict, Optional

from app.services.prevision_ia import (
    analyser_prevision,
    estimer_elasticite,
    ELASTICITE_DEFAUT,
)

_BASE_DIR = os.path.dirname(__file__)  # .../app/services

TARIFS_DB_PATH = os.path.join(_BASE_DIR, "..", "scripts", "tarifs_db.json")
VOLUMES_DB_PATH = os.path.join(_BASE_DIR, "..", "data", "volumes_operations.json")

DEFAULT_VOLUME_MENSUEL = 500
DEFAULT_TAUX_CROISSANCE = 0.01

STATUTS_ACTIFS = ("PUBLIE", "VALIDE")


def _charger_json(path: str, defaut):
    if not path or not os.path.exists(path):
        return defaut
    with open(path, "r", encoding="utf-8") as f:
        return json.load(f)


def _sauvegarder_json(path: str, data):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)


def _charger_tarifs() -> List[dict]:
    if not os.path.exists(TARIFS_DB_PATH):
        print(f"[prevision_service] ⚠ tarifs_db.json introuvable : {TARIFS_DB_PATH}")
        return []
    data = _charger_json(TARIFS_DB_PATH, [])
    if isinstance(data, dict) and "tarifs" in data:
        return data["tarifs"]
    return data


def _extraire_valeur_numerique(tarif_str: str) -> float:
    """Extrait une valeur numérique d'une chaîne de tarif type '55D + RFJ', '0.5% Min 30D', 'FRANCO'."""
    if not tarif_str or tarif_str.strip().upper() == "FRANCO":
        return 0.0
    match = re.search(r'(\d+[,.]?\d*)', tarif_str.replace(',', '.'))
    return float(match.group(1)) if match else 0.0


def _obtenir_volumes_agence(agence_id: str) -> dict:
    volumes = _charger_json(VOLUMES_DB_PATH, {})
    if agence_id not in volumes:
        volumes[agence_id] = {"categories": {}}
        _sauvegarder_json(VOLUMES_DB_PATH, volumes)
    return volumes[agence_id]


def _obtenir_volume_categorie(volumes_agence: dict, categorie: str) -> dict:
    cat = volumes_agence.get("categories", {}).get(categorie)
    if cat is None:
        return {
            "volume_mensuel_moyen": DEFAULT_VOLUME_MENSUEL,
            "taux_croissance_mensuel": DEFAULT_TAUX_CROISSANCE
        }
    return cat


def _ajouter_mois(date: datetime, n: int) -> datetime:
    mois_total = date.month - 1 + n
    annee = date.year + mois_total // 12
    mois = mois_total % 12 + 1
    jour = min(date.day, 28)
    return date.replace(year=annee, month=mois, day=jour)


# ─────────────────────────────────────────────────────────────────
# PRÉVISION PAR AGENCE  (+ analyse IA)
# ─────────────────────────────────────────────────────────────────

def calculer_prevision_agence(agence_id: str, nb_mois: int = 6, avec_ia: bool = True) -> dict:
    tarifs = _charger_tarifs()

    tarifs_actifs = [
        t for t in tarifs
        if t.get("statut", "").upper() in STATUTS_ACTIFS
    ]

    volumes_agence = _obtenir_volumes_agence(agence_id)

    tarifs_par_categorie: Dict[str, List[dict]] = {}
    for t in tarifs_actifs:
        cat = t.get("categorie", "Non classé")
        tarifs_par_categorie.setdefault(cat, []).append(t)

    previsions_par_categorie = []
    revenu_mensuel_actuel_total = 0.0
    date_courante = datetime.now()

    for categorie, liste_tarifs in tarifs_par_categorie.items():
        volume_info = _obtenir_volume_categorie(volumes_agence, categorie)
        volume_mensuel = volume_info["volume_mensuel_moyen"]
        taux_croissance = volume_info["taux_croissance_mensuel"]

        nb_tarifs = len(liste_tarifs) or 1
        valeur_moyenne_tarif = sum(
            _extraire_valeur_numerique(t.get("tarif", "")) for t in liste_tarifs
        ) / nb_tarifs
        revenu_mensuel_actuel = valeur_moyenne_tarif * volume_mensuel
        revenu_mensuel_actuel_total += revenu_mensuel_actuel

        projection_mois = []
        for i in range(1, nb_mois + 1):
            mois_date = _ajouter_mois(date_courante, i)
            volume_projete = volume_mensuel * ((1 + taux_croissance) ** i)
            revenu_projete = valeur_moyenne_tarif * volume_projete
            projection_mois.append({
                "mois": mois_date.strftime("%Y-%m"),
                "volume_estime": round(volume_projete, 2),
                "revenu_estime": round(revenu_projete, 2)
            })

        previsions_par_categorie.append({
            "categorie": categorie,
            "nb_tarifs_actifs": nb_tarifs,
            "valeur_moyenne_tarif": round(valeur_moyenne_tarif, 3),
            "volume_mensuel_actuel": volume_mensuel,
            "taux_croissance_mensuel": taux_croissance,
            "revenu_mensuel_actuel": round(revenu_mensuel_actuel, 2),
            "projection": projection_mois
        })

    revenu_total_periode = sum(
        p["revenu_estime"]
        for cat in previsions_par_categorie
        for p in cat["projection"]
    )

    resultat = {
        "agence_id": agence_id,
        "date_calcul": datetime.now().isoformat(),
        "nb_mois_projection": nb_mois,
        "revenu_mensuel_actuel_total": round(revenu_mensuel_actuel_total, 2),
        "revenu_total_periode_projetee": round(revenu_total_periode, 2),
        "revenu_moyen_mensuel_projete": round(revenu_total_periode / nb_mois, 2) if nb_mois else 0,
        "categories": previsions_par_categorie,
        "analyse_ia": None,
    }

    # Analyse IA (synthèse, vigilance, recommandations) — jamais bloquante
    if avec_ia and previsions_par_categorie:
        resultat["analyse_ia"] = analyser_prevision(resultat)

    return resultat


# ─────────────────────────────────────────────────────────────────
# SIMULATION D'IMPACT  (+ élasticité-prix estimée par l'IA)
# ─────────────────────────────────────────────────────────────────

def simuler_impact_tarif(tarif_id: str, nouvelle_valeur: float,
                         nb_mois: int = 6, avec_ia: bool = True) -> dict:
    tarifs = _charger_tarifs()
    tarif = next((t for t in tarifs if t.get("id") == tarif_id), None)
    if tarif is None:
        raise ValueError(f"Tarif {tarif_id} introuvable")

    categorie = tarif.get("categorie", "Non classé")
    valeur_actuelle = _extraire_valeur_numerique(tarif.get("tarif", ""))

    volumes_agence = _obtenir_volumes_agence("default")
    volume_info = _obtenir_volume_categorie(volumes_agence, categorie)
    volume_mensuel = volume_info["volume_mensuel_moyen"]
    taux_croissance = volume_info["taux_croissance_mensuel"]

    # ── Réaction du volume au changement de prix ──────────────────
    if valeur_actuelle > 0 and nouvelle_valeur > 0:
        if avec_ia:
            elast = estimer_elasticite(
                tarif.get("natureOperation", ""), categorie,
                valeur_actuelle, nouvelle_valeur,
            )
        else:
            elast = {"elasticite": ELASTICITE_DEFAUT,
                     "explication": "Élasticité par défaut appliquée.", "source": "defaut"}
        facteur_volume = (nouvelle_valeur / valeur_actuelle) ** elast["elasticite"]
    else:
        # tarif actuel nul (FRANCO) ou nouvelle valeur nulle : pas de ratio de prix exploitable
        elast = {"elasticite": 0.0,
                 "explication": "Élasticité non applicable (tarif actuel ou proposé nul).",
                 "source": "n/a"}
        facteur_volume = 1.0

    projection_avant = []
    projection_apres = []
    date_courante = datetime.now()

    for i in range(1, nb_mois + 1):
        mois_date = _ajouter_mois(date_courante, i)
        volume_projete = volume_mensuel * ((1 + taux_croissance) ** i)
        revenu_avant = valeur_actuelle * volume_projete
        revenu_apres = nouvelle_valeur * volume_projete * facteur_volume
        projection_avant.append({"mois": mois_date.strftime("%Y-%m"), "revenu_estime": round(revenu_avant, 2)})
        projection_apres.append({"mois": mois_date.strftime("%Y-%m"), "revenu_estime": round(revenu_apres, 2)})

    total_avant = sum(p["revenu_estime"] for p in projection_avant)
    total_apres = sum(p["revenu_estime"] for p in projection_apres)
    ecart = total_apres - total_avant
    ecart_pourcentage = (ecart / total_avant * 100) if total_avant else 0

    return {
        "tarif_id": tarif_id,
        "categorie": categorie,
        "valeur_actuelle": valeur_actuelle,
        "nouvelle_valeur": nouvelle_valeur,
        "nb_mois_projection": nb_mois,
        "revenu_total_avant": round(total_avant, 2),
        "revenu_total_apres": round(total_apres, 2),
        "ecart_revenu": round(ecart, 2),
        "ecart_pourcentage": round(ecart_pourcentage, 2),
        "elasticite_ia": elast["elasticite"],
        "explication_ia": elast["explication"],
        "source_ia": elast["source"],
        "facteur_volume": round(facteur_volume, 4),
        "projection_avant": projection_avant,
        "projection_apres": projection_apres
    }