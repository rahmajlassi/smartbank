// src/app/Directeur d'Agence/service/prevision.service.ts
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface ProjectionMensuelle {
  mois: string;
  revenu_estime: number;
}

export interface CategoriePrevision {
  categorie: string;
  nb_tarifs_actifs: number;
  revenu_mensuel_actuel: number;
  taux_croissance_mensuel: number;
  projection: ProjectionMensuelle[];
}

export interface PrevisionAgence {
  agence_id: string;
  revenu_mensuel_actuel_total: number;
  nb_mois_projection: number;
  revenu_total_periode_projetee: number;
  revenu_moyen_mensuel_projete: number;
  categories: CategoriePrevision[];
}

export interface ImpactTarif {
  tarif_id: string;
  nouvelle_valeur: number;
  revenu_total_avant: number;
  revenu_total_apres: number;
  ecart_revenu: number;
  ecart_pourcentage: number;
}

@Injectable({ providedIn: 'root' })
export class PrevisionService {
  private apiUrl = 'http://localhost:8000/api/previsions';

  constructor(private http: HttpClient) {}

  getPrevisionAgence(agenceId: string, nbMois: number): Observable<PrevisionAgence> {
    return this.http.get<PrevisionAgence>(`${this.apiUrl}/agence/${agenceId}`, {
      params: { nb_mois: nbMois }
    });
  }

  simulerImpactTarif(tarifId: string, nouvelleValeur: number, nbMois: number): Observable<ImpactTarif> {
    return this.http.post<ImpactTarif>(`${this.apiUrl}/simuler-impact`, {
      tarif_id: tarifId,
      nouvelle_valeur: nouvelleValeur,
      nb_mois: nbMois
    });
  }
}