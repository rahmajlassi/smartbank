import re
from fastapi import APIRouter, Query
from typing import Optional
from app.utils.helpers import load_raw_data, flatten, get_categorie, get_context
from app.services.ia_service import poser_question_ia
router = APIRouter()

raw_data = load_raw_data()
ALL_OPS  = flatten(raw_data)

@router.get("/operations")
def get_operations(
    search:   Optional[str] = Query(None),
    assiette: Optional[str] = Query(None),
    source:   Optional[str] = Query(None),
):
    ops = ALL_OPS
    if search:   ops = [o for o in ops if search.lower()   in o["nature"].lower()]
    if assiette: ops = [o for o in ops if assiette.lower() in o["assiette"].lower()]
    if source:   ops = [o for o in ops if o["source"] == source]
    return {"total": len(ops), "data": ops}

@router.get("/stats")
def get_stats():
    categories = {}
    for o in ALL_OPS:
        cat = get_categorie(o["nature"])
        categories[cat] = categories.get(cat, 0) + 1
    franco  = sum(1 for o in ALL_OPS if "FRANCO" in o["tarif"].upper())
    sources = {img: len([o for o in ALL_OPS if o["source"]==img]) for img in raw_data}
    return {"total_operations":len(ALL_OPS),"total_images":len(raw_data),
            "franco_count":franco,"par_categorie":categories,"par_image":sources}

@router.get("/categories")
def get_categories():
    cats = {}
    for o in ALL_OPS:
        cats.setdefault(get_categorie(o["nature"]), []).append(o)
    return cats

@router.get("/sources")
def get_sources():
    return list(raw_data.keys())

@router.post("/ia/question")
def poser_question(body: dict):
    question = body.get("question", "")
    reponse  = poser_question_ia(question, get_context(ALL_OPS))
    return {"reponse": reponse}
# ─────────────────────────────────────────────────────────────────────────────
# ROUTES À AJOUTER DANS main.py
# Importer en haut : from app.services.analyse_service import analyser_tarif
# ─────────────────────────────────────────────────────────────────────────────
 
# ── ANALYSE IA D'UN TARIF ────────────────────────────────────────────────────
@router.get("/tarifs/{tarif_id}/analyser")
def analyser_tarif_route(tarif_id: str):
    """
    Analyse IA d'un tarif existant par son ID.
    Retourne un score 0-100 et des recommandations.
    """
    tarif = db["tarifs"].find_one({"_id": ObjectId(tarif_id)})
    if not tarif:
        raise HTTPException(status_code=404, detail="Tarif introuvable")
 
    tarif_data = {
        "natureOperation": tarif.get("natureOperation", ""),
        "assiette":        tarif.get("assiette", ""),
        "tarif":           tarif.get("tarif", ""),
        "categorie":       tarif.get("categorie", ""),
        "statut":          tarif.get("statut", ""),
        "version":         tarif.get("version", 1),
        "historique":      tarif.get("historique", []),
    }
 
    resultat = analyser_tarif(tarif_data)
    return resultat
 
 
# ── ANALYSE IA D'UN TARIF TEMPORAIRE (avant création) ───────────────────────
@router.post("/tarifs/analyser-preview")
def analyser_tarif_preview(tarif_data: dict):
    """
    Analyse un tarif non encore enregistré (payload JSON direct).
    Utilisé dans le formulaire de création avant soumission.
    """
    resultat = analyser_tarif(tarif_data)
    return resultat
@router.get("/stats/tarifs")
def stats_tarifs():
    tarifs_fixes, tarifs_pct, franco, autres = [], [], 0, 0
    for o in ALL_OPS:
        t = o["tarif"].strip().upper()
        if not t: continue
        if t == "FRANCO": franco += 1
        elif "%" in t:    tarifs_pct.append(o)
        else:
            nums = re.findall(r"[\d,\.]+", t.replace(",","."))
            if nums:
                try:    tarifs_fixes.append({"nature":o["nature"],"valeur":float(nums[0]),"tarif":o["tarif"],"section":o["source"]})
                except: autres += 1
            else: autres += 1
    valeurs = [x["valeur"] for x in tarifs_fixes]
    return {
        "total":len(ALL_OPS),"franco":franco,
        "tarifs_pct":len(tarifs_pct),"tarifs_fixes":len(tarifs_fixes),"autres":autres,
        "min":min(valeurs) if valeurs else 0,"max":max(valeurs) if valeurs else 0,
        "moyenne":round(sum(valeurs)/len(valeurs),3) if valeurs else 0,
        "mediane":round(sorted(valeurs)[len(valeurs)//2],3) if valeurs else 0,
        "top5_plus_chers":sorted(tarifs_fixes,key=lambda x:x["valeur"],reverse=True)[:5],
        "top5_moins_chers":sorted(tarifs_fixes,key=lambda x:x["valeur"])[:5],
        "distribution":{"FRANCO":franco,"Tarif fixe (D)":len(tarifs_fixes),"Tarif %":len(tarifs_pct),"Autres":autres}
    }