export interface TarifPublie {
  id: string;
  natureOperation: string;
  categorie: string;
  assiette: string;
  tarif: string;
  devise?: string;
  dateEffet?: string;
  dateModification?: string;
  statut: string;
}

export interface CategorieTarif {
  valeur: string;
  libelle: string;
}

export interface GrilleTarifaireResponse {
  total: number;
  tarifs: TarifPublie[];
}

export interface CategoriesResponse {
  categories: CategorieTarif[];
}