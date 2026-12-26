
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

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

  scoreIA: number;
  pourcentageCoherent?: number;
  pourcentageIncoherent?: number;
  recommandationIA?: string;
  criteres?: CritereIA[];
  alertes?: string[];

  anomalieML?: boolean | null;
  scoreML?: number | null;
  messageML?: string;

  explicationIA?: string;
  erreurExplicationIA?: string;
}

@Injectable({
  providedIn: 'root'
})
export class ValidationService {

  // FastAPI (port 8000)
  private readonly apiUrl = 'http://localhost:8000/api/directeur/validations';

  constructor(private http: HttpClient) {}

  /** Liste des tarifs soumis */
  getTarifsSoumis(): Observable<TarifSoumis[]> {
    return this.http.get<any>(this.apiUrl).pipe(
      map((r: any) => Array.isArray(r) ? r : (r?.tarifs ?? r?.validations ?? r?.items ?? []))
    );
  }

  /** Detail d'un tarif (avec analyse IA) */
  getTarifById(id: string): Observable<TarifSoumis> {
    return this.http.get<TarifSoumis>(`${this.apiUrl}/${id}`);
  }

  /** Approuver ou rejeter */
  soumettrDecision(
    id: string,
    decision: 'approuver' | 'rejeter',
    commentaire: string
  ): Observable<any> {
    return this.http.post(`${this.apiUrl}/${id}/decider`, {
      decision,
      commentaire
    });
  }
}
