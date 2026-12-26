import { Component, OnInit, ChangeDetectionStrategy, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RapportConformiteService, PreviewRapport } from './rapport-conformite.service';

@Component({
  selector: 'app-rapport-conformite',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './rapport-conformite.component.html',
  styleUrls: ['./rapport-conformite.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class RapportConformiteComponent implements OnInit {

  // Formulaire
  dateDebut = '';
  dateFin   = '';

  // États
  preview:        PreviewRapport | null = null;
  loading         = false;
  loadingPDF      = false;
  erreur: string | null = null;
  succes: string | null = null;

  constructor(
    private rapportService: RapportConformiteService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    // Période par défaut : mois en cours
    const now   = new Date();
    const debut = new Date(now.getFullYear(), now.getMonth(), 1);
    this.dateDebut = debut.toISOString().split('T')[0];
    this.dateFin   = now.toISOString().split('T')[0];
  }

  chargerPreview(): void {
    if (!this.dateDebut || !this.dateFin) {
      this.erreur = 'Veuillez sélectionner une période valide.';
      this.cdr.detectChanges();
      return;
    }
    if (this.dateDebut > this.dateFin) {
      this.erreur = 'La date de début doit être antérieure à la date de fin.';
      this.cdr.detectChanges();
      return;
    }

    this.loading = true;
    this.erreur  = null;
    this.preview = null;

    this.rapportService.getPreview(this.dateDebut, this.dateFin).subscribe({
      next: (data: PreviewRapport) => {
        this.preview = data;
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (err: unknown) => {
        console.error(err);
        this.erreur  = "Impossible de charger l'aperçu. Vérifiez la connexion.";
        this.loading = false;
        this.cdr.detectChanges();
      }
    });
  }

  genererPDF(): void {
    if (!this.preview) return;
    this.loadingPDF = true;
    this.succes     = null;
    this.cdr.detectChanges();

    try {
      this.rapportService.telechargerPDF(this.dateDebut, this.dateFin);
      setTimeout(() => {
        this.loadingPDF = false;
        this.succes     = 'Rapport PDF téléchargé avec succès.';
        this.cdr.detectChanges();
        setTimeout(() => { this.succes = null; this.cdr.detectChanges(); }, 4000);
      }, 1200);
    } catch {
      this.loadingPDF = false;
      this.erreur     = 'Erreur lors du téléchargement du PDF.';
      this.cdr.detectChanges();
    }
  }

  scoreClass(score: number): string {
    if (score >= 80) return 'score--ok';
    if (score >= 50) return 'score--moyen';
    return 'score--alerte';
  }

  barWidth(val: number, total: number): string {
    if (!total) return '0%';
    return Math.round((val / total) * 100) + '%';
  }
}