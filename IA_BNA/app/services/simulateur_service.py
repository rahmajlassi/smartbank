# services/simulateur_service.py
import re
from motor.motor_asyncio import AsyncIOMotorClient
from schemas.simulateur import SimulationRequest, SimulationResponse

class SimulateurService:
    def __init__(self, mongo_client: AsyncIOMotorClient):
        self.collection = mongo_client["bna_db"]["tarifs"]

    async def get_tarif_actif(self, type_operation: str):
        tarif = await self.collection.find_one({
            "natureOperation": {"$regex": type_operation, "$options": "i"},
            "statut": "PUBLIE"
        })
        if not tarif:
            raise ValueError(f"Aucun tarif publié trouvé pour '{type_operation}'")
        return tarif

    def parser_et_calculer(self, tarif_str: str, montant: float) -> tuple[float, str]:
        tarif_str = tarif_str.strip().lower()

        # Cas pourcentage : "0.5%" ou "0.5 %"
        match_pct = re.search(r"(\d+(?:\.\d+)?)\s*%", tarif_str)
        if match_pct:
            taux = float(match_pct.group(1))
            cout = round(montant * taux / 100, 3)
            detail = f"{taux}% de {montant} {('TND')} = {cout}"

            min_match = re.search(r"min\s*(\d+(?:\.\d+)?)", tarif_str)
            max_match = re.search(r"max\s*(\d+(?:\.\d+)?)", tarif_str)
            if min_match and cout < float(min_match.group(1)):
                cout = float(min_match.group(1))
                detail += f" → minimum appliqué : {cout}"
            if max_match and cout > float(max_match.group(1)):
                cout = float(max_match.group(1))
                detail += f" → maximum appliqué : {cout}"
            return cout, detail

        # Cas montant fixe : "10 dt" ou "10"
        match_fixe = re.search(r"(\d+(?:\.\d+)?)", tarif_str)
        if match_fixe:
            cout = float(match_fixe.group(1))
            return cout, f"Tarif fixe appliqué : {cout}"

        raise ValueError(f"Format de tarif non reconnu : '{tarif_str}'")

    async def simuler(self, request: SimulationRequest) -> SimulationResponse:
        tarif_doc = await self.get_tarif_actif(request.type_operation)
        cout, detail = self.parser_et_calculer(tarif_doc["tarif"], request.montant)

        return SimulationResponse(
            type_operation=tarif_doc["natureOperation"],
            montant=request.montant,
            devise=request.devise,
            cout_calcule=cout,
            detail_calcul=detail,
            tarif_applique=tarif_doc["tarif"],
            categorie=tarif_doc.get("categorie", ""),
            date_tarif_publication=str(tarif_doc.get("datePublication", ""))
        )