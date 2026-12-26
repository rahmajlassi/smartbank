"""
Tâche 3 - Conseiller Bancaire : Consultation de la grille tarifaire publiée.

Suit le même pattern que tarif_score_router.create_validation_router(TARIFS_DB, save_db) :
une factory function qui reçoit la référence partagée TARIFS_DB, pour rester toujours
synchronisé avec le reste de l'application (mêmes données que /api/tarifs).

Placement : à la racine du projet, au même niveau que main.py, tarif_score_router.py
et routes_previsions.py (pour suivre la même convention d'import que ces deux fichiers).
"""

from fastapi import APIRouter, Query
from typing import Optional, List, Dict


def normaliser_texte(texte: str) -> str:
    """Minuscule + suppression des accents, pour comparer les catégories sans erreur."""
    texte = (texte or "").lower()
    remplacements = {"é": "e", "è": "e", "ê": "e", "à": "a", "â": "a", "ô": "o", "î": "i", "ç": "c"}
    for accent, sans_accent in remplacements.items():
        texte = texte.replace(accent, sans_accent)
    return texte


def create_grille_router(tarifs_db: List[Dict]) -> APIRouter:
    router = APIRouter()

    @router.get("/api/tarifs/publies")
    def obtenir_grille_tarifaire(
        categorie: Optional[str] = Query(
            None,
            description="Opérations sur effets | Opérations par chèques | Virements & prélèvements | Opérations diverses"
        ),
        recherche: Optional[str] = Query(
            None, description="Recherche libre sur le libellé de l'opération"
        ),
    ):
        """
        Grille tarifaire publiée (statut = PUBLIE), filtrable par catégorie réelle
        (champ 'categorie' déjà présent sur chaque tarif) et par mot-clé.
        """
        tarifs_publies = [t for t in tarifs_db if t.get("statut") == "PUBLIE"]

        if categorie:
            cat_norm = normaliser_texte(categorie)
            tarifs_publies = [
                t for t in tarifs_publies
                if normaliser_texte(t.get("categorie", "")) == cat_norm
            ]

        if recherche:
            recherche_norm = normaliser_texte(recherche)
            tarifs_publies = [
                t for t in tarifs_publies
                if recherche_norm in normaliser_texte(t.get("natureOperation", ""))
            ]

        tarifs_publies = sorted(tarifs_publies, key=lambda t: t.get("natureOperation", ""))

        return {"total": len(tarifs_publies), "tarifs": tarifs_publies}

    @router.get("/api/tarifs/categories")
    def obtenir_categories_disponibles():
        """
        Catégories réellement présentes dans TARIFS_DB (dérivées de get_categorie()
        côté backend), pour alimenter les boutons de filtre du frontend.
        """
        categories_presentes = sorted({
            t.get("categorie", "") for t in tarifs_db if t.get("categorie")
        })
        return {
            "categories": [
                {"valeur": cat, "libelle": cat} for cat in categories_presentes
            ]
        }

    return router