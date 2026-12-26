import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Tarif } from '../models/tarif.model';

@Injectable({ providedIn: 'root' })
export class TarifService {

  private api = 'http://localhost:8000/api/tarifs';
  private utilisateur = 'Responsable Tarifaire';
  private headers = new HttpHeaders({ 'X-Utilisateur': this.utilisateur });

  constructor(private http: HttpClient) {}

  getAll(statut?: string, categorie?: string): Observable<Tarif[]> {
    let url = this.api;
    const p: string[] = [];
    if (statut) p.push(`statut=${statut}`);
    if (categorie) p.push(`categorie=${categorie}`);
    if (p.length) url += '?' + p.join('&');
    return this.http.get<Tarif[]>(url);
  }

  getById(id: string): Observable<Tarif> {
    return this.http.get<Tarif>(`${this.api}/${id}`);
  }

  create(tarif: Tarif): Observable<Tarif> {
    return this.http.post<Tarif>(this.api, tarif, { headers: this.headers });
  }

  update(id: string, tarif: Tarif, motif: string): Observable<Tarif> {
    return this.http.put<Tarif>(
      `${this.api}/${id}?motif=${encodeURIComponent(motif)}`,
      tarif, { headers: this.headers }
    );
  }

  soumettre(id: string): Observable<Tarif> {
    return this.http.put<Tarif>(`${this.api}/${id}/soumettre`, {}, { headers: this.headers });
  }

  valider(id: string): Observable<Tarif> {
    return this.http.put<Tarif>(`${this.api}/${id}/valider`, {}, { headers: this.headers });
  }

  publier(id: string): Observable<Tarif> {
    return this.http.put<Tarif>(`${this.api}/${id}/publier`, {}, { headers: this.headers });
  }

  rejeter(id: string, motif: string): Observable<Tarif> {
    return this.http.put<Tarif>(
      `${this.api}/${id}/rejeter?motif=${encodeURIComponent(motif)}`,
      {}, { headers: this.headers }
    );
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.api}/${id}`);
  }

  search(q: string): Observable<Tarif[]> {
    return this.http.get<Tarif[]>(`${this.api}/recherche?q=${encodeURIComponent(q)}`);
  }

  getStats(): Observable<any> {
    return this.http.get(`${this.api}/statistiques`);
  }

  importBNA(lignes: any[]): Observable<Tarif[]> {
    return this.http.post<Tarif[]>(`${this.api}/import`, lignes, { headers: this.headers });
  }
}