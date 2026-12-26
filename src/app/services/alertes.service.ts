import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface Alerte {
  id: string;
  type: 'incoherence' | 'obsolescence' | 'anomalie';
  gravite: 'haute' | 'moyenne' | 'basse';
  tarif_id: string;
  titre: string;
  description: string;
  date_creation: string;
  statut: 'nouvelle' | 'en_cours' | 'traitee' | 'ignoree';
  action_prise?: string | null;
  commentaire_directeur?: string | null;
  date_traitement?: string | null;
}

export interface StatistiquesAlertes {
  total: number;
  nouvelles: number;
  par_type: Record<string, number>;
  par_gravite: Record<string, number>;
}

@Injectable({ providedIn: 'root' })
export class AlertesService {
  private apiUrl = 'http://localhost:8000/api/alertes';

  constructor(private http: HttpClient) {}

  getAlertes(statut?: string, type?: string): Observable<Alerte[]> {
    let params = new HttpParams();
    if (statut) params = params.set('statut', statut);
    if (type) params = params.set('type', type);
    return this.http.get<Alerte[]>(this.apiUrl, { params });
  }

  getStatistiques(): Observable<StatistiquesAlertes> {
    return this.http.get<StatistiquesAlertes>(`${this.apiUrl}/statistiques`);
  }

  traiterAlerte(id: string, action: string, commentaire?: string): Observable<Alerte> {
    return this.http.put<Alerte>(`${this.apiUrl}/${id}/traiter`, { action, commentaire });
  }
}