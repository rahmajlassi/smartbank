from fastapi import FastAPI, Query, HTTPException, Header
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional, List
import json, os, re, uuid
from datetime import datetime
from groq import Groq
from dotenv import load_dotenv

from app.scripts.chatbot_bna import poser_question_ia as _chatbot_ia
from app.services.notification_service import (
    notifier_soumission, notifier_publication, notifier_anomalie_ia,
    notifier_validation, notifier_rejet, notifier_import,
    get_notifications, marquer_lue, marquer_toutes_lues,
    compter_non_lues, supprimer_notification, load_notifications
)
from app.services.alertes_service import (
    get_alertes, get_alerte_par_id, traiter_alerte,
    get_statistiques as get_statistiques_alertes,
    TraitementAlerte,
)
from tarif_score_router import create_validation_router
from routes_previsions import router as previsions_router
from app.api.routers.conseiller_grille_routes import create_grille_router
from routes_auditeur import create_auditeur_router
from routes_rapport_conformite import create_rapport_router
from routes_analyse_ia import create_analyse_ia_router
from security_alertes_router import router as security_alertes_router
from app.metrics_middleware import setup_metrics
from devops_router import router as devops_router

load_dotenv()

# ─────────────────────────────────────────────────────────────────
# APPLICATION — instance unique
# ─────────────────────────────────────────────────────────────────
app = FastAPI(title="BNA SmartBank API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Prometheus middleware + endpoint /metrics
setup_metrics(app)

client = None
if client is None:
    print("⚠️  GROQ_API_KEY absente : l'analyse IA Groq est désactivée (règles locales seulement).")

# ─────────────────────────────────────────────────────────────────
# CHARGEMENT JSON SOURCE
# ─────────────────────────────────────────────────────────────────
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
JSON_SRC = os.path.join(BASE_DIR, "app", "scripts", "resultat_final.json")

raw_data = {}
if os.path.exists(JSON_SRC):
    with open(JSON_SRC, encoding="utf-8") as f:
        raw_data = json.load(f)
    print(f"✅ resultat_final.json chargé : {JSON_SRC}")
else:
    print(f"⚠️  resultat_final.json introuvable : {JSON_SRC}")

# ─────────────────────────────────────────────────────────────────
# PERSISTANCE JSON
# ─────────────────────────────────────────────────────────────────
DATA_FILE = os.path.join(BASE_DIR, "app", "scripts", "tarifs_db.json")
TARIFS_DB: List[dict] = []


def save_db():
    try:
        with open(DATA_FILE, 'w', encoding='utf-8') as f:
            json.dump(TARIFS_DB, f, ensure_ascii=False, indent=2)
    except Exception as e:
        print(f"[save_db] Erreur sauvegarde: {e}")


# Routers qui dépendent de TARIFS_DB (liste partagée par référence)
app.include_router(previsions_router)
app.include_router(create_grille_router(TARIFS_DB))
app.include_router(create_auditeur_router(TARIFS_DB))
app.include_router(create_rapport_router(TARIFS_DB))
app.include_router(create_analyse_ia_router(TARIFS_DB))
app.include_router(create_validation_router(TARIFS_DB, save_db))
app.include_router(security_alertes_router)
app.include_router(devops_router)


def load_db():
    if os.path.exists(DATA_FILE):
        try:
            with open(DATA_FILE, encoding='utf-8') as f:
                loaded = json.load(f)
            TARIFS_DB.clear()
            TARIFS_DB.extend(loaded)
            print(f"[load_db] {len(TARIFS_DB)} tarifs chargés depuis {DATA_FILE}")
        except Exception as e:
            print(f"[load_db] Erreur: {e} — initialisation depuis JSON source")
            TARIFS_DB.clear()
            _init_tarifs_db()
            save_db()
    else:
        print(f"[load_db] {DATA_FILE} introuvable — initialisation depuis JSON source")
        _init_tarifs_db()
        save_db()

# ─────────────────────────────────────────────────────────────────
# MODÈLES PYDANTIC
# ─────────────────────────────────────────────────────────────────
class TarifAnalyse(BaseModel):
    id: Optional[str] = None
    natureOperation: str
    assiette: str
    tarif: str
    categorie: Optional[str] = None


class ResultatAnalyse(BaseModel):
    anomalies: List[str]
    score_coherence: float
    recommandations: List[str]
    statut: str


class TarifModel(BaseModel):
    id: Optional[str] = None
    natureOperation: str
    assiette: str
    tarif: str
    categorie: str
    statut: Optional[str] = "BROUILLON"
    version: Optional[int] = 1
    modifiePar: Optional[str] = "Système"
    dateModification: Optional[str] = ""
    datePublication: Optional[str] = None
    historique: Optional[List] = []
    actif: Optional[bool] = True
    scoreIA: Optional[float] = None

# ─────────────────────────────────────────────────────────────────
# DONNÉES & HELPERS
# ─────────────────────────────────────────────────────────────────
def flatten(data):
    result = []
    for img, rows in data.items():
        for row in rows:
            if row.get("ASSIETTE") or row.get("TARIF"):
                result.append({
                    "source":   img,
                    "nature":   row.get("NATURE D'OPERATION", "") or "",
                    "assiette": row.get("ASSIETTE", "") or "",
                    "tarif":    row.get("TARIF", "") or "",
                })
    return result


ALL_OPS = flatten(raw_data)


def _score(o: dict, defaut: float = 100.0) -> float:
    """Retourne le score IA, en gardant 0 comme vraie valeur (pas comme 'absent')."""
    s = o.get("scoreIA")
    return defaut if s is None else s


def get_categorie(nature: str) -> str:
    n = (nature or "").strip().upper()
    if any(k in n for k in ["EFFET", "ESCOMPTE", "IMPAY", "PROTET"]):
        return "Opérations sur effets"
    if any(k in n for k in ["CHEQUE", "CNP", "CERTIFICATION"]):
        return "Opérations par chèques"
    if any(k in n for k in ["VIREMENT", "PRELEVEMENT", "DOMICILIATION"]):
        return "Virements & prélèvements"
    return "Opérations diverses"


def get_context() -> str:
    lignes = []
    categorie_courante = None
    for o in ALL_OPS:
        if not o["tarif"]:
            continue
        cat = get_categorie(o["nature"])
        if cat != categorie_courante:
            lignes.append(f"\n[{cat}]")
            categorie_courante = cat
        assiette = f" | Assiette: {o['assiette']}" if o["assiette"] else ""
        lignes.append(f"  • {o['nature']}{assiette} → {o['tarif']}")
    return "\n".join(lignes)


REGLES_PAR_CATEGORIE = {
    "EFFETS":                   {"min": 0.75, "max": 15.0,  "description": "Tarifs effets entre 0.75D et 15D"},
    "CHEQUES":                  {"min": 1.0,  "max": 50.0,  "description": "Tarifs chèques entre 1D et 50D"},
    "VIREMENTS":                {"min": 0.15, "max": 2.0,   "description": "Tarifs virements entre 0.15D et 2D"},
    "AVAL":                     {"min": 0.2,  "max": 1.0,   "description": "Commissions aval entre 0.2% et 1%"},
    "DIVERS":                   {"min": 0.0,  "max": 500.0, "description": "Opérations diverses"},
    "OPÉRATIONS SUR EFFETS":    {"min": 0.75, "max": 15.0,  "description": "Tarifs effets"},
    "OPERATIONS SUR EFFETS":    {"min": 0.75, "max": 15.0,  "description": "Tarifs effets"},
    "OPÉRATIONS PAR CHÈQUES":   {"min": 1.0,  "max": 50.0,  "description": "Tarifs chèques"},
    "OPERATIONS PAR CHEQUES":   {"min": 1.0,  "max": 50.0,  "description": "Tarifs chèques"},
    "VIREMENTS & PRÉLÈVEMENTS": {"min": 0.15, "max": 2.0,   "description": "Virements"},
    "VIREMENTS & PRELEVEMENTS": {"min": 0.15, "max": 2.0,   "description": "Virements"},
    "OPÉRATIONS DIVERSES":      {"min": 0.0,  "max": 500.0, "description": "Divers"},
    "OPERATIONS DIVERSES":      {"min": 0.0,  "max": 500.0, "description": "Divers"},
}


def _normaliser_categorie(categorie: str) -> str:
    if not categorie:
        return "DIVERS"
    c = categorie.strip().upper()
    c = (c.replace("É", "E").replace("È", "E").replace("Ê", "E")
          .replace("À", "A").replace("Â", "A").replace("Ç", "C")
          .replace("Î", "I").replace("Ô", "O").replace("Û", "U"))
    if c in REGLES_PAR_CATEGORIE:
        return c
    if "EFFET"    in c: return "EFFETS"
    if "CHEQUE"   in c: return "CHEQUES"
    if "VIREMENT" in c: return "VIREMENTS"
    if "AVAL"     in c: return "AVAL"
    return "DIVERS"


def extraire_valeur_numerique(tarif_str: str) -> Optional[float]:
    if not tarif_str or tarif_str.strip().upper() == "FRANCO":
        return None
    match = re.search(r'(\d+[,.]?\d*)', tarif_str.replace(',', '.'))
    if match:
        return float(match.group(1))
    return None

# ─────────────────────────────────────────────────────────────────
# ANALYSE COHÉRENCE
# ─────────────────────────────────────────────────────────────────
def analyser_coherence_tarif(tarif: TarifAnalyse, historique: Optional[list] = None) -> ResultatAnalyse:
    """Analyse locale (règles) d'un tarif. Retourne un score de 0 à 100."""
    historique = historique or []
    score = 100.0
    anomalies: List[str] = []
    recommandations: List[str] = []

    tarif_str = (tarif.tarif or "").strip()
    t = tarif_str.upper()
    cat_brute = tarif.categorie or get_categorie(tarif.natureOperation)
    cat = _normaliser_categorie(cat_brute)
    regle = REGLES_PAR_CATEGORIE.get(cat, REGLES_PAR_CATEGORIE["DIVERS"])

    if not tarif_str:
        score -= 50
        anomalies.append("Tarif vide.")
        recommandations.append("Renseigner un tarif (montant fixe, pourcentage ou FRANCO).")
    elif t == "FRANCO":
        pass
    elif "%" in t:
        valeur = extraire_valeur_numerique(tarif_str)
        if valeur is None:
            score -= 40
            anomalies.append(f"Pourcentage illisible : '{tarif_str}'.")
        else:
            if valeur > 100:
                score -= 60
                anomalies.append(f"Pourcentage impossible ({valeur}%).")
            elif cat == "AVAL" and not (regle["min"] <= valeur <= regle["max"]):
                score -= 30
                anomalies.append(f"Taux {valeur}% hors plage ({regle['description']}).")
                recommandations.append(f"Ramener le taux entre {regle['min']}% et {regle['max']}%.")
        if not (tarif.assiette or "").strip():
            score -= 10
            recommandations.append("Préciser l'assiette pour un tarif en pourcentage.")
    else:
        valeur = extraire_valeur_numerique(tarif_str)
        if valeur is None:
            score -= 40
            anomalies.append(f"Format de tarif non reconnu : '{tarif_str}'.")
            recommandations.append("Utiliser un format du type '2,500 D', '0,5 %' ou 'FRANCO'.")
        elif valeur < 0:
            score -= 60
            anomalies.append("Tarif négatif.")
        elif not (regle["min"] <= valeur <= regle["max"]):
            score -= 30
            anomalies.append(f"Tarif {valeur} hors plage ({regle['description']}).")
            recommandations.append(f"Vérifier le tarif : plage attendue {regle['min']} à {regle['max']}.")

    if not (tarif.natureOperation or "").strip():
        score -= 20
        anomalies.append("Nature de l'opération vide.")

    if len(historique) >= 3:
        score -= 5
        recommandations.append("Tarif modifié fréquemment : vérifier la stabilité de la grille.")

    score = max(0.0, min(100.0, score))
    statut = "COHERENT" if score >= 80 else "A_VERIFIER" if score >= 50 else "ANOMALIE"
    return ResultatAnalyse(
        anomalies=anomalies,
        score_coherence=round(score, 1),
        recommandations=recommandations,
        statut=statut,
    )


def analyser_tarif_ia(tarif_data: dict) -> dict:
    """Analyse locale + avis Groq (optionnel) pour un tarif."""
    analyse = TarifAnalyse(
        natureOperation=tarif_data.get("natureOperation", ""),
        assiette=tarif_data.get("assiette", ""),
        tarif=tarif_data.get("tarif", ""),
        categorie=tarif_data.get("categorie"),
    )
    base = analyser_coherence_tarif(analyse, historique=tarif_data.get("historique", []))
    resultat = {
        "score":           base.score_coherence,
        "score_coherence": base.score_coherence,
        "alertes":         base.anomalies,
        "anomalies":       base.anomalies,
        "recommandations": base.recommandations,
        "statut":          base.statut,
        "analyse_ia":      None,
    }

    if client is not None:
        try:
            prompt = (
                "Tu es un expert en conditions bancaires tunisiennes (BNA). "
                "Donne en 3 phrases maximum un avis sur ce tarif :\n"
                f"Opération : {analyse.natureOperation}\n"
                f"Assiette : {analyse.assiette}\n"
                f"Tarif : {analyse.tarif}\n"
                f"Catégorie : {analyse.categorie}\n"
            )
            rep = client.chat.completions.create(
                model="llama-3.3-70b-versatile",
                messages=[{"role": "user", "content": prompt}],
                max_tokens=250,
                temperature=0.2,
            )
            resultat["analyse_ia"] = rep.choices[0].message.content
        except Exception as e:
            resultat["analyse_ia"] = f"Analyse IA indisponible : {e}"

    return resultat


def _score_operation(op: dict) -> float:
    analyse = TarifAnalyse(
        natureOperation=op.get("nature", ""),
        assiette=op.get("assiette", "") or "",
        tarif=op.get("tarif", "") or "",
        categorie=get_categorie(op.get("nature", "")),
    )
    return analyser_coherence_tarif(analyse).score_coherence


def _format_tarif(op: dict, idx: int = 0) -> dict:
    score = _score_operation(op)
    statut_score = "VALIDE" if score >= 80 else "EN_ATTENTE" if score >= 50 else "REJETE"
    return {
        "id":               str(uuid.uuid4()),
        "natureOperation":  op["nature"],
        "assiette":         op["assiette"] or "",
        "tarif":            op["tarif"] or "",
        "categorie":        get_categorie(op["nature"]),
        "scoreIA":          score,
        "statut":           statut_score,
        "modifiePar":       "Système",
        "dateModification": datetime.now().isoformat(),
        "datePublication":  None,
        "historique":       [],
        "actif":            True,
        "version":          1,
    }


def _init_tarifs_db():
    for i, op in enumerate(ALL_OPS):
        TARIFS_DB.append(_format_tarif(op, i))


# Chargement au démarrage
load_db()

# ─────────────────────────────────────────────────────────────────
# ROUTES STATIQUES — AVANT les routes paramétrées
# ─────────────────────────────────────────────────────────────────
@app.get("/api/tarifs/statistiques")
def get_statistiques_tarifs():
    total = len(TARIFS_DB)
    alertes_ia = sum(1 for o in TARIFS_DB if o.get("scoreIA") is not None and o["scoreIA"] < 60)
    return {
        "total":     total,
        "brouillon": sum(1 for o in TARIFS_DB if o["statut"] == "BROUILLON"),
        "valide":    sum(1 for o in TARIFS_DB if o["statut"] == "VALIDE"),
        "publie":    sum(1 for o in TARIFS_DB if o["statut"] == "PUBLIE"),
        "enAttente": sum(1 for o in TARIFS_DB if o["statut"] == "EN_ATTENTE"),
        "rejete":    sum(1 for o in TARIFS_DB if o["statut"] == "REJETE"),
        "alertesIA": alertes_ia,
        "effets":    sum(1 for o in TARIFS_DB if "effets"    in o["categorie"].lower()),
        "cheques":   sum(1 for o in TARIFS_DB if "chèques"   in o["categorie"].lower() or "cheques" in o["categorie"].lower()),
        "virements": sum(1 for o in TARIFS_DB if "virements" in o["categorie"].lower()),
        "aval":      sum(1 for o in TARIFS_DB if "aval"      in o["categorie"].lower()),
    }


@app.get("/api/tarifs/recherche")
def rechercher_tarifs(q: str = Query(...)):
    q_lower = q.lower()
    return [
        o for o in TARIFS_DB
        if q_lower in o["natureOperation"].lower()
        or q_lower in o["tarif"].lower()
        or q_lower in o["categorie"].lower()
    ]


@app.post("/api/tarifs/recalculer-scores")
def recalculer_tous_les_scores():
    mis_a_jour = 0
    for tarif in TARIFS_DB:
        analyse = TarifAnalyse(
            natureOperation=tarif.get("natureOperation", ""),
            assiette=tarif.get("assiette", ""),
            tarif=tarif.get("tarif", ""),
            categorie=tarif.get("categorie")
        )
        historique       = tarif.get("historique", [])
        resultat         = analyser_coherence_tarif(analyse, historique=historique)
        tarif["scoreIA"] = resultat.score_coherence
        mis_a_jour      += 1
    save_db()
    alertes = sum(1 for t in TARIFS_DB if _score(t) < 60)
    return {
        "message":    f"{mis_a_jour} tarifs recalculés.",
        "alertes_ia": alertes,
        "detail": [
            {"nature": t.get("natureOperation", "")[:60], "scoreIA": t.get("scoreIA"), "tarif": t.get("tarif", ""), "statut": t.get("statut", "")}
            for t in TARIFS_DB if _score(t) < 60
        ]
    }


@app.post("/api/tarifs/import")
def importer_tarifs(lignes: List[dict], x_utilisateur: Optional[str] = Header(None)):
    importes = []
    for ligne in lignes:
        nature    = ligne.get("natureOperation", ligne.get("nature", ""))
        new_tarif = {
            "id":               str(uuid.uuid4()),
            "natureOperation":  nature,
            "assiette":         ligne.get("assiette", ""),
            "tarif":            ligne.get("tarif", ""),
            "categorie":        ligne.get("categorie") or get_categorie(nature),
            "statut":           "PUBLIE",
            "version":          1,
            "modifiePar":       x_utilisateur or "Import BNA",
            "dateModification": datetime.now().isoformat(),
            "datePublication":  datetime.now().isoformat(),
            "historique":       [],
            "actif":            True,
        }
        new_tarif["scoreIA"] = _score_operation({
            "nature": nature,
            "assiette": new_tarif["assiette"],
            "tarif": new_tarif["tarif"],
        })
        TARIFS_DB.append(new_tarif)
        importes.append(new_tarif)
    save_db()
    return importes


@app.get("/api/tarifs")
def get_tarifs(
    limit:     Optional[int] = Query(None),
    sort:      Optional[str] = Query(None),
    scoreIA:   Optional[str] = Query(None),
    categorie: Optional[str] = Query(None),
    statut:    Optional[str] = Query(None),
):
    ops = list(TARIFS_DB)
    if scoreIA == "low":
        ops = [o for o in ops if _score(o) < 60]
    if categorie:
        ops = [o for o in ops if categorie.lower() in o["categorie"].lower()]
    if statut:
        ops = [o for o in ops if o["statut"] == statut.upper()]
    if sort == "dateModification":
        ops = sorted(ops, key=lambda x: x.get("dateModification") or "", reverse=True)
    elif sort == "scoreIA":
        ops = sorted(ops, key=lambda x: _score(x, 0))
    if limit:
        ops = ops[:limit]
    return ops


@app.post("/api/tarifs")
def creer_tarif(tarif: TarifModel, x_utilisateur: Optional[str] = Header(None)):
    now       = datetime.now().isoformat()
    new_tarif = tarif.dict()
    new_tarif["id"]               = str(uuid.uuid4())
    new_tarif["dateModification"] = now
    new_tarif["statut"]           = new_tarif.get("statut") or "BROUILLON"
    new_tarif["version"]          = 1
    new_tarif["historique"]       = []
    new_tarif["modifiePar"]       = x_utilisateur or "Système"
    analyse = TarifAnalyse(
        natureOperation=new_tarif["natureOperation"],
        assiette=new_tarif["assiette"],
        tarif=new_tarif["tarif"],
        categorie=new_tarif.get("categorie")
    )
    new_tarif["scoreIA"] = analyser_coherence_tarif(analyse).score_coherence
    TARIFS_DB.append(new_tarif)
    save_db()
    return new_tarif

# ─────────────────────────────────────────────────────────────────
# ROUTES PARAMÉTRÉES — APRÈS les routes fixes
# ─────────────────────────────────────────────────────────────────
@app.get("/api/tarifs/{tarif_id}/analyser")
def analyser_tarif_route(tarif_id: str):
    tarif = next((o for o in TARIFS_DB if o["id"] == tarif_id), None)
    if not tarif:
        raise HTTPException(status_code=404, detail=f"Tarif '{tarif_id}' introuvable.")
    tarif_data = {
        "natureOperation": tarif.get("natureOperation", ""),
        "assiette":        tarif.get("assiette", ""),
        "tarif":           tarif.get("tarif", ""),
        "categorie":       tarif.get("categorie", ""),
        "statut":          tarif.get("statut", ""),
        "version":         tarif.get("version", 1),
        "historique":      tarif.get("historique", []),
    }
    resultat = analyser_tarif_ia(tarif_data)
    idx = next((i for i, o in enumerate(TARIFS_DB) if o["id"] == tarif_id), None)
    if idx is not None:
        score_nouveau = resultat.get("score", resultat.get("score_coherence", 100))
        TARIFS_DB[idx]["scoreIA"] = score_nouveau
        save_db()
        if score_nouveau < 50:
            anomalies = resultat.get("alertes", resultat.get("anomalies", []))
            notifier_anomalie_ia(TARIFS_DB[idx], score_nouveau, anomalies)
    return resultat


@app.get("/api/tarifs/{tarif_id}")
def get_tarif_by_id(tarif_id: str):
    tarif = next((o for o in TARIFS_DB if o["id"] == tarif_id), None)
    if not tarif:
        raise HTTPException(status_code=404, detail=f"Tarif '{tarif_id}' introuvable.")
    return tarif


@app.put("/api/tarifs/{tarif_id}/soumettre")
def soumettre_tarif(tarif_id: str, x_utilisateur: Optional[str] = Header(None)):
    idx = next((i for i, o in enumerate(TARIFS_DB) if o["id"] == tarif_id), None)
    if idx is None:
        raise HTTPException(status_code=404, detail=f"Tarif '{tarif_id}' introuvable.")
    if TARIFS_DB[idx]["statut"] not in ("BROUILLON", "REJETE"):
        raise HTTPException(status_code=400, detail="Seuls les tarifs BROUILLON ou REJETE peuvent être soumis.")
    score_actuel = _score(TARIFS_DB[idx])
    if score_actuel < 50:
        raise HTTPException(status_code=400, detail=f"Soumission bloquée : score IA insuffisant ({round(score_actuel, 1)}/100). Le score minimum requis est 50/100. Veuillez corriger le tarif.")
    TARIFS_DB[idx]["statut"]           = "EN_ATTENTE"
    TARIFS_DB[idx]["dateModification"] = datetime.now().isoformat()
    TARIFS_DB[idx]["modifiePar"]       = x_utilisateur or "Système"
    save_db()
    notifier_soumission(TARIFS_DB[idx], x_utilisateur or "Responsable Tarifaire")
    return TARIFS_DB[idx]


@app.put("/api/tarifs/{tarif_id}/valider")
def valider_tarif(tarif_id: str, x_utilisateur: Optional[str] = Header(None)):
    idx = next((i for i, o in enumerate(TARIFS_DB) if o["id"] == tarif_id), None)
    if idx is None:
        raise HTTPException(status_code=404, detail=f"Tarif '{tarif_id}' introuvable.")
    TARIFS_DB[idx]["statut"]           = "VALIDE"
    TARIFS_DB[idx]["dateModification"] = datetime.now().isoformat()
    TARIFS_DB[idx]["modifiePar"]       = x_utilisateur or "Directeur"
    save_db()
    notifier_validation(TARIFS_DB[idx], x_utilisateur or "Directeur")
    return TARIFS_DB[idx]


@app.put("/api/tarifs/{tarif_id}/publier")
def publier_tarif(tarif_id: str, x_utilisateur: Optional[str] = Header(None)):
    idx = next((i for i, o in enumerate(TARIFS_DB) if o["id"] == tarif_id), None)
    if idx is None:
        raise HTTPException(status_code=404, detail=f"Tarif '{tarif_id}' introuvable.")
    TARIFS_DB[idx]["statut"]           = "PUBLIE"
    TARIFS_DB[idx]["datePublication"]  = datetime.now().isoformat()
    TARIFS_DB[idx]["dateModification"] = datetime.now().isoformat()
    TARIFS_DB[idx]["modifiePar"]       = x_utilisateur or "Système"
    save_db()
    notifier_publication(TARIFS_DB[idx], x_utilisateur or "Directeur")
    return TARIFS_DB[idx]


@app.put("/api/tarifs/{tarif_id}/rejeter")
def rejeter_tarif(tarif_id: str, motif: Optional[str] = Query(None), x_utilisateur: Optional[str] = Header(None)):
    idx = next((i for i, o in enumerate(TARIFS_DB) if o["id"] == tarif_id), None)
    if idx is None:
        raise HTTPException(status_code=404, detail=f"Tarif '{tarif_id}' introuvable.")
    motif_final = motif or "Rejeté sans motif"
    TARIFS_DB[idx]["statut"]               = "REJETE"
    TARIFS_DB[idx]["dateModification"]     = datetime.now().isoformat()
    TARIFS_DB[idx]["modifiePar"]           = x_utilisateur or "Directeur"
    TARIFS_DB[idx]["commentaireDirecteur"] = motif_final
    TARIFS_DB[idx].setdefault("historique", []).append({
        "motif":      motif_final,
        "date":       datetime.now().isoformat(),
        "modifiePar": x_utilisateur or "Directeur",
    })
    save_db()
    notifier_rejet(TARIFS_DB[idx], motif_final, x_utilisateur or "Directeur")
    return TARIFS_DB[idx]


@app.put("/api/tarifs/{tarif_id}")
def modifier_tarif(tarif_id: str, tarif: TarifModel, motif: Optional[str] = Query(None), x_utilisateur: Optional[str] = Header(None)):
    idx = next((i for i, o in enumerate(TARIFS_DB) if o["id"] == tarif_id), None)
    if idx is None:
        raise HTTPException(status_code=404, detail=f"Tarif '{tarif_id}' introuvable.")
    ancien  = TARIFS_DB[idx].copy()
    updated = tarif.dict()
    updated["id"]               = tarif_id
    updated["dateModification"] = datetime.now().isoformat()
    updated["version"]          = ancien.get("version", 1) + 1
    updated["modifiePar"]       = x_utilisateur or ancien.get("modifiePar", "Système")
    updated["statut"]           = "BROUILLON"
    nouvel_historique = ancien.get("historique", []) + [{
        "version":           ancien.get("version", 1),
        "ancienTarif":       ancien.get("tarif", ""),
        "ancienneAssiette":  ancien.get("assiette", ""),
        "ancienneCategorie": ancien.get("categorie", ""),
        "ancienStatut":      ancien.get("statut", ""),
        "motif":             motif or "Modification",
        "dateModification":  ancien.get("dateModification", ""),
        "modifiePar":        ancien.get("modifiePar", ""),
    }]
    updated["historique"] = nouvel_historique
    analyse = TarifAnalyse(
        natureOperation=updated["natureOperation"],
        assiette=updated["assiette"],
        tarif=updated["tarif"],
        categorie=updated.get("categorie")
    )
    resultat_analyse   = analyser_coherence_tarif(analyse, historique=nouvel_historique)
    updated["scoreIA"] = resultat_analyse.score_coherence
    TARIFS_DB[idx] = updated
    save_db()
    if updated["scoreIA"] < 50:
        notifier_anomalie_ia(updated, updated["scoreIA"], resultat_analyse.anomalies)
    return updated


# IMPORTANT : /reset doit rester AVANT /{tarif_id}
@app.delete("/api/tarifs/reset")
def reset_db():
    TARIFS_DB.clear()
    _init_tarifs_db()
    save_db()
    return {"message": f"Base réinitialisée avec {len(TARIFS_DB)} tarifs."}


@app.delete("/api/tarifs/{tarif_id}")
def supprimer_tarif(tarif_id: str):
    idx = next((i for i, o in enumerate(TARIFS_DB) if o["id"] == tarif_id), None)
    if idx is None:
        raise HTTPException(status_code=404, detail=f"Tarif '{tarif_id}' introuvable.")
    TARIFS_DB.pop(idx)
    save_db()
    return {"message": f"Tarif '{tarif_id}' supprimé."}

# ─────────────────────────────────────────────────────────────────
# ROUTES — Alertes
# ─────────────────────────────────────────────────────────────────
@app.get("/api/alertes")
def route_get_alertes(statut: str = None, type: str = None):
    return get_alertes(statut=statut, type_alerte=type)


@app.get("/api/alertes/statistiques")
def route_statistiques_alertes():
    return get_statistiques_alertes()


@app.get("/api/alertes/{alerte_id}")
def route_get_alerte(alerte_id: str):
    alerte = get_alerte_par_id(alerte_id)
    if not alerte:
        raise HTTPException(status_code=404, detail="Alerte non trouvée")
    return alerte


@app.put("/api/alertes/{alerte_id}/traiter")
def route_traiter_alerte(alerte_id: str, traitement: TraitementAlerte):
    alerte = traiter_alerte(alerte_id, traitement)
    if not alerte:
        raise HTTPException(status_code=404, detail="Alerte non trouvée")
    return alerte

# ─────────────────────────────────────────────────────────────────
# ROUTES — Opérations brutes
# ─────────────────────────────────────────────────────────────────
@app.get("/api/operations")
def get_operations(search: Optional[str] = Query(None), assiette: Optional[str] = Query(None), source: Optional[str] = Query(None)):
    ops = ALL_OPS
    if search:   ops = [o for o in ops if search.lower()   in o["nature"].lower()]
    if assiette: ops = [o for o in ops if assiette.lower() in (o["assiette"] or "").lower()]
    if source:   ops = [o for o in ops if o["source"] == source]
    return {"total": len(ops), "data": ops}


@app.get("/api/stats")
def get_stats():
    categories = {}
    for o in ALL_OPS:
        cat = get_categorie(o["nature"])
        categories[cat] = categories.get(cat, 0) + 1
    franco  = sum(1 for o in ALL_OPS if o["tarif"] and "FRANCO" in o["tarif"].upper())
    sources = {img: len([o for o in ALL_OPS if o["source"] == img]) for img in raw_data}
    return {"total_operations": len(ALL_OPS), "total_images": len(raw_data), "franco_count": franco, "par_categorie": categories, "par_image": sources}


@app.get("/api/categories")
def get_api_categories():
    cats = {}
    for o in ALL_OPS:
        cats.setdefault(get_categorie(o["nature"]), []).append(o)
    return cats


@app.get("/api/sources")
def get_sources():
    return list(raw_data.keys())


@app.get("/api/stats/tarifs")
def stats_tarifs():
    tarifs_fixes, tarifs_pct, franco, autres = [], [], 0, 0
    for o in ALL_OPS:
        t = (o["tarif"] or "").strip().upper()
        if not t:
            continue
        if t == "FRANCO":
            franco += 1
        elif "%" in t:
            tarifs_pct.append(o)
        else:
            nums = re.findall(r"[\d,\.]+", t.replace(",", "."))
            if nums:
                try:
                    tarifs_fixes.append({"nature": o["nature"], "valeur": float(nums[0]), "tarif": o["tarif"], "section": o["source"]})
                except Exception:
                    autres += 1
            else:
                autres += 1
    valeurs = [x["valeur"] for x in tarifs_fixes]
    return {
        "total": len(ALL_OPS), "franco": franco, "tarifs_pct": len(tarifs_pct),
        "tarifs_fixes": len(tarifs_fixes), "autres": autres,
        "min":     min(valeurs)  if valeurs else 0,
        "max":     max(valeurs)  if valeurs else 0,
        "moyenne": round(sum(valeurs) / len(valeurs), 3) if valeurs else 0,
        "mediane": round(sorted(valeurs)[len(valeurs) // 2], 3) if valeurs else 0,
        "top5_plus_chers":  sorted(tarifs_fixes, key=lambda x: x["valeur"], reverse=True)[:5],
        "top5_moins_chers": sorted(tarifs_fixes, key=lambda x: x["valeur"])[:5],
        "distribution": {"FRANCO": franco, "Tarif fixe (D)": len(tarifs_fixes), "Tarif %": len(tarifs_pct), "Autres": autres}
    }

# ─────────────────────────────────────────────────────────────────
# ROUTES — IA & Chatbot
# ─────────────────────────────────────────────────────────────────
def _repondre_question(body: dict) -> dict:
    try:
        question = body.get("question", "").strip()
        if not question:
            return {"reponse": "Veuillez poser une question."}
        contexte_ref = get_context()
        reponse = _chatbot_ia(question=question, context_referentiel=contexte_ref, tarifs_db=TARIFS_DB)
        return {"reponse": reponse}
    except Exception as e:
        return {"reponse": f"Erreur IA : {str(e)}"}


@app.post("/api/ia/question")
def poser_question_api(body: dict):
    return _repondre_question(body)


@app.post("/chatbot")
def chatbot(body: dict):
    return _repondre_question(body)

# ─────────────────────────────────────────────────────────────────
# ROUTES — Analyse tarifaire legacy
# ─────────────────────────────────────────────────────────────────
@app.post("/analyser", response_model=ResultatAnalyse)
def analyser_endpoint(tarif: TarifAnalyse):
    return analyser_coherence_tarif(tarif)


@app.post("/analyser-lot", response_model=List[dict])
def analyser_lot(tarifs: List[TarifAnalyse]):
    return [{"id": t.id, "natureOperation": t.natureOperation, "resultat": analyser_coherence_tarif(t).dict()} for t in tarifs]


@app.get("/profils")
def get_profils():
    return {"profils": [
        {"id": "1", "nom": "Particulier",   "description": "Client particulier standard"},
        {"id": "2", "nom": "Professionnel", "description": "Artisan, commerçant, profession libérale"},
        {"id": "3", "nom": "Entreprise",    "description": "PME et grandes entreprises"},
        {"id": "4", "nom": "Agriculteur",   "description": "Secteur agricole BNA"},
    ]}

# ─────────────────────────────────────────────────────────────────
# ROUTES — Notifications
# ─────────────────────────────────────────────────────────────────
@app.get("/api/notifications")
def get_notifications_route(destinataire: Optional[str] = Query(None), non_lues: bool = Query(False), urgence: Optional[str] = Query(None), limit: int = Query(50)):
    return get_notifications(destinataire=destinataire, non_lues_only=non_lues, urgence=urgence, limit=limit)


@app.get("/api/notifications/count")
def count_notifications_route(destinataire: str = Query(...)):
    return compter_non_lues(destinataire)


@app.put("/api/notifications/lire-toutes")
def marquer_toutes_lues_route(destinataire: str = Query(...)):
    count = marquer_toutes_lues(destinataire)
    return {"message": f"{count} notification(s) marquée(s) comme lues.", "count": count}


@app.put("/api/notifications/{notif_id}/lire")
def marquer_lue_route(notif_id: str):
    result = marquer_lue(notif_id)
    if not result:
        raise HTTPException(status_code=404, detail=f"Notification '{notif_id}' introuvable.")
    return result


@app.delete("/api/notifications/{notif_id}")
def supprimer_notification_route(notif_id: str):
    if not supprimer_notification(notif_id):
        raise HTTPException(status_code=404, detail=f"Notification '{notif_id}' introuvable.")
    return {"message": f"Notification '{notif_id}' supprimée."}

# ─────────────────────────────────────────────────────────────────
# ROUTES — Simulateur
# ─────────────────────────────────────────────────────────────────
class SimulationRequest(BaseModel):
    type_operation: str
    montant: float
    devise: Optional[str] = "TND"


def _calculer_cout(tarif_str: str, montant: float) -> tuple[float, str]:
    if not tarif_str:
        raise ValueError("Tarif vide pour cette opération.")
    t = tarif_str.strip().upper().replace(',', '.')
    if t == "FRANCO":
        return 0.0, "Opération gratuite (FRANCO)."
    match_pct = re.search(r'(\d+\.?\d*)\s*%', t)
    if match_pct:
        taux  = float(match_pct.group(1))
        cout  = round(montant * taux / 100, 3)
        detail = f"{taux}% de {montant} = {cout}"
        min_match = re.search(r'MIN\w*\s*(\d+\.?\d*)', t)
        max_match = re.search(r'MAX\w*\s*(\d+\.?\d*)', t)
        if min_match and cout < float(min_match.group(1)):
            cout = float(min_match.group(1))
            detail += f" → minimum appliqué : {cout}"
        if max_match and cout > float(max_match.group(1)):
            cout = float(max_match.group(1))
            detail += f" → maximum appliqué : {cout}"
        return cout, detail
    valeur = extraire_valeur_numerique(tarif_str)
    if valeur is not None:
        return valeur, f"Tarif fixe appliqué : {valeur}"
    raise ValueError(f"Format de tarif non reconnu : '{tarif_str}'")


@app.get("/api/simulateur/types-operations")
def lister_types_operations():
    vues, resultat = set(), []
    for t in TARIFS_DB:
        if t.get("statut") == "PUBLIE" and t["natureOperation"] not in vues:
            vues.add(t["natureOperation"])
            resultat.append({"designation": t["natureOperation"], "categorie": t.get("categorie", ""), "variable": "%" in (t.get("tarif", "") or "")})
    return resultat


@app.post("/api/simulateur/calculer")
def calculer_frais(request: SimulationRequest):
    tarif = next((t for t in TARIFS_DB if t.get("statut") == "PUBLIE" and request.type_operation.lower() in t["natureOperation"].lower()), None)
    if not tarif:
        raise HTTPException(status_code=404, detail=f"Aucun tarif publié trouvé pour '{request.type_operation}'.")
    try:
        cout, detail = _calculer_cout(tarif["tarif"], request.montant)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    return {"type_operation": tarif["natureOperation"], "montant": request.montant, "devise": request.devise, "cout_calcule": cout, "detail_calcul": detail, "tarif_applique": tarif["tarif"], "categorie": tarif.get("categorie", "")}

# ─────────────────────────────────────────────────────────────────
# ROUTES — Utilitaires
# ─────────────────────────────────────────────────────────────────
@app.get("/health")
def health():
    return {"status": "ok", "service": "SmartBank IA", "tarifs_en_memoire": len(TARIFS_DB), "alertes_ia": sum(1 for t in TARIFS_DB if _score(t) < 60)}


@app.get("/categories")
def get_categories():
    return list(REGLES_PAR_CATEGORIE.keys())