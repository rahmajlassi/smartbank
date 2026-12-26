import json, re
from app.core.config import RESULT_JSON_PATH

def load_raw_data() -> dict:
    with open(RESULT_JSON_PATH, encoding="utf-8") as f:
        return json.load(f)

def flatten(data: dict) -> list:
    result = []
    for img, rows in data.items():
        for row in rows:
            if row["ASSIETTE"] or row["TARIF"]:
                result.append({
                    "source":   img,
                    "nature":   row["NATURE D'OPERATION"],
                    "assiette": row["ASSIETTE"],
                    "tarif":    row["TARIF"],
                })
    return result

def get_categorie(nature: str) -> str:
    n = nature.strip().upper()
    if any(k in n for k in ["EFFET","ESCOMPTE","IMPAY","PROTET"]):
        return "Opérations sur effets"
    if any(k in n for k in ["CHEQUE","CNP","CERTIFICATION"]):
        return "Opérations par chèques"
    if any(k in n for k in ["VIREMENT","PRELEVEMENT","DOMICILIATION"]):
        return "Virements & prélèvements"
    return "Opérations diverses"

def get_context(all_ops: list) -> str:
    """Contexte complet envoyé à Groq — toutes les opérations avec tarif."""
    lignes = []
    categorie_courante = None

    for o in all_ops:
        if not o["tarif"]:
            continue  # ignorer les headers sans tarif

        cat = get_categorie(o["nature"])

        # Ajouter un séparateur de catégorie pour aider Groq à s'y retrouver
        if cat != categorie_courante:
            lignes.append(f"\n[{cat}]")
            categorie_courante = cat

        assiette = f" | Assiette: {o['assiette']}" if o["assiette"] else ""
        lignes.append(f"  • {o['nature']}{assiette} → {o['tarif']}")

    return "\n".join(lignes)