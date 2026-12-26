"""
app/services/ia_rapport.py
Synthèse IA du rapport de conformité (Auditeur).

- construire_stats()      : agrège les tarifs de la période (calcul déterministe)
- synthese_rapport_llm()  : LLM via Groq (modèle configurable : GROQ_MODEL) -> résumé, risques, recommandations
- Fallback automatique si pas de clé / erreur réseau / JSON invalide
- Aucun nom d'utilisateur n'est envoyé au LLM (agrégats uniquement)

pip install groq
Variable d'environnement : GROQ_API_KEY
"""
import hashlib
import json
import logging
import os
from collections import Counter
from xml.sax.saxutils import escape

logger = logging.getLogger(__name__)

# llama-3.3-70b-versatile est retiré par Groq (16/08/2026) -> remplaçant officiel
MODEL = os.getenv("GROQ_MODEL", "openai/gpt-oss-120b")
SEUIL_ALERTE = 60
NIVEAUX = {"FAIBLE", "MODERE", "ELEVE"}
_CACHE: dict = {}          # évite de ré-appeler le LLM pour la même période/données


# ───────────────────────── 1. Statistiques ─────────────────────────
def construire_stats(tarifs: list):
    """Retourne (stats, alertes). Un scoreIA None n'est PAS compté comme 100
    (et un score 0 reste 0, contrairement à `x or 100`)."""
    total = len(tarifs)
    par_statut = Counter(t.get("statut", "?") for t in tarifs)
    par_categorie = Counter(t.get("categorie", "Autre") for t in tarifs)
    par_resp = Counter(t.get("modifiePar", "Inconnu") for t in tarifs)

    scores = [t["scoreIA"] for t in tarifs if t.get("scoreIA") is not None]
    alertes = sorted(
        (t for t in tarifs
         if t.get("scoreIA") is not None and t["scoreIA"] < SEUIL_ALERTE),
        key=lambda t: t["scoreIA"],
    )
    top_part = round(par_resp.most_common(1)[0][1] / total * 100, 1) if total else 0

    stats = {
        "total_evenements": total,
        "par_statut": dict(par_statut),
        "par_categorie": dict(par_categorie.most_common(6)),
        "score_ia_moyen": round(sum(scores) / len(scores), 1) if scores else None,
        "nb_sans_score": total - len(scores),
        "nb_alertes_ia": len(alertes),
        "taux_alertes_pct": round(len(alertes) / total * 100, 1) if total else 0,
        "taux_rejet_pct": round(par_statut.get("REJETE", 0) / total * 100, 1) if total else 0,
        "part_activite_top_responsable_pct": top_part,
        "nb_responsables": len(par_resp),
    }
    return stats, alertes


# ───────────────────────── 2. Fallback ─────────────────────────
def _fallback(stats: dict) -> dict:
    taux = stats["taux_alertes_pct"]
    niveau = "ELEVE" if taux >= 25 else "MODERE" if taux >= 10 else "FAIBLE"
    risques, reco = [], []
    if stats["nb_alertes_ia"]:
        risques.append(f"{stats['nb_alertes_ia']} tarif(s) sous le seuil de cohérence IA ({taux}%).")
        reco.append("Revoir en priorité les tarifs à score IA faible avant publication.")
    if stats["part_activite_top_responsable_pct"] >= 50 and stats["nb_responsables"] > 1:
        risques.append("Forte concentration de l'activité sur un seul responsable.")
        reco.append("Renforcer la séparation des tâches (double validation).")
    if stats["taux_rejet_pct"] >= 20:
        risques.append(f"Taux de rejet élevé ({stats['taux_rejet_pct']}%).")
        reco.append("Analyser les motifs de rejet récurrents avec les responsables tarifaires.")
    if not risques:
        risques.append("Aucun point de risque majeur détecté sur la période.")
        reco.append("Poursuivre le suivi périodique.")
    return {
        "source": "regles",
        "niveau_risque": niveau,
        "resume": (f"Sur la période, {stats['total_evenements']} événement(s) tarifaire(s) ont été "
                   f"enregistrés, avec un score IA moyen de {stats['score_ia_moyen']}/100."),
        "risques": risques,
        "recommandations": reco,
    }


# ───────────────────────── 3. LLM ─────────────────────────
_SYSTEM = (
    "Tu es un auditeur interne senior d'une banque tunisienne (BNA). "
    "À partir des indicateurs fournis, rédige une synthèse de conformité tarifaire en français "
    "professionnel. N'utilise QUE les chiffres fournis, n'invente aucune donnée, aucun nom. "
    "Réponds uniquement par un objet JSON de la forme : "
    '{"niveau_risque": "FAIBLE|MODERE|ELEVE", "resume": "2-3 phrases", '
    '"risques": ["... (max 4)"], "recommandations": ["... (max 4, actionnables)"]}'
)


def _valider(data: dict) -> dict:
    niveau = str(data.get("niveau_risque", "")).upper().replace("É", "E")
    if niveau not in NIVEAUX:
        raise ValueError("niveau_risque invalide")
    resume = str(data.get("resume", "")).strip()
    risques = [str(x).strip() for x in data.get("risques", []) if str(x).strip()][:4]
    reco = [str(x).strip() for x in data.get("recommandations", []) if str(x).strip()][:4]
    if not resume or not reco:
        raise ValueError("réponse incomplète")
    return {"source": "llm", "niveau_risque": niveau, "resume": resume,
            "risques": risques, "recommandations": reco}


def synthese_rapport_llm(stats: dict, alertes: list) -> dict:
    if stats["total_evenements"] == 0:
        return {"source": "regles", "niveau_risque": "FAIBLE",
                "resume": "Aucun événement tarifaire sur la période.",
                "risques": [], "recommandations": []}

    payload = {
        "indicateurs": stats,
        "tarifs_les_plus_critiques": [
            {"designation": str(t.get("natureOperation", "-"))[:80],
             "score_ia": t.get("scoreIA"), "statut": t.get("statut")}
            for t in alertes[:8]
        ],
    }
    cle = hashlib.sha256(json.dumps(payload, sort_keys=True).encode()).hexdigest()
    if cle in _CACHE:
        return _CACHE[cle]

    api_key = os.getenv("GROQ_API_KEY")
    if not api_key:
        logger.warning("GROQ_API_KEY absente -> fallback règles")
        return _fallback(stats)

    try:
        from groq import Groq
        client = Groq(api_key=api_key, timeout=20)
        rep = client.chat.completions.create(
            model=MODEL,
            temperature=0.2,
            max_tokens=2000,            # gpt-oss: les tokens de raisonnement comptent
            reasoning_effort="low",
            response_format={"type": "json_object"},
            messages=[
                {"role": "system", "content": _SYSTEM},
                {"role": "user", "content": json.dumps(payload, ensure_ascii=False)},
            ],
        )
        resultat = _valider(json.loads(rep.choices[0].message.content))
        _CACHE[cle] = resultat
        return resultat
    except Exception as e:                       # réseau, quota, JSON invalide...
        logger.warning("Synthèse LLM indisponible (%s) -> fallback règles", e)
        return _fallback(stats)


# ───────────────────────── 4. Utilitaire PDF ─────────────────────────
def texte_pdf(s: str) -> str:
    """Échappe le XML de reportlab et remplace les caractères hors Latin-1/cp1252
    (ex. flèches, ≥) qui s'afficheraient en carrés noirs avec Helvetica."""
    return escape(str(s).encode("cp1252", "replace").decode("cp1252"))