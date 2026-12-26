import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface SignalIA {
  type: string;
  niveau: 'CRITIQUE' | 'ELEVE' | 'MOYEN' | 'FAIBLE';
  detail: string;
  tarif_id?: string;
  designation?: string;
  categorie?: string;
  modifie_par?: string;
  responsable?: string;
  nb_modifications?: number;
  ratio_vs_moyenne?: number;
  score_ia?: number;
  statut?: string;
  valeur_ancienne?: string;
  valeur_nouvelle?: string;
  variation_pct?: number;
  sens?: string;
  ratio?: number;
  delai_minutes?: number;
  heure?: string;
  jour?: string;
  tarifs_concernes?: string[];
}

export interface StatsAnalyse {
  nb_anomalies: number;
  nb_comportements: number;
  nb_ecarts: number;
  nb_validations_rap: number;
  total_signaux: number;
  critiques: number;
  eleves: number;
}

export interface AnalyseIAResponse {
  periode: { debut: string; fin: string };
  total_analyses: number;
  score_risque_global: number;
  niveau_risque: 'CRITIQUE' | 'ELEVE' | 'MOYEN' | 'FAIBLE';
  anomalies: SignalIA[];
  comportements: SignalIA[];
  ecarts: SignalIA[];
  validations_rapides: SignalIA[];
  resume: string;
  stats: StatsAnalyse;
}

@Injectable({ providedIn: 'root' })
export class AnalyseIAService {

  private readonly BASE = 'http://localhost:8000/api/auditeur/analyse-ia';

  constructor(private http: HttpClient) {}

  analyserPeriode(dateDebut: string, dateFin: string): Observable<AnalyseIAResponse> {
    const params = new HttpParams()
      .set('date_debut', dateDebut)
      .set('date_fin', dateFin);
    return this.http.get<AnalyseIAResponse>(this.BASE, { params });
  }
}