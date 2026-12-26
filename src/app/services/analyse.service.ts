// src/app/services/analyse.service.ts

import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface CritereAnalyse {
  nom:    string;
  points: number;
  max:    number;
  statut: 'OK' | 'ALERTE' | 'ERREUR';
  detail: string;
}

export interface ComparaisonVersion {
  version_precedente: number;
  ancien_tarif:       string;
  ancien_assiette:    string;
  ancien_nature:      string;
  ancien_categorie:   string;
  motif_modification: string;
  modifie_par:        string;
  date_modification:  string;
}

export interface ResultatAnalyse {
  score:            number;
  niveau:           'CRITIQUE' | 'FAIBLE' | 'MOYEN' | 'BON' | 'EXCELLENT';
  peut_soumettre:   boolean;
  criteres:         CritereAnalyse[];
  alertes:          string[];
  recommandations:  string[];
  comparaison:      ComparaisonVersion | null;
  analyse_at:       string;
  tarif_analyse:    any;
}

@Injectable({ providedIn: 'root' })
export class AnalyseService {
  private api = 'http://localhost:8000/api/tarifs';

  constructor(private http: HttpClient) {}

  analyserParId(tarifId: string): Observable<ResultatAnalyse> {
    return this.http.get<ResultatAnalyse>(`${this.api}/${tarifId}/analyser`);
  }

  analyserPreview(tarifData: any): Observable<ResultatAnalyse> {
    return this.http.post<ResultatAnalyse>(`${this.api}/analyser-preview`, tarifData);
  }
}