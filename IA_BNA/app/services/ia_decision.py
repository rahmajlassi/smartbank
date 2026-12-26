# app/services/ia_decision.py
import os
from dotenv import load_dotenv
load_dotenv(override=True)
from groq import Groq

client = Groq(api_key=os.environ.get("GROQ_API_KEY"))
MODELE = os.environ.get("GROQ_MODEL", "openai/gpt-oss-20b")


def synthese_llm(tarif: dict, score: float, alertes: list,
                 anomalie_ml: bool = False, niveau: str = "") -> str:
    prompt = (
        "Tu es analyste tarifaire à la BNA. En 3 phrases maximum, en français, "
        "résume pour le Directeur d'Agence les points d'attention de ce tarif. "
        "Ne prends pas la décision à sa place.\n"
        f"Tarif : {tarif.get('natureOperation')} | {tarif.get('tarif')} | {tarif.get('categorie')}\n"
        f"Score : {score}/100 (niveau : {niveau})\n"
        f"Anomalie détectée par le modèle ML : {'oui' if anomalie_ml else 'non'}\n"
        f"Alertes : {alertes}"
    )
    try:
        r = client.chat.completions.create(
            model=MODELE,
            messages=[{"role": "user", "content": prompt}],
            temperature=0.2,
            max_tokens=1000,
            reasoning_effort="low",
        )
        return (r.choices[0].message.content or "").strip()
    except Exception as e:
        print(f"[IA] Groq indisponible : {e}")
        return ""