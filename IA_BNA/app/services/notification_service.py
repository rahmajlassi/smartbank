import os
import json
import uuid
from datetime import datetime
from typing import List, Optional

# ─── Chemin de persistance ────────────────────────────────────────────────────
BASE_DIR       = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
NOTIF_FILE     = os.path.join(BASE_DIR, "scripts", "notifications_db.json")

# ─── Base en mémoire ─────────────────────────────────────────────────────────
NOTIFICATIONS: List[dict] = []


# ─────────────────────────────────────────────────────────────────────────────
# PERSISTANCE
# ─────────────────────────────────────────────────────────────────────────────

def _save_notifications():
    try:
        os.makedirs(os.path.dirname(NOTIF_FILE), exist_ok=True)
        with open(NOTIF_FILE, "w", encoding="utf-8") as f:
            json.dump(NOTIFICATIONS, f, ensure_ascii=False, indent=2)
    except Exception as e:
        print(f"[notification_service] Erreur sauvegarde : {e}")


def load_notifications():
    global NOTIFICATIONS
    if os.path.exists(NOTIF_FILE):
        try:
            with open(NOTIF_FILE, encoding="utf-8") as f:
                data = json.load(f)
                NOTIFICATIONS.clear()
                NOTIFICATIONS.extend(data)
            print(f"[notification_service] {len(NOTIFICATIONS)} notifications chargées")
        except Exception as e:
            print(f"[notification_service] Erreur chargement : {e}")
    else:
        print(f"[notification_service] Fichier notifications créé : {NOTIF_FILE}")


# ─────────────────────────────────────────────────────────────────────────────
# TYPES DE NOTIFICATIONS
# ─────────────────────────────────────────────────────────────────────────────

class TypeNotification:
    SOUMISSION          = "SOUMISSION"           # Tarif soumis → Directeur
    PUBLICATION         = "PUBLICATION"           # Tarif publié → Conseillers
    ANOMALIE_IA         = "ANOMALIE_IA"           # Score IA < 50 → Responsable
    VALIDATION          = "VALIDATION"            # Tarif validé → Responsable
    REJET               = "REJET"                 # Tarif rejeté → Responsable
    IMPORT              = "IMPORT"                # Import BNA terminé → Admin
    SCORE_CRITIQUE      = "SCORE_CRITIQUE"        # Score < 30 → Alerte critique
    ALERTE_DIRECTEUR    = "ALERTE_DIRECTEUR"      # Action du Directeur sur une alerte IA → Responsable


class RoleDestinataire:
    DIRECTEUR           = "DIRECTEUR"
    RESPONSABLE_TAR     = "RESPONSABLE_TARIFAIRE"
    CONSEILLER          = "CONSEILLER_BANCAIRE"
    SUPER_ADMIN         = "SUPER_ADMIN"
    TOUS                = "TOUS"


# ─────────────────────────────────────────────────────────────────────────────
# CRÉATION DE NOTIFICATION
# ─────────────────────────────────────────────────────────────────────────────

def _creer_notification(
    type_notif:    str,
    titre:         str,
    message:       str,
    destinataire:  str,
    tarif_id:      Optional[str] = None,
    tarif_nature:  Optional[str] = None,
    score_ia:      Optional[float] = None,
    urgence:       str = "NORMALE",          # NORMALE | HAUTE | CRITIQUE
    emetteur:      str = "Système",
    meta:          Optional[dict] = None,
) -> dict:
    notif = {
        "id":            str(uuid.uuid4()),
        "type":          type_notif,
        "titre":         titre,
        "message":       message,
        "destinataire":  destinataire,       # rôle cible
        "tarif_id":      tarif_id,
        "tarif_nature":  tarif_nature,
        "score_ia":      score_ia,
        "urgence":       urgence,
        "emetteur":      emetteur,
        "lue":           False,
        "date_creation": datetime.now().isoformat(),
        "date_lecture":  None,
        "meta":          meta or {},
    }
    NOTIFICATIONS.append(notif)
    _save_notifications()
    print(f"[NOTIF] [{urgence}] {type_notif} → {destinataire} : {titre}")
    return notif


# ─────────────────────────────────────────────────────────────────────────────
# ÉVÉNEMENTS MÉTIER — fonctions appelées depuis main.py / alertes_service.py
# ─────────────────────────────────────────────────────────────────────────────

def notifier_soumission(tarif: dict, soumis_par: str = "Responsable Tarifaire") -> dict:
    """
    Appelée quand un tarif passe en EN_ATTENTE.
    → Notifie le Directeur.
    """
    nature  = tarif.get("natureOperation", "Tarif inconnu")
    score   = tarif.get("scoreIA", 0) or 0
    version = tarif.get("version", 1)

    return _creer_notification(
        type_notif   = TypeNotification.SOUMISSION,
        titre        = f"Tarif en attente de validation",
        message      = (
            f"Le tarif « {nature} » (v{version}) a été soumis pour validation "
            f"par {soumis_par}. Score IA : {round(score, 1)}/100. "
            f"Veuillez examiner et valider ou rejeter ce tarif."
        ),
        destinataire = RoleDestinataire.DIRECTEUR,
        tarif_id     = tarif.get("id"),
        tarif_nature = nature,
        score_ia     = score,
        urgence      = "HAUTE" if score < 60 else "NORMALE",
        emetteur     = soumis_par,
        meta         = {
            "version":   version,
            "assiette":  tarif.get("assiette", ""),
            "tarif_val": tarif.get("tarif", ""),
            "categorie": tarif.get("categorie", ""),
        }
    )


def notifier_publication(tarif: dict, publie_par: str = "Directeur") -> dict:
    """
    Appelée quand un tarif passe en PUBLIE.
    → Notifie tous les Conseillers Bancaires.
    """
    nature = tarif.get("natureOperation", "Tarif inconnu")

    return _creer_notification(
        type_notif   = TypeNotification.PUBLICATION,
        titre        = f"Nouveau tarif publié",
        message      = (
            f"Le tarif « {nature} » est désormais actif. "
            f"Catégorie : {tarif.get('categorie', 'N/A')}. "
            f"Valeur : {tarif.get('tarif', 'N/A')} (assiette : {tarif.get('assiette', 'N/A')}). "
            f"Merci de mettre à jour votre documentation client."
        ),
        destinataire = RoleDestinataire.CONSEILLER,
        tarif_id     = tarif.get("id"),
        tarif_nature = nature,
        urgence      = "NORMALE",
        emetteur     = publie_par,
        meta         = {
            "assiette":  tarif.get("assiette", ""),
            "tarif_val": tarif.get("tarif", ""),
            "categorie": tarif.get("categorie", ""),
            "version":   tarif.get("version", 1),
        }
    )


def notifier_anomalie_ia(tarif: dict, score: float, anomalies: list) -> dict:
    """
    Appelée quand le score IA est < 50 après analyse.
    → Alerte le Responsable Tarifaire (bloque la soumission).
    """
    nature  = tarif.get("natureOperation", "Tarif inconnu")
    urgence = "CRITIQUE" if score < 30 else "HAUTE"

    anomalies_texte = " | ".join(anomalies[:3]) if anomalies else "Anomalie non précisée"

    return _creer_notification(
        type_notif   = TypeNotification.ANOMALIE_IA if score >= 30 else TypeNotification.SCORE_CRITIQUE,
        titre        = f"⚠️ Anomalie détectée — Score {round(score, 1)}/100",
        message      = (
            f"Le tarif « {nature} » a obtenu un score de cohérence IA de "
            f"{round(score, 1)}/100, ce qui est insuffisant pour soumission "
            f"({'bloqué — score critique' if score < 30 else 'soumission bloquée'}). "
            f"Anomalies : {anomalies_texte}."
        ),
        destinataire = RoleDestinataire.RESPONSABLE_TAR,
        tarif_id     = tarif.get("id"),
        tarif_nature = nature,
        score_ia     = score,
        urgence      = urgence,
        emetteur     = "Module IA",
        meta         = {
            "anomalies":      anomalies,
            "seuil_blocage":  50,
            "tarif_val":      tarif.get("tarif", ""),
            "assiette":       tarif.get("assiette", ""),
        }
    )


def notifier_validation(tarif: dict, valide_par: str = "Directeur") -> dict:
    """
    Appelée quand un tarif passe en VALIDE.
    → Notifie le Responsable Tarifaire.
    """
    nature = tarif.get("natureOperation", "Tarif inconnu")

    return _creer_notification(
        type_notif   = TypeNotification.VALIDATION,
        titre        = f"✅ Tarif validé",
        message      = (
            f"Le tarif « {nature} » a été validé par {valide_par}. "
            f"Il peut maintenant être publié pour les conseillers bancaires."
        ),
        destinataire = RoleDestinataire.RESPONSABLE_TAR,
        tarif_id     = tarif.get("id"),
        tarif_nature = nature,
        urgence      = "NORMALE",
        emetteur     = valide_par,
    )


def notifier_rejet(tarif: dict, motif: str = "", rejete_par: str = "Directeur") -> dict:
    """
    Appelée quand un tarif est REJETÉ.
    → Notifie le Responsable Tarifaire avec le motif.
    """
    nature = tarif.get("natureOperation", "Tarif inconnu")

    return _creer_notification(
        type_notif   = TypeNotification.REJET,
        titre        = f"❌ Tarif rejeté",
        message      = (
            f"Le tarif « {nature} » a été rejeté par {rejete_par}. "
            f"Motif : {motif or 'Aucun motif précisé'}. "
            f"Veuillez corriger et soumettre à nouveau."
        ),
        destinataire = RoleDestinataire.RESPONSABLE_TAR,
        tarif_id     = tarif.get("id"),
        tarif_nature = nature,
        urgence      = "HAUTE",
        emetteur     = rejete_par,
        meta         = {"motif": motif},
    )


def notifier_action_directeur_sur_alerte(
    alerte:       dict,
    tarif:        Optional[dict],
    action:       str,
    commentaire:  Optional[str] = None,
) -> Optional[dict]:
    """
    Appelée quand le Directeur traite une alerte IA depuis l'écran
    "Alertes IA" (action = "revision_declenchee" ou "contact_responsable").
    N'envoie rien si action == "ignoree".
    → Notifie le Responsable Tarifaire.

    C'est la fonction qui remplace l'ancienne logique d'écriture directe
    dans un fichier séparé (notifications.json) côté alertes_service.py,
    afin que la notification arrive bien dans le même flux que celui lu
    par GET /api/notifications.
    """
    libelles = {
        "revision_declenchee": {
            "titre":   "🔄 Révision demandée par le Directeur",
            "urgence": "HAUTE",
        },
        "contact_responsable": {
            "titre":   "📩 Message du Directeur d'Agence",
            "urgence": "NORMALE",
        },
    }
    if action not in libelles:
        return None  # "ignoree" → pas de notification

    cfg       = libelles[action]
    nature    = tarif.get("natureOperation", "tarif inconnu") if tarif else alerte.get("titre", "")
    tarif_val = tarif.get("tarif", "") if tarif else ""

    if action == "revision_declenchee":
        message = (
            f"Le Directeur d'Agence a demandé une révision du tarif « {nature} » "
            f"({tarif_val}). Motif de l'alerte : {alerte.get('description', '')}."
        )
        if commentaire:
            message += f" Instructions du Directeur : {commentaire}"
    else:
        message = (
            f"Le Directeur d'Agence vous contacte au sujet du tarif « {nature} » "
            f"({tarif_val}). Alerte IA : {alerte.get('description', '')}."
        )
        if commentaire:
            message += f" Message : {commentaire}"

    return _creer_notification(
        type_notif   = TypeNotification.ALERTE_DIRECTEUR,
        titre        = cfg["titre"],
        message      = message,
        destinataire = RoleDestinataire.RESPONSABLE_TAR,
        tarif_id     = alerte.get("tarif_id"),
        tarif_nature = nature,
        urgence      = cfg["urgence"],
        emetteur     = "Directeur",
        meta         = {
            "alerte_id": alerte.get("id"),
            "action":    action,
        },
    )


def notifier_import(nb_tarifs: int, importe_par: str = "Système") -> dict:
    """
    Appelée après l'import du document BNA officiel.
    → Notifie le Super Admin et le Responsable.
    """
    return _creer_notification(
        type_notif   = TypeNotification.IMPORT,
        titre        = f"📥 Import BNA terminé — {nb_tarifs} tarifs chargés",
        message      = (
            f"L'import automatique du barème BNA officiel s'est terminé avec succès. "
            f"{nb_tarifs} tarifs ont été chargés en base. "
            f"Veuillez vérifier la cohérence des données importées."
        ),
        destinataire = RoleDestinataire.SUPER_ADMIN,
        urgence      = "NORMALE",
        emetteur     = importe_par,
        meta         = {"nb_tarifs": nb_tarifs},
    )


# ─────────────────────────────────────────────────────────────────────────────
# LECTURE & GESTION
# ─────────────────────────────────────────────────────────────────────────────

def get_notifications(
    destinataire:   Optional[str] = None,
    non_lues_only:  bool = False,
    urgence:        Optional[str] = None,
    limit:          int = 50,
) -> List[dict]:
    """Retourne les notifications filtrées, triées par date décroissante."""
    result = list(NOTIFICATIONS)

    if destinataire:
        result = [
            n for n in result
            if n["destinataire"] == destinataire
            or n["destinataire"] == RoleDestinataire.TOUS
        ]
    if non_lues_only:
        result = [n for n in result if not n["lue"]]
    if urgence:
        result = [n for n in result if n["urgence"] == urgence]

    result.sort(key=lambda x: x["date_creation"], reverse=True)
    return result[:limit]


def marquer_lue(notif_id: str) -> Optional[dict]:
    """Marque une notification comme lue."""
    for n in NOTIFICATIONS:
        if n["id"] == notif_id:
            n["lue"]          = True
            n["date_lecture"] = datetime.now().isoformat()
            _save_notifications()
            return n
    return None


def marquer_toutes_lues(destinataire: str) -> int:
    """Marque toutes les notifications d'un rôle comme lues."""
    count = 0
    for n in NOTIFICATIONS:
        if n["destinataire"] == destinataire and not n["lue"]:
            n["lue"]          = True
            n["date_lecture"] = datetime.now().isoformat()
            count += 1
    if count:
        _save_notifications()
    return count


def compter_non_lues(destinataire: str) -> dict:
    """Retourne le nombre de non-lues par urgence pour un rôle."""
    notifs = [
        n for n in NOTIFICATIONS
        if n["destinataire"] == destinataire and not n["lue"]
    ]
    return {
        "total":    len(notifs),
        "critique": sum(1 for n in notifs if n["urgence"] == "CRITIQUE"),
        "haute":    sum(1 for n in notifs if n["urgence"] == "HAUTE"),
        "normale":  sum(1 for n in notifs if n["urgence"] == "NORMALE"),
    }


def supprimer_notification(notif_id: str) -> bool:
    """Supprime une notification."""
    global NOTIFICATIONS
    avant = len(NOTIFICATIONS)
    NOTIFICATIONS = [n for n in NOTIFICATIONS if n["id"] != notif_id]
    if len(NOTIFICATIONS) < avant:
        _save_notifications()
        return True
    return False


# Chargement au démarrage
load_notifications()