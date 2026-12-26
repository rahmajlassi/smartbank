# C:\Users\HP\bna-project\IA_BNA\tarif_score_router.py

import math
import re
from datetime import datetime
from typing import Optional, Dict, Callable, Any, List, Tuple

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from app.services.ia_anomalie import (
    score_anomalie, comparer_referentiel, famille_nature, famille_categorie,
)
from app.services.notification_service import notifier_validation, notifier_rejet

_ERREUR_IMPORT_LLM = None
try:
    from app.services.ia_decision import synthese_llm
except Exception as e:
    synthese_llm = None
    _ERREUR_IMPORT_LLM = repr(e)
    print(f"[tarif_score_router] ia_decision non importable : {e!r}")


class DecisionRequest(BaseModel):
    decision: str
    commentaire: Optional[str] = ""
    directeur_id: Optional[str] = "Directeur"


PLAFONDS: Dict[str, Dict[str, float]] = {
    "opérations sur effets":    {"min": 0.75, "max": 15.0},
    "opérations par chèques":   {"min": 1.0,  "max": 50.0},
    "virements & prélèvements": {"min": 0.15, "max": 2.0},
    "opérations diverses":      {"min": 0.0,  "max": 500.0},
}

POIDS: Dict[str, float] = {
    "conformite_referentiel":     0.30,
    "variation_raisonnable":      0.20,
    "anomalie_statistique":       0.15,
    "coherence_nature_categorie": 0.15,
    "presence_tarif":             0.12,
    "completude_nature":          0.08,
}

LABELS: Dict[str, str] = {
    "conformite_referentiel":     "Conformité à la grille BNA",
    "variation_raisonnable":      "Variation vs version précédente",
    "anomalie_statistique":       "Détection statistique (Isolation Forest)",
    "coherence_nature_categorie": "Cohérence nature / catégorie",
    "presence_tarif":             "Présence et validité du tarif",
    "completude_nature":          "Complétude de la nature",
}

# Critères critiques : s'ils sont faibles, le score global est réduit
# proportionnellement à la gravité (pas de plafond fixe identique pour tous).
CRITIQUES = ("conformite_referentiel", "variation_raisonnable")
SEUIL_CRITIQUE = 0.6


def _fmt(x: float) -> str:
    """Nombre lisible : 15 000 000 000 000 au lieu de 1.5e+13."""
    s = f"{x:,.3f}".rstrip("0").rstrip(".")
    return s.replace(",", " ")


def _get_plafond(categorie: str) -> Dict[str, float]:
    cat = (categorie or "").lower().strip()
    for key, val in PLAFONDS.items():
        if key in cat or cat in key:
            return val
    return {"min": 0.0, "max": 500.0}


def _extraire_valeur(tarif_str: str) -> Optional[float]:
    if not tarif_str or str(tarif_str).strip().upper() == "FRANCO":
        return None
    match = re.search(r'(\d+[,.]?\d*)', str(tarif_str).replace(',', '.'))
    return float(match.group(1)) if match else None


def _derniere_modif(historique: list) -> Optional[dict]:
    for h in reversed(historique or []):
        if str(h.get("ancienTarif", "") or "").strip():
            return h
    return None


def _ratio_variation(tarif: dict, historique: list) -> Optional[float]:
    valeur = _extraire_valeur(tarif.get("tarif", ""))
    h = _derniere_modif(historique)
    if h is None or valeur is None:
        return None
    ancienne = _extraire_valeur(str(h.get("ancienTarif", "")))
    if not ancienne or ancienne <= 0:
        return None
    return valeur / ancienne


def _score_conformite(ratio: float) -> float:
    """Dégradé continu : 1.0 si dans la grille, puis baisse avec l'écart.
    x1.5 -> 0.78 | x2 -> 0.62 | x3.6 -> 0.30 | x6 et plus -> 0."""
    if ratio <= 1.0:
        return 1.0
    return max(0.0, 1.0 - math.log10(ratio) / 0.8)


def calculer_detail_scores(tarif: dict, historique: list = None,
                           ml: dict = None, ref: dict = None) -> Dict[str, float]:
    scores: Dict[str, float] = {}

    valeur     = _extraire_valeur(tarif.get("tarif", ""))
    tarif_str  = str(tarif.get("tarif", "") or "").strip().upper()
    nature_raw = (tarif.get("natureOperation", "") or "").strip()

    # 1. Conformité à la grille BNA
    if valeur is None:
        scores["conformite_referentiel"] = 1.0 if tarif_str == "FRANCO" else 0.0
    elif "%" in tarif_str:
        scores["conformite_referentiel"] = 1.0 if 0 < valeur <= 100 else 0.0
    elif ref and ref.get("applicable"):
        scores["conformite_referentiel"] = _score_conformite(ref["ratio"])
    else:
        plage = _get_plafond(tarif.get("categorie", ""))
        if plage["min"] <= valeur <= plage["max"]:
            scores["conformite_referentiel"] = 1.0
        else:
            scores["conformite_referentiel"] = _score_conformite(
                valeur / max(plage["max"], 1)
            )

    # 2. Variation vs version précédente
    scores["variation_raisonnable"] = 1.0
    ratio = _ratio_variation(tarif, historique or [])
    if ratio is not None:
        if ratio > 3.0 or ratio < 0.1:
            scores["variation_raisonnable"] = 0.0
        elif ratio > 1.5 or ratio < 0.5:
            scores["variation_raisonnable"] = 0.4

    # 3. Détection statistique
    if ml and ml.get("anomalie_ml") is True:
        scores["anomalie_statistique"] = 0.2
    else:
        scores["anomalie_statistique"] = 1.0

    # 4. Cohérence nature / catégorie
    fn = famille_nature(nature_raw)
    fc = famille_categorie(tarif.get("categorie", ""))
    scores["coherence_nature_categorie"] = 1.0 if (fn == "diverses" or fn == fc) else 0.3

    # 5. Présence et validité du tarif
    if not tarif_str:
        scores["presence_tarif"] = 0.0
    elif tarif_str == "FRANCO" or valeur is not None:
        scores["presence_tarif"] = 1.0
    else:
        scores["presence_tarif"] = 0.5

    # 6. Complétude de la nature
    if len(nature_raw) >= 10:
        scores["completude_nature"] = 1.0
    elif len(nature_raw) >= 5:
        scores["completude_nature"] = 0.6
    else:
        scores["completude_nature"] = 0.2

    return scores


def bloquants(detail_scores: Dict[str, float]) -> List[str]:
    return [c for c in CRITIQUES if detail_scores.get(c, 1.0) < SEUIL_CRITIQUE]


def calculer_score_global(detail_scores: Dict[str, float]) -> float:
    base = sum(detail_scores.get(k, 0) * v for k, v in POIDS.items()) * 100
    pire = min(detail_scores.get(c, 1.0) for c in CRITIQUES)
    if pire < SEUIL_CRITIQUE:
        # facteur de 1.0 (pire = seuil) jusqu'à 0.25 (pire = 0)
        base *= 0.25 + 1.25 * pire
    return round(base, 1)


def lister_alertes(detail_scores: Dict[str, float]) -> List[str]:
    alertes = []
    if detail_scores.get("conformite_referentiel", 1) < 0.7:
        alertes.append("le tarif dépasse la fourchette de la grille BNA")
    if detail_scores.get("variation_raisonnable", 1) < 0.5:
        alertes.append("la variation par rapport à la version précédente est trop importante")
    if detail_scores.get("anomalie_statistique", 1) < 0.5:
        alertes.append("le modèle statistique juge ce tarif atypique")
    if detail_scores.get("coherence_nature_categorie", 1) < 0.7:
        alertes.append("la catégorie semble incohérente avec la nature d'opération")
    if detail_scores.get("presence_tarif", 1) < 0.5:
        alertes.append("le tarif est absent ou non reconnu")
    if detail_scores.get("completude_nature", 1) < 0.6:
        alertes.append("la nature d'opération est trop courte ou incomplète")
    return alertes


def _statut_critere(s: float) -> str:
    if s >= 0.7:
        return "ok"
    if s >= 0.4:
        return "moyen"
    return "ko"


def _explication_critere(cle: str, s: float, tarif: dict, historique: list,
                         ml: dict, ref: dict) -> str:
    tarif_str = str(tarif.get("tarif", "") or "").strip()
    valeur    = _extraire_valeur(tarif_str)
    ok        = s >= 0.7

    if cle == "conformite_referentiel":
        if valeur is None:
            if tarif_str.upper() == "FRANCO":
                return "Tarif FRANCO : rien à comparer à la grille."
            return "Aucune valeur exploitable dans le tarif."
        if "%" in tarif_str:
            return (f"Taux de {_fmt(valeur)}% plausible." if ok
                    else f"Taux de {_fmt(valeur)}% impossible (doit être entre 0 et 100%).")
        if ref and ref.get("applicable"):
            base = ("des opérations similaires" if ref["source"] == "similaires"
                    else "la même catégorie")
            if ref["ratio"] <= 1.0:
                return (f"{_fmt(valeur)} D est dans la fourchette de la grille BNA pour {base} "
                        f"({_fmt(ref['min'])} à {_fmt(ref['max'])} D, {ref['nb']} opérations).")
            fois = "plus de 1000" if ref["ratio"] >= 1000 else f"{ref['ratio']:.1f}"
            return (f"{_fmt(valeur)} D est {fois} fois au-dessus du maximum de la grille BNA "
                    f"pour {base} (max {_fmt(ref['max'])} D, médiane {_fmt(ref['mediane'])} D, "
                    f"{ref['nb']} opérations).")
        plage = _get_plafond(tarif.get("categorie", ""))
        if ok:
            return f"{_fmt(valeur)} D est dans la plage habituelle ({_fmt(plage['min'])} à {_fmt(plage['max'])} D)."
        return f"{_fmt(valeur)} D est hors de la plage habituelle ({_fmt(plage['min'])} à {_fmt(plage['max'])} D)."

    if cle == "variation_raisonnable":
        ratio = _ratio_variation(tarif, historique)
        if ratio is None:
            return "Aucune modification précédente exploitable : rien à comparer."
        variation = round((ratio - 1) * 100)
        signe = "+" if variation >= 0 else ""
        h = _derniere_modif(historique)
        ancien = h.get("ancienTarif", "") if h else ""
        if ok:
            return f"{ancien} → {tarif_str} ({signe}{variation}%) : variation raisonnable."
        return f"{ancien} → {tarif_str} ({signe}{variation}%) : variation trop importante."

    if cle == "anomalie_statistique":
        if not ml or ml.get("anomalie_ml") is None:
            return "Modèle statistique indisponible : critère non évalué."
        return ml.get("message_ml", "")

    if cle == "coherence_nature_categorie":
        fn = famille_nature(tarif.get("natureOperation", ""))
        if fn == "diverses":
            return "Aucun mot-clé particulier dans la nature : la catégorie est acceptée."
        if ok:
            return "La catégorie correspond à la nature de l'opération."
        return (f"La nature évoque la famille « {fn} » mais la catégorie choisie est "
                f"« {tarif.get('categorie', '')} ».")

    if cle == "presence_tarif":
        if s == 1.0:
            return "Tarif renseigné et reconnu (montant, pourcentage ou FRANCO)."
        if s == 0.0:
            return "Le tarif est vide."
        return f"Le format du tarif '{tarif_str}' n'est pas reconnu."

    if cle == "completude_nature":
        n = len((tarif.get("natureOperation", "") or "").strip())
        return (f"Nature d'opération assez détaillée ({n} caractères)." if ok
                else f"Nature d'opération trop courte ({n} caractères) : à préciser.")

    return ""


def construire_criteres(tarif: dict, detail: Dict[str, float], historique: list,
                        ml: dict, ref: dict) -> List[dict]:
    criteres = []
    for cle, poids in POIDS.items():
        s = detail.get(cle, 0.0)
        criteres.append({
            "cle":          cle,
            "label":        LABELS[cle],
            "poids":        round(poids * 100),
            "scorePct":     round(s * 100),
            "incorrectPct": round((1 - s) * 100),
            "pointsPerdus": round((1 - s) * poids * 100, 1),
            "statut":       _statut_critere(s),
            "explication":  _explication_critere(cle, s, tarif, historique, ml, ref),
        })
    return criteres


def generer_recommandation(detail_scores: Dict[str, float], score: float) -> str:
    problemes = lister_alertes(detail_scores)
    if not problemes:
        return (
            f"Score {score}/100 — Ce tarif est cohérent avec la grille BNA. "
            "Le Directeur peut l'approuver sans réserve."
        )
    txt = (f"Score {score}/100 — Points à corriger avant approbation : "
           + " ; ".join(problemes) + ".")
    if bloquants(detail_scores):
        txt += " Le score est réduit car un critère critique (conformité ou variation) est faible."
    return txt


def _niveau(score: float) -> str:
    if score >= 80:
        return "bon"
    if score >= 50:
        return "moyen"
    return "faible"


def _anomalie_ml(tarif: dict) -> Dict[str, Any]:
    try:
        return score_anomalie(tarif)
    except Exception as e:
        print(f"[tarif_score_router] erreur ML : {e!r}")
        return {"score_ml": None, "anomalie_ml": None, "message_ml": "", "erreur_ml": repr(e)}


def _referentiel(tarif: dict) -> Dict[str, Any]:
    try:
        return comparer_referentiel(tarif)
    except Exception as e:
        print(f"[tarif_score_router] erreur référentiel : {e!r}")
        return {"applicable": False}


def _explication_llm(tarif: dict, detail: dict, score: float, ml: dict) -> Dict[str, Any]:
    if synthese_llm is None:
        return {"explication_ia": "", "erreur_explication_ia": f"import impossible : {_ERREUR_IMPORT_LLM}"}
    try:
        texte = synthese_llm(
            tarif,
            score,
            lister_alertes(detail),
            anomalie_ml=bool(ml.get("anomalie_ml")),
            niveau=_niveau(score),
        )
    except Exception as e:
        print(f"[tarif_score_router] erreur synthese_llm : {e!r}")
        return {"explication_ia": "", "erreur_explication_ia": repr(e)}

    if not texte:
        return {
            "explication_ia": "",
            "erreur_explication_ia": "Groq n'a rien renvoyé : voir '[IA] Groq indisponible' dans le terminal (clé, modèle ou quota).",
        }
    return {"explication_ia": texte}


def _analyse_complete(tarif: dict) -> Tuple[Dict[str, Any], Dict[str, Any]]:
    historique = tarif.get("historique", []) or []
    ml     = _anomalie_ml(tarif)
    ref    = _referentiel(tarif)
    detail = calculer_detail_scores(tarif, historique, ml, ref)
    score  = calculer_score_global(detail)
    analyse = {
        "detail_scores":          detail,
        "score_ia_detail":        score,
        "scoreIA":                score,
        "pourcentage_coherent":   score,
        "pourcentage_incoherent": round(100 - score, 1),
        "criteres":               construire_criteres(tarif, detail, historique, ml, ref),
        "alertes":                lister_alertes(detail),
        "recommandation_ia":      generer_recommandation(detail, score),
    }
    return analyse, ml


def create_validation_router(tarifs_db: list, save_db_fn: Callable) -> APIRouter:

    router = APIRouter(prefix="/api/directeur", tags=["directeur-validation"])

    @router.get("/validations")
    def lister_tarifs_en_attente():
        result = []
        for t in tarifs_db:
            if t.get("statut") != "EN_ATTENTE":
                continue
            item = dict(t)
            analyse, ml = _analyse_complete(item)
            item.update(analyse)
            item["anomalie_ml"] = ml.get("anomalie_ml")
            item["score_ml"]    = ml.get("score_ml")
            item["message_ml"]  = ml.get("message_ml", "")
            result.append(item)
        return result

    @router.get("/validations/{tarif_id}")
    def detail_tarif_validation(tarif_id: str):
        tarif = next((t for t in tarifs_db if t["id"] == tarif_id), None)
        if not tarif:
            raise HTTPException(404, detail=f"Tarif '{tarif_id}' introuvable.")
        if tarif.get("statut") != "EN_ATTENTE":
            raise HTTPException(
                400,
                detail=f"Ce tarif n'est pas en attente (statut: {tarif.get('statut')})."
            )
        analyse, ml = _analyse_complete(tarif)
        score = analyse["score_ia_detail"]
        llm   = _explication_llm(tarif, analyse["detail_scores"], score, ml)

        return {
            **tarif,
            **analyse,
            "peut_approuver": score >= 50,
            "anomalie_ml":    ml.get("anomalie_ml"),
            "score_ml":       ml.get("score_ml"),
            "message_ml":     ml.get("message_ml", ""),
            **llm,
        }

    @router.post("/validations/{tarif_id}/decider")
    def soumettre_decision(tarif_id: str, body: DecisionRequest):
        if body.decision not in ("approuver", "rejeter"):
            raise HTTPException(422, detail="La décision doit être 'approuver' ou 'rejeter'.")
        if body.decision == "rejeter" and not (body.commentaire or "").strip():
            raise HTTPException(422, detail="Un commentaire est obligatoire en cas de rejet.")

        idx = next((i for i, t in enumerate(tarifs_db) if t["id"] == tarif_id), None)
        if idx is None:
            raise HTTPException(404, detail=f"Tarif '{tarif_id}' introuvable.")
        if tarifs_db[idx].get("statut") != "EN_ATTENTE":
            raise HTTPException(
                400,
                detail=f"Ce tarif n'est plus en attente (statut: {tarifs_db[idx].get('statut')})."
            )

        now           = datetime.now().isoformat()
        approuve      = body.decision == "approuver"
        directeur_nom = body.directeur_id or "Directeur"

        tarifs_db[idx]["statut"]               = "VALIDE" if approuve else "REJETE"
        tarifs_db[idx]["dateModification"]     = now
        tarifs_db[idx]["modifiePar"]           = directeur_nom
        tarifs_db[idx]["commentaireDirecteur"] = body.commentaire or ""
        tarifs_db[idx]["dateDecision"]         = now

        tarifs_db[idx].setdefault("historique", []).append({
            "action":      "APPROUVE" if approuve else "REJETE",
            "par":         directeur_nom,
            "commentaire": body.commentaire or "",
            "date":        now,
        })

        save_db_fn()

        if approuve:
            notifier_validation(tarifs_db[idx], directeur_nom)
        else:
            notifier_rejet(tarifs_db[idx], body.commentaire or "", directeur_nom)

        return {
            "message":        f"Tarif {'approuvé' if approuve else 'rejeté'} avec succès.",
            "tarif_id":       tarif_id,
            "nouveau_statut": tarifs_db[idx]["statut"],
            "date_decision":  now,
        }

    @router.get("/stats")
    def stats_directeur():
        today = datetime.now().strftime("%Y-%m-%d")
        return {
            "en_attente": sum(1 for t in tarifs_db if t.get("statut") == "EN_ATTENTE"),
            "approuves_aujourd_hui": sum(
                1 for t in tarifs_db
                if t.get("statut") == "VALIDE"
                and (t.get("dateDecision") or "").startswith(today)
            ),
            "rejetes_aujourd_hui": sum(
                1 for t in tarifs_db
                if t.get("statut") == "REJETE"
                and (t.get("dateDecision") or "").startswith(today)
            ),
            "alertes_ia": sum(
                1 for t in tarifs_db
                if t.get("statut") == "EN_ATTENTE"
                and (t.get("scoreIA") if t.get("scoreIA") is not None else 100) < 60
            ),
        }

    return router