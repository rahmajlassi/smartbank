import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface PreviewRapport {
  periode: { debut: string; fin: string };
  total_evenements: number;
  modifications: number;
  validations: number;
  publications: number;
  rejets: number;
  en_attente: number;
  alertes_ia: number;
  score_moyen: number;
  top_responsables: { nom: string; count: number }[];
  par_categorie: { categorie: string; count: number }[];
}

@Injectable({ providedIn: 'root' })
export class RapportConformiteService {

  private readonly BASE = 'http://localhost:8000/api/auditeur/rapport';

  constructor(private http: HttpClient) {}

  getPreview(dateDebut: string, dateFin: string): Observable<PreviewRapport> {
    const params = new HttpParams()
      .set('date_debut', dateDebut)
      .set('date_fin', dateFin);
    return this.http.get<PreviewRapport>(`${this.BASE}/preview`, { params });
  }

  telechargerPDF(dateDebut: string, dateFin: string): void {
    const url = `${this.BASE}/generer?date_debut=${dateDebut}&date_fin=${dateFin}`;
    const a = document.createElement('a');
    a.href = url;
    a.download = `rapport_conformite_BNA_${dateDebut}_${dateFin}.pdf`;
    a.click();
  }
}