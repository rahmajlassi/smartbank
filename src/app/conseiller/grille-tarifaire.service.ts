import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import {
  GrilleTarifaireResponse,
  CategoriesResponse
} from '../models/grille-tarifaire.model';

@Injectable({
  providedIn: 'root'
})
export class GrilleTarifaireService {
  // Adapte le port/host si ton backend n'est pas sur localhost:8000
  private readonly baseUrl = 'http://localhost:8000/api/tarifs';

  constructor(private http: HttpClient) {}

  obtenirGrilleTarifaire(
    categorie?: string,
    recherche?: string
  ): Observable<GrilleTarifaireResponse> {
    const params: Record<string, string> = {};
    if (categorie) {
      params['categorie'] = categorie;
    }
    if (recherche) {
      params['recherche'] = recherche;
    }
    return this.http.get<GrilleTarifaireResponse>(`${this.baseUrl}/publies`, { params });
  }

  obtenirCategories(): Observable<CategoriesResponse> {
    return this.http.get<CategoriesResponse>(`${this.baseUrl}/categories`);
  }
}