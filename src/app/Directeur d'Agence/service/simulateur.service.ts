// src/app/Directeur d'Agence/service/simulateur.service.ts
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface SimulationRequest {
  type_operation: string;
  montant: number;
  devise: string;
}

export interface SimulationResponse {
  type_operation: string;
  montant: number;
  devise: string;
  cout_calcule: number;
  detail_calcul: string;
  tarif_applique: string;
  categorie: string;
}

export interface TypeOperation {
  designation: string;
  categorie: string;
  variable: boolean;
}

@Injectable({ providedIn: 'root' })
export class SimulateurService {
  private apiUrl = 'http://localhost:8000/api/simulateur';

  constructor(private http: HttpClient) {}

  getTypesOperations(): Observable<TypeOperation[]> {
    return this.http.get<TypeOperation[]>(`${this.apiUrl}/types-operations`);
  }

  calculer(request: SimulationRequest): Observable<SimulationResponse> {
    return this.http.post<SimulationResponse>(`${this.apiUrl}/calculer`, request);
  }
}