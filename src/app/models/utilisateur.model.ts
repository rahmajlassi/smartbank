export enum Role {
  SUPER_ADMIN = 'SUPER_ADMIN',
  RESPONSABLE_TARIFAIRE = 'RESPONSABLE_TARIFAIRE',
  DIRECTEUR_AGENCE = 'DIRECTEUR_AGENCE',
  CONSEILLER_BANCAIRE = 'CONSEILLER_BANCAIRE',
  AUDITEUR = 'AUDITEUR'
}

export interface Utilisateur {
  id: string;
  nom: string;
  prenom: string;
  email: string;
  role: Role;
  agence: string | null;

  actif: boolean;
  dateCreation: string;
  derniereConnexion: string | null;
}

export interface CreateUtilisateurRequest {
  nom: string;
  prenom: string;
  email: string;
  motDePasse: string;
  role: Role;
  agence: string | null;
}

export interface UpdateUtilisateurRequest {
  nom?: string;
  prenom?: string;
  email?: string;
  role?: Role;
  agence?: string | null;
  actif?: boolean;
}