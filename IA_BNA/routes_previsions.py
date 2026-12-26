# routes_previsions.py
from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel
from app.services.prevision_service import calculer_prevision_agence, simuler_impact_tarif

router = APIRouter(prefix="/api/previsions", tags=["Prévisions IA"])


class SimulerImpactRequest(BaseModel):
    tarif_id: str
    nouvelle_valeur: float
    nb_mois: int = 6
    avec_ia: bool = True


@router.get("/agence/{agence_id}")
def get_prevision_agence(
    agence_id: str,
    nb_mois: int = Query(6, ge=1, le=24),
    avec_ia: bool = Query(True),
):
    try:
        return calculer_prevision_agence(agence_id, nb_mois, avec_ia)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/simuler-impact")
def post_simuler_impact(payload: SimulerImpactRequest):
    try:
        return simuler_impact_tarif(
            payload.tarif_id,
            payload.nouvelle_valeur,
            payload.nb_mois,
            payload.avec_ia,
        )
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# Ancienne route GET conservée pour compatibilité
@router.get("/tarif/{tarif_id}/impact")
def get_impact_tarif(
    tarif_id: str,
    nouvelle_valeur: float,
    nb_mois: int = Query(6, ge=1, le=24),
    avec_ia: bool = Query(True),
):
    try:
        return simuler_impact_tarif(tarif_id, nouvelle_valeur, nb_mois, avec_ia)
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))