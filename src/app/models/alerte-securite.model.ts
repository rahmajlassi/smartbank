export enum TypeAnomalie {
  HORAIRE_INHABITUEL = 'HORAIRE_INHABITUEL',
  ECHECS_REPETES = 'ECHECS_REPETES',
  IP_INHABITUELLE = 'IP_INHABITUELLE',
  LOCALISATION_INHABITUELLE = 'LOCALISATION_INHABITUELLE'
}

export enum SeveriteAlerte {
  FAIBLE = 'FAIBLE',
  MOYENNE = 'MOYENNE',
  ELEVEE = 'ELEVEE',
  CRITIQUE = 'CRITIQUE'
}

export enum StatutAlerte {
  NON_TRAITE = 'NON_TRAITE',
  TRAITE = 'TRAITE',
  IGNORE = 'IGNORE'
}

export interface AlerteSecurite {
  id: string;
  utilisateurId: string | null;
  email: string;
  ipAddress: string;
  typeAnomalie: TypeAnomalie;
  description: string;
  severite: SeveriteAlerte;
  statut: StatutAlerte;
  dateDetection: string;
}