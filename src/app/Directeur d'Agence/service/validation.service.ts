import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface CritereIA {
  label: string;
  poids: number;
  scorePct: number;
  incorrectPct: number;
  pointsPerdus: number;
  statut: 'ok' | 'moyen' | 'ko';
  explication: string;
}

export interface TarifSoumis {
  id: string;
  natureOperation: string;
  categorie: string;
  assiette?: string;
  tarif: string;
  version: number;
  statut?: string;
  modifiePar?: string;
  dateModification?: string;
  datePublication?: string;

  // Analyse IA
  scoreIA: number;
  pourcentageCoherent?: number;
  pourcentageIncoherent?: number;
  recommandationIA?: string;
  criteres?: CritereIA[];
  alertes?: string[];

  // Modèle ML (Isolation Forest)
  anomalieML?: boolean | null;
  scoreML?: number | null;
  messageML?: string;

  // Explication LLM
  explicationIA?: string;
  erreurExplicationIA?: string;
}

@Injectable({
  providedIn: 'root'
})
export class ValidationService {

  // Spring Boot tourne sur le port 8081
  private readonly apiUrl = 'http://localhost:8081/api/directeur/validation';

  constructor(private http: HttpClient) {}

  /** Liste des tarifs soumis, en attente de validation */
  getTarifsSoumis(): Observable<TarifSoumis[]> {
    return this.http.get<TarifSoumis[]>(`${this.apiUrl}/tarifs`);
  }

  /** Détail d'un tarif soumis (avec l'analyse IA) */
  getTarifById(id: string): Observable<TarifSoumis> {
    return this.http.get<TarifSoumis>(`${this.apiUrl}/tarifs/${id}`);
  }

  /** Approuver ou rejeter un tarif (commentaire obligatoire si rejet) */
  soumettrDecision(
    id: string,
    decision: 'approuver' | 'rejeter',
    commentaire: string
  ): Observable<any> {
    return this.http.post(`${this.apiUrl}/tarifs/${id}/decision`, {
      decision,
      commentaire
    });
  }
}
