export interface TarifHistorique {
  version: number;
  ancienTarif: string;
  ancienneAssiette: string;
  ancienneCategorie: string;
  ancienStatut: string;
  modifiePar: string;
  dateModification: string;
  motif: string;
}

export interface Tarif {
  id?: string;
  natureOperation: string;
  assiette: string;
  tarif: string;
  categorie: string;
  statut: string;
  version: number;
  modifiePar: string;
  dateModification: string;
  datePublication?: string;
  actif: boolean;
  scoreIA?: number;
  statutIA?: string;
  anomaliesIA?: string[];
  historique?: TarifHistorique[];
}