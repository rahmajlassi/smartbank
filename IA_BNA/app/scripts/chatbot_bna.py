import os
import json
import re
from datetime import datetime

# tarifs_db.json est dans IA_BNA\app\scripts\ ; ce fichier est dans app\scripts\
_BASE_DIR = os.path.dirname(os.path.abspath(__file__))
TARIFS_DB_PATH = os.path.join(_BASE_DIR, "tarifs_db.json")


# ─────────────────────────────────────────────────────────────────────────────
# OUTILS
# ─────────────────────────────────────────────────────────────────────────────

def _norm(txt: str) -> str:
    txt = (txt or "").lower()
    for a, b in [("é","e"),("è","e"),("ê","e"),("à","a"),("â","a"),("ù","u"),
                 ("û","u"),("î","i"),("ï","i"),("ô","o"),("œ","oe"),("ç","c")]:
        txt = txt.replace(a, b)
    return txt


def _charger_fichier_tarifs() -> list:
    try:
        with open(TARIFS_DB_PATH, "r", encoding="utf-8") as f:
            data = json.load(f)
            if isinstance(data, list):
                return data
            for val in data.values():
                if isinstance(val, list):
                    return val
    except Exception as e:
        print(f"[WARN] Impossible de charger {TARIFS_DB_PATH} : {e}")
    return []


LIBELLES_STATUT = {
    "BROUILLON": "Brouillon",
    "EN_ATTENTE": "En attente de validation",
    "VALIDE": "Validé",
    "PUBLIE": "Publié",
    "REJETE": "Rejeté",
}


def _statut(t: dict) -> str:
    return (t.get("statut") or "").upper()


def _ligne_tarif(t: dict, detail: bool = False) -> str:
    base = (f"• {t.get('natureOperation','')} — {t.get('tarif','')}"
            f" [{LIBELLES_STATUT.get(_statut(t), _statut(t))}, v{t.get('version',1)}]")
    if detail:
        if t.get("assiette"):
            base += f" | Assiette : {t.get('assiette')}"
        if t.get("categorie"):
            base += f" | Catégorie : {t.get('categorie')}"
        if t.get("scoreIA") is not None:
            base += f" | Score : {round(t['scoreIA'], 1)}/100"
    return base


def _lister(titre: str, liste: list, max_items: int = 15, detail: bool = False) -> str:
    if not liste:
        return f"{titre} : aucun."
    lignes = [f"{titre} ({len(liste)}) :"]
    lignes += [_ligne_tarif(t, detail) for t in liste[:max_items]]
    if len(liste) > max_items:
        lignes.append(f"... et {len(liste) - max_items} autre(s).")
    return "\n".join(lignes)


def _mots_cles(question: str) -> list:
    exclus = {
        "quel", "quels", "quelle", "quelles", "est", "les", "des", "une", "veux",
        "savoir", "sont", "pour", "dans", "avec", "tarif", "tarifs", "combien",
        "nombre", "liste", "donne", "montre", "affiche", "coute", "cout", "frais",
        "prix", "operation", "operations", "cette", "celui", "moi"
    }
    q = re.sub(r"[^a-z0-9\s]", " ", _norm(question))
    return [m for m in q.split() if len(m) > 3 and m not in exclus]


def _chercher_tarifs(tarifs_db: list, question: str) -> list:
    mots = _mots_cles(question)
    if not mots:
        return []
    scores = []
    for t in tarifs_db:
        texte = _norm((t.get("natureOperation", "") or "") + " " + (t.get("categorie", "") or ""))
        nb = sum(1 for m in mots if m in texte)
        if nb:
            scores.append((nb, t))
    scores.sort(key=lambda x: -x[0])
    return [t for _, t in scores]


# ─────────────────────────────────────────────────────────────────────────────
# DÉTECTION D'INTENTION
# ─────────────────────────────────────────────────────────────────────────────

def detecter_intention(question: str) -> str:
    q = _norm(question)

    if any(w in q for w in [
        "statistique", "repartition", "actif", "total", "count", "nb ", "nbre",
        "combien de tarifs", "combien de ", "combien y a", "combien sont",
        "nombre de", "quel nombre"
    ]):
        return "STATS"

    if any(w in q for w in [
        "version", "historique", "modification", "modifie", "modifi",
        "ancien tarif", "avant", "evolu", "dernier", "precedent"
    ]):
        return "VERSIONING"

    if re.search(r"\bia\b", q) or any(w in q for w in [
        "score", "intelligence", "analyse", "coherence", "risque",
        "refus", "faible", "inferieur", "scoring"
    ]):
        return "ANALYSE_IA"

    if any(w in q for w in [
        "publi", "visible", "en attente", "valide", "brouillon", "rejete", "rejet",
        "attente", "workflow", "soumis", "approuv", "statut", "etat",
        "validation", "en cours"
    ]):
        return "PUBLICATION"

    return "TARIF"


# ─────────────────────────────────────────────────────────────────────────────
# RÉPONSES PAR INTENTION
# ─────────────────────────────────────────────────────────────────────────────

def _repondre_stats(tarifs_db: list) -> str:
    par_statut = {}
    par_cat = {}
    versions = 0
    derniere = None
    for t in tarifs_db:
        s = _statut(t)
        par_statut[s] = par_statut.get(s, 0) + 1
        cat = t.get("categorie", "Autre")
        par_cat[cat] = par_cat.get(cat, 0) + 1
        versions += t.get("version", 1)
        ds = t.get("dateModification", "")
        if ds:
            try:
                d = datetime.fromisoformat(ds[:19])
                if derniere is None or d > derniere:
                    derniere = d
            except Exception:
                pass

    lignes = [
        f"Total de tarifs en base : {len(tarifs_db)}",
        f"  • Brouillon : {par_statut.get('BROUILLON', 0)}",
        f"  • En attente : {par_statut.get('EN_ATTENTE', 0)}",
        f"  • Validés : {par_statut.get('VALIDE', 0)}",
        f"  • Publiés : {par_statut.get('PUBLIE', 0)}",
        f"  • Rejetés : {par_statut.get('REJETE', 0)}",
        f"Versions totales : {versions}",
        f"Dernière modification : {derniere.strftime('%d/%m/%Y à %H:%M') if derniere else 'Aucune'}",
        "",
        "Répartition par catégorie :",
    ]
    for cat, nb in sorted(par_cat.items(), key=lambda x: -x[1]):
        lignes.append(f"  - {cat} : {nb}")
    return "\n".join(lignes)


def _repondre_versioning(question: str, tarifs_db: list) -> str:
    trouves = _chercher_tarifs(tarifs_db, question)
    if trouves:
        t = trouves[0]
        histo = t.get("historique", []) or []
        lignes = [
            f"Tarif : {t.get('natureOperation','')}",
            f"Version actuelle : v{t.get('version',1)}",
            f"Tarif actuel : {t.get('tarif','')}",
            f"Statut : {LIBELLES_STATUT.get(_statut(t), _statut(t))}",
            f"Dernière modification : {str(t.get('dateModification',''))[:10]}",
        ]
        if histo:
            lignes.append(f"Historique ({len(histo)} entrée(s)) :")
            for h in reversed(histo[-5:]):
                lignes.append(
                    f"  v{h.get('version','?')} | Ancien tarif : {h.get('ancienTarif','?')}"
                    f" | Motif : {h.get('motif','?')}"
                    f" | {str(h.get('dateModification','?'))[:10]}"
                )
        else:
            lignes.append("Aucune modification antérieure.")
        return "\n".join(lignes)

    multi = sorted([t for t in tarifs_db if t.get("version", 1) > 1],
                   key=lambda x: x.get("version", 1), reverse=True)
    if not multi:
        return "Aucun tarif n'a été modifié (tous sont en version 1)."
    lignes = [f"Tarifs ayant plusieurs versions ({len(multi)}) :"]
    for t in multi[:10]:
        lignes.append(
            f"  • {t.get('natureOperation','')} — v{t.get('version')} "
            f"({len(t.get('historique', []))} modif.) — {t.get('tarif','')}"
        )
    return "\n".join(lignes)


def _repondre_analyse_ia(question: str, tarifs_db: list) -> str:
    q = _norm(question)
    avec_score = [(t.get("scoreIA") or 0, t) for t in tarifs_db if t.get("scoreIA") is not None]
    if not avec_score:
        return "Aucun tarif n'a encore été analysé par l'IA."

    if "meilleur" in q or "top" in q:
        avec_score.sort(key=lambda x: -x[0])
        lignes = ["Top 10 des meilleurs scores :"]
        for sc, t in avec_score[:10]:
            lignes.append(f"  {round(sc,1)}/100 — {t.get('natureOperation','')} ({_statut(t)})")
        return "\n".join(lignes)

    if any(w in q for w in ["faible", "inferieur", "risque", "incoh", "refus"]):
        faibles = sorted([(s, t) for s, t in avec_score if s < 60], key=lambda x: x[0])
        if not faibles:
            return "Aucun tarif avec un score inférieur à 60."
        lignes = [f"Tarifs avec un score < 60 ({len(faibles)}) :"]
        for sc, t in faibles[:15]:
            lignes.append(f"  {round(sc,1)}/100 — {t.get('natureOperation','')} ({_statut(t)})")
        return "\n".join(lignes)

    trouves = [t for t in _chercher_tarifs(tarifs_db, question) if t.get("scoreIA") is not None]
    if trouves:
        t = trouves[0]
        return (f"Tarif : {t.get('natureOperation','')}\n"
                f"Score IA : {round(t['scoreIA'],1)}/100\n"
                f"Statut : {LIBELLES_STATUT.get(_statut(t), _statut(t))}\n"
                f"Version : v{t.get('version',1)}")

    par_cat = {}
    for sc, t in avec_score:
        par_cat.setdefault(t.get("categorie", "Autre"), []).append(sc)
    lignes = ["Score moyen par catégorie :"]
    for cat, scs in sorted(par_cat.items()):
        lignes.append(f"  {cat} : {round(sum(scs)/len(scs),1)}/100 ({len(scs)} tarifs)")
    return "\n".join(lignes)


def _repondre_publication(question: str, tarifs_db: list) -> str:
    q = _norm(question)
    par = lambda s: [t for t in tarifs_db if _statut(t) == s]
    publies, attente, brouillons, valides, rejetes = (
        par("PUBLIE"), par("EN_ATTENTE"), par("BROUILLON"), par("VALIDE"), par("REJETE")
    )

    if "brouillon" in q:
        return _lister("Tarifs en brouillon", brouillons)
    if "rejet" in q:
        return _lister("Tarifs rejetés", rejetes)
    if "attente" in q or "validation" in q or "en cours" in q or "pas encore" in q:
        return _lister("Tarifs en attente de validation", attente)
    if "valide" in q:
        return _lister("Tarifs validés (prêts à publier)", valides, 20)
    if "publi" in q or "visible" in q:
        return _lister("Tarifs publiés", publies, 20, detail=True)

    return (
        "Statuts des tarifs :\n"
        f"  • Publiés : {len(publies)}\n"
        f"  • Validés (prêts à publier) : {len(valides)}\n"
        f"  • En attente de validation : {len(attente)}\n"
        f"  • Brouillons : {len(brouillons)}\n"
        f"  • Rejetés : {len(rejetes)}"
    )


def _repondre_tarif(question: str, tarifs_db: list) -> str:
    trouves = _chercher_tarifs(tarifs_db, question)
    if not trouves:
        return ("Je n'ai trouvé aucun tarif correspondant. "
                "Essaie avec le nom de l'opération (ex : « virement international », "
                "« chèque de banque », « tenue de compte »).")
    return _lister("Tarifs correspondants", trouves, 8, detail=True)


# ─────────────────────────────────────────────────────────────────────────────
# FONCTION PRINCIPALE (même signature qu'avant)
# ─────────────────────────────────────────────────────────────────────────────

def poser_question_ia(
    question: str,
    context_referentiel: str = "",
    tarifs_db: list = None
) -> str:
    if not tarifs_db:
        tarifs_db = _charger_fichier_tarifs()
        if not tarifs_db:
            return ("Impossible de charger la base des tarifs. "
                    "Vérifie que tarifs_db.json existe et est valide.")

    intention = detecter_intention(question)

    if intention == "STATS":
        return _repondre_stats(tarifs_db)
    if intention == "VERSIONING":
        return _repondre_versioning(question, tarifs_db)
    if intention == "ANALYSE_IA":
        return _repondre_analyse_ia(question, tarifs_db)
    if intention == "PUBLICATION":
        return _repondre_publication(question, tarifs_db)
    return _repondre_tarif(question, tarifs_db)