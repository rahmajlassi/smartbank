# IA_BNA/app/services/prevision_ia.py
"""
Couche IA des prévisions de revenus (LLM Groq, comme le chatbot).

Principe : les CALCULS restent en Python (un LLM se trompe en arithmétique) ;
l'IA intervient là où elle apporte de la valeur :
  1. estimer_elasticite()   -> comment le volume réagit à un changement de prix
                               (rend la simulation réaliste : hausse de tarif => baisse de volume)
  2. analyser_prevision()   -> synthèse, points de vigilance et recommandations
Si Groq est indisponible, on retombe sur une élasticité par défaut / pas d'analyse.
"""
import hashlib
import json
import os
from typing import Optional

GROQ_MODEL = os.getenv("PREVISION_IA_MODEL", "llama-3.3-70b-versatile")

ELASTICITE_DEFAUT = -0.3      # hausse de 10 % du prix => -3 % de volume
ELASTICITE_MIN, ELASTICITE_MAX = -2.0, 0.0

_client = None
_cache: dict = {}             # évite de ré-appeler le LLM pour les mêmes données


def _get_client():
    global _client
    if _client is None:
        from groq import Groq             # pip install groq
        _client = Groq()                  # lit GROQ_API_KEY
    return _client


def _appel_json(systeme: str, contenu: dict, max_tokens: int = 700) -> dict:
    rep = _get_client().chat.completions.create(
        model=GROQ_MODEL,
        temperature=0.2,
        max_tokens=max_tokens,
        response_format={"type": "json_object"},
        messages=[
            {"role": "system", "content": systeme},
            {"role": "user", "content": json.dumps(contenu, ensure_ascii=False, default=str)},
        ],
    )
    return json.loads(rep.choices[0].message.content)


def _cle(*parts) -> str:
    return hashlib.sha256(json.dumps(parts, sort_keys=True, default=str).encode()).hexdigest()


# ── 1. Élasticité-prix ────────────────────────────────────────────

PROMPT_ELASTICITE = """Tu es un analyste tarifaire à la Banque Nationale Agricole (Tunisie).
On te donne une opération bancaire et un changement de tarif. Estime l'élasticité-prix de la
demande : variation relative du volume d'opérations pour 1 % de variation du prix.
Valeur entre -2.0 (clientèle très sensible au prix, alternatives faciles) et 0.0 (demande
captive : frais obligatoires, pas d'alternative). Une valeur typique pour des frais bancaires est
entre -0.1 et -0.6. Tiens compte de la nature de l'opération, de la catégorie et de l'ampleur
de la variation.
Réponds UNIQUEMENT par un objet JSON :
{"elasticite": -0.3, "explication": "1 à 2 phrases en français justifiant la valeur"}"""


def estimer_elasticite(nature: str, categorie: str,
                       valeur_actuelle: float, nouvelle_valeur: float) -> dict:
    cle = _cle("elast", nature, categorie, round(valeur_actuelle, 3), round(nouvelle_valeur, 3))
    if cle in _cache:
        return _cache[cle]
    try:
        r = _appel_json(PROMPT_ELASTICITE, {
            "natureOperation": nature,
            "categorie": categorie,
            "tarif_actuel": valeur_actuelle,
            "tarif_propose": nouvelle_valeur,
            "variation_pct": round((nouvelle_valeur - valeur_actuelle) / valeur_actuelle * 100, 1),
        }, max_tokens=300)
        e = max(ELASTICITE_MIN, min(ELASTICITE_MAX, float(r["elasticite"])))
        res = {"elasticite": round(e, 2),
               "explication": str(r.get("explication", ""))[:500],
               "source": "ia"}
    except Exception as ex:
        print(f"[prevision_ia] élasticité : IA indisponible ({ex}) -> valeur par défaut")
        return {"elasticite": ELASTICITE_DEFAUT,
                "explication": "Estimation IA indisponible : élasticité par défaut appliquée.",
                "source": "defaut"}
    _cache[cle] = res
    return res


# ── 2. Analyse de la prévision ────────────────────────────────────

PROMPT_ANALYSE = """Tu es un analyste financier à la Banque Nationale Agricole (Tunisie) et tu
t'adresses à un Directeur d'Agence. On te donne la prévision de revenus tarifaires par catégorie.
Rédige une analyse courte et concrète. N'invente AUCUN chiffre : utilise uniquement ceux fournis.
Réponds UNIQUEMENT par un objet JSON :
{"synthese": "2 à 3 phrases en français",
 "points_vigilance": ["...", "..."],      // 0 à 3 éléments (concentration, croissance faible/élevée...)
 "recommandations": ["...", "..."]}       // 1 à 3 actions concrètes"""


def analyser_prevision(prevision: dict) -> Optional[dict]:
    resume = {
        "nb_mois": prevision["nb_mois_projection"],
        "revenu_mensuel_actuel_total": prevision["revenu_mensuel_actuel_total"],
        "revenu_total_periode_projetee": prevision["revenu_total_periode_projetee"],
        "categories": [
            {
                "categorie": c["categorie"],
                "nb_tarifs_actifs": c["nb_tarifs_actifs"],
                "revenu_mensuel_actuel": c["revenu_mensuel_actuel"],
                "taux_croissance_mensuel_pct": round(c["taux_croissance_mensuel"] * 100, 2),
                "revenu_dernier_mois": c["projection"][-1]["revenu_estime"] if c["projection"] else None,
            }
            for c in prevision["categories"]
        ],
    }
    cle = _cle("analyse", resume)
    if cle in _cache:
        return _cache[cle]
    try:
        r = _appel_json(PROMPT_ANALYSE, resume, max_tokens=700)
        res = {
            "synthese": str(r.get("synthese", ""))[:800],
            "points_vigilance": [str(x) for x in r.get("points_vigilance", [])][:3],
            "recommandations": [str(x) for x in r.get("recommandations", [])][:3],
            "source": "ia",
        }
    except Exception as ex:
        print(f"[prevision_ia] analyse : IA indisponible ({ex})")
        return None
    _cache[cle] = res
    return res