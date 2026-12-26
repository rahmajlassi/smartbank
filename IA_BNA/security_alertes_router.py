from fastapi import APIRouter
from pydantic import BaseModel
from typing import List
from security_alertes_service import detecter_anomalies

router = APIRouter()


class LogConnexionItem(BaseModel):
    email: str
    ipAddress: str
    dateHeure: str
    succes: bool


class AnalyseConnexionRequest(BaseModel):
    email: str
    ipAddress: str
    dateHeure: str
    succes: bool
    historique: List[LogConnexionItem]


class AnomalieDetectee(BaseModel):
    typeAnomalie: str
    description: str
    severite: str


@router.post("/api/ia/securite/analyser", response_model=List[AnomalieDetectee])
def analyser_connexion(request: AnalyseConnexionRequest):
    historique_dicts = [h.dict() for h in request.historique]
    anomalies = detecter_anomalies(
        email=request.email,
        ip_address=request.ipAddress,
        date_heure_str=request.dateHeure,
        succes=request.succes,
        historique=historique_dicts
    )
    return anomalies