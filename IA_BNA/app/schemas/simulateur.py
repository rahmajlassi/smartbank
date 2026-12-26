# schemas/simulateur.py
from pydantic import BaseModel
from typing import Optional

class SimulationRequest(BaseModel):
    type_operation: str       # correspond à "designation" / natureOperation
    montant: float
    devise: str = "TND"
    type_compte: Optional[str] = None

class SimulationResponse(BaseModel):
    type_operation: str
    montant: float
    devise: str
    cout_calcule: float
    detail_calcul: str
    tarif_applique: str
    categorie: str
    date_tarif_publication: Optional[str] = None