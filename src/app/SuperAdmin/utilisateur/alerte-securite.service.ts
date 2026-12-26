import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { AlerteSecurite, StatutAlerte, SeveriteAlerte } from '../../models/alerte-securite.model';

@Injectable({ providedIn: 'root' })
export class AlerteSecuriteService {
  private http = inject(HttpClient);
  private apiUrl = 'http://localhost:8081/api/admin/alertes-securite';

  getAll(statut?: StatutAlerte, severite?: SeveriteAlerte): Observable<AlerteSecurite[]> {
    const params: string[] = [];
    if (statut) params.push(`statut=${statut}`);
    if (severite) params.push(`severite=${severite}`);
    const url = params.length ? `${this.apiUrl}?${params.join('&')}` : this.apiUrl;
    return this.http.get<AlerteSecurite[]>(url);
  }

  traiter(id: string): Observable<AlerteSecurite> {
    return this.http.patch<AlerteSecurite>(`${this.apiUrl}/${id}/traiter`, {});
  }

  ignorer(id: string): Observable<AlerteSecurite> {
    return this.http.patch<AlerteSecurite>(`${this.apiUrl}/${id}/ignorer`, {});
  }

  bloquerCompte(id: string): Observable<AlerteSecurite> {
    return this.http.post<AlerteSecurite>(`${this.apiUrl}/${id}/bloquer-compte`, {});
  }
}