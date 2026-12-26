# C:\Users\HP\bna-project\IA_BNA\app\services\alertes_service.py

from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime
import uuid, json, os, re, hashlib

from app.services.notification_service import notifier_action_directeur_sur_alerte

BASE_DIR     = os.path.dirname(os.path.abspath(__file__))
PROJECT_ROOT = os.path.dirname(os.path.dirname(BASE_DIR))

TARIFS_DB_FILE  = os.path.join(PROJECT_ROOT, "app", "scripts", "tarifs_db.json")
ALERTES_DB_FILE = os.path.join(PROJECT_ROOT, "app", "scripts", "alertes_db.json")
CACHE_IA_FILE   = os.path.join(PROJECT_ROOT, "app", "scripts", "alertes_ia_cache.json")

# ── Config IA ─────────────────────────────────────────────────────
MODELE_IA = os.getenv("ALERTES_IA_MODEL", "claude-sonnet-5-5")

# ── Seuils (obsolescence = règle déterministe ; le reste = fallback) ──
SEUIL_VARIATION_BASSE       = 0.1
SEUIL_VARIATION_HAUTE       = 3.0
SEUIL_VARIATION_MOYENNE     = 0.5
SEUIL_OBSOLESCENCE_JOURS    = 365
SEUIL_OBSOLESCENCE_CRITIQUE = 730
SEUIL_SCORE_ANOMALIE        = 60
SEUIL_SCORE_ANOMALIE_HAUTE  = 30

TYPES_IA    = {"incoherence", "anomalie"}
GRAVITES_OK = {"haute", "moyenne"}

PROMPT_SYSTEME = """Tu es un auditeur tarifaire à la Banque Nationale Agricole (Tunisie).
On te donne un tarif bancaire (avec son historique et son score de cohérence IA).
Détecte uniquement les problèmes réels :
- "incoherence" : variation brutale ou illogique entre l'ancien et le nouveau tarif,
  unité/format incompatible (ex. % devenu montant fixe sans justification), valeur aberrante.
- "anomalie" : score de cohérence IA bas, ou tarif suspect par rapport à la nature de l'opération.
Sois sobre : si le tarif est normal, renvoie une liste vide.
Réponds UNIQUEMENT par un tableau JSON, sans texte ni balises markdown :
[{"type": "incoherence|anomalie", "gravite": "haute|moyenne",
  "titre": "...", "description": "... (en français, 1 à 2 phrases, chiffres à l'appui)"}]"""


# ── Schémas Pydantic ──────────────────────────────────────────────

class Alerte(BaseModel):
    id: str
    type: str
    gravite: str
    tarif_id: str
    titre: str
    description: str
    date_creation: str
    statut: str = "nouvelle"
    action_prise: Optional[str] = None
    commentaire_directeur: Optional[str] = None
    date_traitement: Optional[str] = None


class TraitementAlerte(BaseModel):
    action: str       # "revision_declenchee" | "contact_responsable" | "ignoree"
    commentaire: Optional[str] = None


# ── Persistance ───────────────────────────────────────────────────

def _charger_json(chemin: str, defaut=None):
    defaut = [] if defaut is None else defaut
    if not os.path.exists(chemin):
        return defaut
    with open(chemin, "r", encoding="utf-8") as f:
        try:
            return json.load(f)
        except json.JSONDecodeError:
            return defaut


def _sauver_json(chemin: str, data):
    os.makedirs(os.path.dirname(chemin), exist_ok=True)
    with open(chemin, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2, default=str)


def charger_alertes()        -> List[dict]: return _charger_json(ALERTES_DB_FILE)
def sauver_alertes(a)                     : _sauver_json(ALERTES_DB_FILE, a)
def charger_tarifs()         -> List[dict]: return _charger_json(TARIFS_DB_FILE)


# ── Utilitaires ───────────────────────────────────────────────────

def _alerte_existe_active(alertes: List[dict], tarif_id: str, type_alerte: str) -> bool:
    return any(
        a["tarif_id"] == tarif_id
        and a["type"] == type_alerte
        and a["statut"] in ("nouvelle", "en_cours")
        for a in alertes
    )


def _nouvelle_alerte(tarif: dict, type_alerte: str, gravite: str,
                     titre: str, description: str) -> dict:
    return {
        "id": str(uuid.uuid4()), "type": type_alerte, "gravite": gravite,
        "tarif_id": tarif["id"], "titre": titre, "description": description,
        "date_creation": datetime.now().isoformat(), "statut": "nouvelle",
        "action_prise": None, "commentaire_directeur": None, "date_traitement": None,
    }


def _hash_tarif(tarif: dict) -> str:
    return hashlib.sha256(
        json.dumps(tarif, sort_keys=True, ensure_ascii=False, default=str).encode()
    ).hexdigest()


# ── Détection IA ──────────────────────────────────────────────────

_client = None

def _get_client():
    global _client
    if _client is None:
        from anthropic import Anthropic          # pip install anthropic
        _client = Anthropic()                    # lit ANTHROPIC_API_KEY
    return _client


def _analyser_tarif_ia(tarif: dict) -> List[dict]:
    """Appelle le LLM. Lève une exception en cas d'échec (gérée par l'appelant)."""
    contenu = {
        "natureOperation":  tarif.get("natureOperation"),
        "tarif_actuel":     tarif.get("tarif"),
        "dateModification": tarif.get("dateModification"),
        "scoreIA":          tarif.get("scoreIA"),
        "historique":       tarif.get("historique", [])[-5:],   # 5 dernières entrées
    }
    rep = _get_client().messages.create(
        model=MODELE_IA,
        max_tokens=800,
        system=PROMPT_SYSTEME,
        messages=[{"role": "user",
                   "content": json.dumps(contenu, ensure_ascii=False, default=str)}],
    )
    texte = "".join(b.text for b in rep.content if b.type == "text")
    texte = re.sub(r"^```(?:json)?|```$", "", texte.strip(), flags=re.MULTILINE).strip()
    resultats = json.loads(texte)

    valides = []
    for r in resultats if isinstance(resultats, list) else []:
        if r.get("type") in TYPES_IA and r.get("gravite") in GRAVITES_OK:
            valides.append(r)
    return valides


# ── Détection par règles (fallback + obsolescence) ────────────────

def _extraire_valeur(tarif_str: Optional[str]) -> Optional[float]:
    if not tarif_str or tarif_str.strip().upper() == "FRANCO":
        return None
    match = re.search(r'(\d+[,.]?\d*)', tarif_str.replace(',', '.'))
    return float(match.group(1)) if match else None


def _regles_incoherence(tarif: dict) -> Optional[dict]:
    historique = tarif.get("historique", [])
    if not historique:
        return None
    dernier  = historique[-1]
    ancienne = _extraire_valeur(dernier.get("ancienTarif", ""))
    nouvelle = _extraire_valeur(tarif.get("tarif", ""))
    if ancienne is None or nouvelle is None or ancienne == 0:
        return None
    ratio = nouvelle / ancienne
    variation_pct = abs(nouvelle - ancienne) / ancienne
    if ratio < SEUIL_VARIATION_BASSE or ratio > SEUIL_VARIATION_HAUTE:
        gravite = "haute"
    elif variation_pct > SEUIL_VARIATION_MOYENNE:
        gravite = "moyenne"
    else:
        return None
    return _nouvelle_alerte(
        tarif, "incoherence", gravite,
        f"Incohérence tarifaire — {tarif.get('natureOperation', 'tarif')}",
        f"Le tarif est passé de {dernier.get('ancienTarif')} à {tarif.get('tarif')} "
        f"({variation_pct*100:.1f}% de variation), ce qui dépasse le seuil réglementaire.",
    )


def _regles_anomalie(tarif: dict) -> Optional[dict]:
    score = tarif.get("scoreIA")
    if score is None or score >= SEUIL_SCORE_ANOMALIE:
        return None
    gravite = "haute" if score < SEUIL_SCORE_ANOMALIE_HAUTE else "moyenne"
    return _nouvelle_alerte(
        tarif, "anomalie", gravite,
        f"Anomalie détectée — {tarif.get('natureOperation', 'tarif')}",
        f"Le score de cohérence IA est anormalement bas ({score}/100).",
    )


def _detecter_obsolescence(tarif: dict, alertes: List[dict]) -> Optional[dict]:
    date_str = tarif.get("dateModification")
    if not date_str:
        return None
    try:
        date_mod = datetime.fromisoformat(date_str)
    except ValueError:
        return None
    jours = (datetime.now() - date_mod).days
    if jours < SEUIL_OBSOLESCENCE_JOURS:
        return None
    if _alerte_existe_active(alertes, tarif["id"], "obsolescence"):
        return None
    gravite = "haute" if jours >= SEUIL_OBSOLESCENCE_CRITIQUE else "moyenne"
    return _nouvelle_alerte(
        tarif, "obsolescence", gravite,
        f"Tarif obsolète — {tarif.get('natureOperation', 'tarif')}",
        f"Ce tarif n'a pas été mis à jour depuis {jours} jours.",
    )


# ── Génération ────────────────────────────────────────────────────

def _detecter_ia_ou_regles(tarif: dict) -> List[dict]:
    """IA d'abord ; en cas d'erreur (clé absente, réseau, JSON invalide) -> règles."""
    try:
        return [
            _nouvelle_alerte(tarif, r["type"], r["gravite"],
                             r.get("titre") or f"{r['type'].capitalize()} — {tarif.get('natureOperation', 'tarif')}",
                             r.get("description", ""))
            for r in _analyser_tarif_ia(tarif)
        ]
    except Exception as e:
        print(f"[alertes] IA indisponible pour le tarif {tarif.get('id')} : {e} -> règles")
        return [a for a in (_regles_incoherence(tarif), _regles_anomalie(tarif)) if a]


def generer_alertes() -> List[dict]:
    tarifs  = charger_tarifs()
    alertes = charger_alertes()
    cache   = _charger_json(CACHE_IA_FILE, defaut={})
    nouvelles: List[dict] = []

    for tarif in tarifs:
        # 1) Obsolescence : déterministe
        a = _detecter_obsolescence(tarif, alertes + nouvelles)
        if a:
            nouvelles.append(a)

        # 2) Incohérence / anomalie : IA, seulement si le tarif a changé
        h = _hash_tarif(tarif)
        if cache.get(tarif["id"]) == h:
            continue
        for a in _detecter_ia_ou_regles(tarif):
            if not _alerte_existe_active(alertes + nouvelles, tarif["id"], a["type"]):
                nouvelles.append(a)
        cache[tarif["id"]] = h

    _sauver_json(CACHE_IA_FILE, cache)
    if nouvelles:
        alertes.extend(nouvelles)
        sauver_alertes(alertes)
    return alertes


# ── API publique (inchangée) ──────────────────────────────────────

def get_alertes(statut: Optional[str] = None, type_alerte: Optional[str] = None) -> List[dict]:
    alertes = generer_alertes()
    if statut:      alertes = [a for a in alertes if a["statut"] == statut]
    if type_alerte: alertes = [a for a in alertes if a["type"]   == type_alerte]
    return sorted(alertes, key=lambda a: a["date_creation"], reverse=True)


def get_alerte_par_id(alerte_id: str) -> Optional[dict]:
    return next((a for a in charger_alertes() if a["id"] == alerte_id), None)


def traiter_alerte(alerte_id: str, traitement: TraitementAlerte) -> Optional[dict]:
    alertes = charger_alertes()
    for a in alertes:
        if a["id"] != alerte_id:
            continue
        a["action_prise"]          = traitement.action
        a["commentaire_directeur"] = traitement.commentaire
        a["date_traitement"]       = datetime.now().isoformat()
        a["statut"] = "ignoree" if traitement.action == "ignoree" else "traitee"
        sauver_alertes(alertes)

        tarif = next((t for t in charger_tarifs() if t["id"] == a["tarif_id"]), None)
        notifier_action_directeur_sur_alerte(
            alerte=a, tarif=tarif,
            action=traitement.action, commentaire=traitement.commentaire,
        )
        return a
    return None


def get_statistiques() -> dict:
    alertes     = get_alertes()
    par_type    = {}
    par_gravite = {}
    nouvelles   = 0
    for a in alertes:
        par_type[a["type"]]       = par_type.get(a["type"], 0) + 1
        par_gravite[a["gravite"]] = par_gravite.get(a["gravite"], 0) + 1
        if a["statut"] == "nouvelle":
            nouvelles += 1
    return {"total": len(alertes), "nouvelles": nouvelles,
            "par_type": par_type, "par_gravite": par_gravite}