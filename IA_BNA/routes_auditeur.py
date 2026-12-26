from fastapi import APIRouter, Query
from typing import Optional
from datetime import datetime

def create_auditeur_router(tarifs_db: list):
    router = APIRouter(prefix="/api/auditeur/historique", tags=["Auditeur"])

    @router.get("/utilisateurs")
    def get_utilisateurs():
        """Retourne la liste unique des utilisateurs ayant effectué des modifications."""
        utilisateurs = set()
        for tarif in tarifs_db:
            if tarif.get("modifiePar"):
                utilisateurs.add(tarif["modifiePar"])
            # Parcourt aussi l'historique interne si présent
            for h in tarif.get("historique", []):
                if h.get("modifiePar"):
                    utilisateurs.add(h["modifiePar"])
        return sorted(list(utilisateurs))

    @router.get("/types-operation")
    def get_types_operation():
        """Retourne les types d'opération distincts présents dans l'historique."""
        types = set()
        for tarif in tarifs_db:
            for h in tarif.get("historique", []):
                if h.get("typeOperation"):
                    types.add(h["typeOperation"])
        # Types par défaut si historique vide
        if not types:
            types = {"CREATION", "MODIFICATION", "VALIDATION", "REJET", "PUBLICATION"}
        return sorted(list(types))

    @router.get("")
    def get_historique(
        page: int = Query(0, ge=0),
        size: int = Query(20, ge=1, le=100),
        dateDebut: Optional[str] = None,
        dateFin:   Optional[str] = None,
        utilisateur:   Optional[str] = None,
        typeOperation: Optional[str] = None,
    ):
        """Retourne l'historique paginé et filtré des événements d'audit."""
        evenements = []

        for tarif in tarifs_db:
            # Événement de création (ligne principale du tarif)
            ev_creation = {
                "tarifId":       tarif.get("id", ""),
                "designation":   tarif.get("designation", ""),
                "typeOperation": "CREATION",
                "utilisateur":   tarif.get("modifiePar", "système"),
                "dateEvenement": tarif.get("dateCreation", tarif.get("dateModification", "")),
                "statutApres":   tarif.get("statut", ""),
                "ancienneValeur": None,
                "motif":         None,
            }
            evenements.append(ev_creation)

            # Événements depuis l'historique interne du tarif
            for h in tarif.get("historique", []):
                ev = {
                    "tarifId":       tarif.get("id", ""),
                    "designation":   tarif.get("designation", ""),
                    "typeOperation": h.get("typeOperation", "MODIFICATION"),
                    "utilisateur":   h.get("modifiePar", tarif.get("modifiePar", "système")),
                    "dateEvenement": h.get("date", h.get("dateModification", "")),
                    "statutApres":   h.get("statut", tarif.get("statut", "")),
                    "ancienneValeur": h.get("ancienneValeur", None),
                    "motif":         h.get("motif", h.get("commentaire", None)),
                }
                evenements.append(ev)

        # ── Filtres ──────────────────────────────────────────────
        if utilisateur:
            evenements = [e for e in evenements if e["utilisateur"] == utilisateur]

        if typeOperation:
            evenements = [e for e in evenements if e["typeOperation"] == typeOperation]

        if dateDebut:
            try:
                dt_debut = datetime.fromisoformat(dateDebut.replace("Z", "+00:00"))
                evenements = [
                    e for e in evenements
                    if e["dateEvenement"] and
                    datetime.fromisoformat(e["dateEvenement"].replace("Z", "+00:00")) >= dt_debut
                ]
            except ValueError:
                pass

        if dateFin:
            try:
                dt_fin = datetime.fromisoformat(dateFin.replace("Z", "+00:00"))
                evenements = [
                    e for e in evenements
                    if e["dateEvenement"] and
                    datetime.fromisoformat(e["dateEvenement"].replace("Z", "+00:00")) <= dt_fin
                ]
            except ValueError:
                pass

        # ── Tri par date décroissante ─────────────────────────────
        evenements.sort(
            key=lambda e: e["dateEvenement"] or "",
            reverse=True
        )

        # ── Pagination ───────────────────────────────────────────
        total = len(evenements)
        debut = page * size
        fin   = debut + size

        return {
            "data":  evenements[debut:fin],
            "total": total,
            "page":  page,
            "size":  size,
        }

    return router