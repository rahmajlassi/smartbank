import { Component, OnInit, ChangeDetectionStrategy, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AnalyseIAService, AnalyseIAResponse, SignalIA } from './analyse-ia.service';

@Component({
  selector: 'app-analyse-ia',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './analyse-ia.component.html',
  styleUrls: ['./analyse-ia.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AnalyseIAComponent implements OnInit {

  dateDebut = '';
  dateFin   = '';

  resultat: AnalyseIAResponse | null = null;
  loading  = false;
  erreur: string | null = null;

  // Onglet actif : 'anomalies' | 'comportements' | 'ecarts' | 'validations'
  ongletActif = 'anomalies';

  constructor(
    private analyseService: AnalyseIAService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    const now   = new Date();
    const debut = new Date(now.getFullYear(), now.getMonth(), 1);
    this.dateDebut = debut.toISOString().split('T')[0];
    this.dateFin   = now.toISOString().split('T')[0];
  }

  lancer(): void {
    if (!this.dateDebut || !this.dateFin) {
      this.erreur = 'Veuillez sélectionner une période.';
      this.cdr.detectChanges();
      return;
    }
    this.loading  = true;
    this.erreur   = null;
    this.resultat = null;

    this.analyseService.analyserPeriode(this.dateDebut, this.dateFin).subscribe({
      next: (data: AnalyseIAResponse) => {
        this.resultat = data;
        this.loading  = false;
        this.cdr.detectChanges();
      },
      error: (err: unknown) => {
        console.error(err);
        this.erreur  = "Erreur lors de l'analyse. Vérifiez la connexion au serveur.";
        this.loading = false;
        this.cdr.detectChanges();
      }
    });
  }

  setOnglet(o: string): void {
    this.ongletActif = o;
    this.cdr.detectChanges();
  }

  get signauxOnglet(): SignalIA[] {
    if (!this.resultat) return [];
    switch (this.ongletActif) {
      case 'anomalies':      return this.resultat.anomalies;
      case 'comportements':  return this.resultat.comportements;
      case 'ecarts':         return this.resultat.ecarts;
      case 'validations':    return this.resultat.validations_rapides;
      default:               return [];
    }
  }

  niveauClass(niveau: string): string {
    const map: Record<string, string> = {
      CRITIQUE: 'badge--critique',
      ELEVE:    'badge--eleve',
      MOYEN:    'badge--moyen',
      FAIBLE:   'badge--faible',
    };
    return map[niveau] ?? 'badge--faible';
  }

  risqueClass(niveau: string): string {
    const map: Record<string, string> = {
      CRITIQUE: 'risque--critique',
      ELEVE:    'risque--eleve',
      MOYEN:    'risque--moyen',
      FAIBLE:   'risque--faible',
    };
    return map[niveau] ?? 'risque--faible';
  }

  jaugeWidth(score: number): string {
    return Math.min(score, 100) + '%';
  }

  typeLabel(type: string): string {
    const map: Record<string, string> = {
      SCORE_IA_CRITIQUE:            'Score IA critique',
      PUBLICATION_SCORE_INSUFFISANT:'Publication non conforme',
      MODIFICATION_HORS_HEURES:     'Hors heures ouvrables',
      MODIFICATION_WEEK_END:        'Week-end',
      CONCENTRATION_MODIFICATIONS:  'Concentration suspecte',
      ECART_TARIFAIRE_EXTREME:      'Écart extrême',
      VALIDATION_TROP_RAPIDE:       'Validation trop rapide',
    };
    return map[type] ?? type;
  }
}