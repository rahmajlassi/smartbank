import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface EvenementAuditDTO {
  tarifId: string;
  designation: string;
  typeOperation: string;
  utilisateur: string;
  dateEvenement: string;
  statutApres: string;
  ancienneValeur: Record<string, any> | null;
  motif: string | null;
}

export interface HistoriqueResponse {
  data: EvenementAuditDTO[];
  total: number;
  page: number;
  size: number;
}

@Injectable({ providedIn: 'root' })
export class AuditeurHistoriqueService {

  private readonly BASE_URL = 'http://localhost:8000/api/auditeur/historique';

  constructor(private http: HttpClient) {}

  getHistorique(params: {
    page?: number;
    size?: number;
    dateDebut?: string;
    dateFin?: string;
    utilisateur?: string;
    typeOperation?: string;
  }): Observable<HistoriqueResponse> {
    let httpParams = new HttpParams();
    if (params.page !== undefined) httpParams = httpParams.set('page', params.page);
    if (params.size !== undefined) httpParams = httpParams.set('size', params.size);
    if (params.dateDebut) httpParams = httpParams.set('dateDebut', params.dateDebut);
    if (params.dateFin) httpParams = httpParams.set('dateFin', params.dateFin);
    if (params.utilisateur) httpParams = httpParams.set('utilisateur', params.utilisateur);
    if (params.typeOperation) httpParams = httpParams.set('typeOperation', params.typeOperation);
    return this.http.get<HistoriqueResponse>(this.BASE_URL, { params: httpParams });
  }

  getUtilisateurs(): Observable<string[]> {
    return this.http.get<string[]>(`${this.BASE_URL}/utilisateurs`);
  }

  getTypesOperation(): Observable<string[]> {
    return this.http.get<string[]>(`${this.BASE_URL}/types-operation`);
  }
}