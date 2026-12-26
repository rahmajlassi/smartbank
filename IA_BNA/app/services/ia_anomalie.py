# app/services/ia_anomalie.py
import json, math, os, re, unicodedata
import numpy as np
from sklearn.ensemble import IsolationForest

_JSON = os.path.join(os.path.dirname(__file__), "..", "scripts", "resultat_final.json")


# ───────────── utilitaires texte ─────────────
def _sans_accents(s):
    s = unicodedata.normalize("NFD", s or "")
    return "".join(c for c in s if unicodedata.category(c) != "Mn")


def _norm(s):
    return re.sub(r"[^a-z0-9\s]", " ", _sans_accents(s).lower())


def _tokens(s):
    return {m for m in _norm(s).split() if len(m) > 2}


def _jaccard(a, b):
    ta, tb = _tokens(a), _tokens(b)
    if not ta or not tb:
        return 0.0
    return len(ta & tb) / len(ta | tb)


def _valeur(s):
    m = re.search(r"(\d+[.,]?\d*)", (s or "").replace(",", "."))
    return float(m.group(1)) if m else 0.0


def _est_fixe(t):
    t = (t or "").upper().strip()
    return "%" not in t and t != "FRANCO" and _valeur(t) > 0


def famille_nature(nature):
    n = _norm(nature)
    if any(k in n for k in ("effet", "escompte", "impay", "protet")):
        return "effets"
    if any(k in n for k in ("cheque", "cnp", "certification")):
        return "cheques"
    if any(k in n for k in ("virement", "prelevement", "domiciliation")):
        return "virements"
    return "diverses"


def famille_categorie(categorie):
    c = _norm(categorie)
    if "effet" in c:
        return "effets"
    if "cheque" in c:
        return "cheques"
    if "virement" in c:
        return "virements"
    return "diverses"


# ───────────── référentiel BNA ─────────────
def _charger_referentiel():
    try:
        with open(_JSON, encoding="utf-8") as f:
            raw = json.load(f)
    except Exception as e:
        print(f"[ia_anomalie] référentiel introuvable : {e!r}")
        return []
    ref = []
    for rows in raw.values():
        for r in rows:
            t = (r.get("TARIF") or "").strip()
            if t:
                ref.append({"nature": (r.get("NATURE D'OPERATION") or "").strip(), "tarif": t})
    print(f"[ia_anomalie] référentiel chargé : {len(ref)} tarifs")
    return ref


_REF = _charger_referentiel()


def comparer_referentiel(tarif: dict) -> dict:
    """Compare un tarif fixe (en D) aux tarifs du référentiel BNA."""
    nature = tarif.get("natureOperation") or ""
    t = tarif.get("tarif") or ""
    if not _est_fixe(t):
        return {"applicable": False}

    valeur = _valeur(t)
    fixes = [r for r in _REF if _est_fixe(r["tarif"])]

    source = "similaires"
    cibles = [r for r in fixes if _jaccard(nature, r["nature"]) >= 0.3]
    if len(cibles) < 2:
        source = "categorie"
        fam = famille_categorie(tarif.get("categorie") or "")
        cibles = [r for r in fixes if famille_nature(r["nature"]) == fam]

    valeurs = sorted(_valeur(r["tarif"]) for r in cibles)
    if not valeurs:
        return {"applicable": False}

    maxi = valeurs[-1]
    return {
        "applicable": True,
        "source":     source,
        "nb":         len(valeurs),
        "min":        valeurs[0],
        "max":        maxi,
        "mediane":    valeurs[len(valeurs) // 2],
        "valeur":     valeur,
        "ratio":      (valeur / maxi) if maxi > 0 else 1.0,
    }


# ───────────── Isolation Forest ─────────────
def _vecteur(nature, tarif):
    t = (tarif or "").upper().strip()
    return [math.log1p(_valeur(t)), "%" in t, t == "FRANCO", "+RFJ" in t, "MIN" in t]


_X = [_vecteur(r["nature"], r["tarif"]) for r in _REF]
_MODELE = None
if len(_X) >= 10:
    _MODELE = IsolationForest(contamination=0.05, random_state=42).fit(
        np.array(_X, dtype=float)
    )


def score_anomalie(tarif: dict) -> dict:
    if _MODELE is None:
        return {"score_ml": None, "anomalie_ml": None,
                "message_ml": "Modèle statistique indisponible (référentiel vide)."}
    v = np.array([_vecteur(tarif.get("natureOperation"), tarif.get("tarif"))], dtype=float)
    s = float(_MODELE.decision_function(v)[0])
    anomalie = bool(_MODELE.predict(v)[0] == -1)
    if anomalie:
        message = ("Le modèle statistique (Isolation Forest) juge ce tarif atypique "
                   "par rapport aux tarifs habituels de la grille BNA.")
    else:
        message = ("Le modèle statistique (Isolation Forest) ne détecte rien d'anormal : "
                   "ce tarif ressemble aux tarifs habituels de la grille BNA.")
    return {"score_ml": round(s, 3), "anomalie_ml": anomalie, "message_ml": message}