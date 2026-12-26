# routers/simulateur.py
from fastapi import APIRouter, HTTPException, Depends
from schemas.simulateur import SimulationRequest, SimulationResponse
from services.simulateur_service import SimulateurService
from dependencies import get_simulateur_service  # injecte le client Mongo

router = APIRouter(prefix="/api/simulateur", tags=["Simulateur"])

@router.post("/calculer", response_model=SimulationResponse)
async def calculer_frais(
    request: SimulationRequest,
    service: SimulateurService = Depends(get_simulateur_service)
):
    try:
        return await service.simuler(request)
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))


@router.get("/types-operations")
async def lister_types_operations(
    service: SimulateurService = Depends(get_simulateur_service)
):
    cursor = service.collection.find(
        {"statut": "PUBLIE"},
        {"natureOperation": 1, "categorie": 1, "tarif": 1}
    )
    types = await cursor.to_list(length=200)
    return [
        {
            "designation": t["natureOperation"],
            "categorie": t.get("categorie", ""),
            "variable": "%" in t.get("tarif", "")
        }
        for t in types
    ]