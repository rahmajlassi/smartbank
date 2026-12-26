import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Utilisateur, CreateUtilisateurRequest, UpdateUtilisateurRequest, Role } from '../../models/utilisateur.model';

@Injectable({ providedIn: 'root' })
export class UtilisateurService {
  private http = inject(HttpClient);
  private apiUrl = 'http://localhost:8081/api/admin/utilisateurs';

  getAll(role?: Role): Observable<Utilisateur[]> {
    const url = role ? `${this.apiUrl}?role=${role}` : this.apiUrl;
    return this.http.get<Utilisateur[]>(url);
  }

  getById(id: string): Observable<Utilisateur> {
    return this.http.get<Utilisateur>(`${this.apiUrl}/${id}`);
  }

  create(request: CreateUtilisateurRequest): Observable<Utilisateur> {
    return this.http.post<Utilisateur>(this.apiUrl, request);
  }

  update(id: string, request: UpdateUtilisateurRequest): Observable<Utilisateur> {
    return this.http.put<Utilisateur>(`${this.apiUrl}/${id}`, request);
  }

  changerMotDePasse(id: string, nouveauMotDePasse: string): Observable<void> {
    return this.http.patch<void>(`${this.apiUrl}/${id}/mot-de-passe`, { nouveauMotDePasse });
  }

  toggleActif(id: string): Observable<Utilisateur> {
    return this.http.patch<Utilisateur>(`${this.apiUrl}/${id}/toggle-actif`, {});
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}