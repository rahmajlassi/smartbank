import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AlerteSecuriteService } from './alerte-securite.service';
import { AlerteSecurite, StatutAlerte, SeveriteAlerte } from '../../models/alerte-securite.model';

@Component({
  selector: 'app-alertes-securite-list',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './alertes-securite-list.component.html',
  styleUrls: ['./alertes-securite-list.component.scss']
})
export class AlertesSecuriteListComponent implements OnInit {
  private alerteService = inject(AlerteSecuriteService);

  alertes: AlerteSecurite[] = [];
  statuts = Object.values(StatutAlerte);
  severites = Object.values(SeveriteAlerte);

  filtreStatut: StatutAlerte | '' = '';
  filtreSeverite: SeveriteAlerte | '' = '';

  loading = false;
  erreur: string | null = null;

  ngOnInit(): void {
    this.charger();
  }

  charger(): void {
    this.loading = true;
    this.erreur = null;
    this.alerteService.getAll(
      this.filtreStatut || undefined,
      this.filtreSeverite || undefined
    ).subscribe({
      next: (data) => {
        this.alertes = data;
        this.loading = false;
      },
      error: (err) => {
        this.erreur = "Erreur lors du chargement des alertes.";
        this.loading = false;
        console.error(err);
      }
    });
  }

  traiter(a: AlerteSecurite): void {
    this.alerteService.traiter(a.id).subscribe({
      next: (updated) => this.remplacer(updated),
      error: (err) => console.error(err)
    });
  }

  ignorer(a: AlerteSecurite): void {
    this.alerteService.ignorer(a.id).subscribe({
      next: (updated) => this.remplacer(updated),
      error: (err) => console.error(err)
    });
  }

  bloquerCompte(a: AlerteSecurite): void {
    if (!confirm(`Bloquer le compte associé à ${a.email} ?`)) return;
    this.alerteService.bloquerCompte(a.id).subscribe({
      next: (updated) => this.remplacer(updated),
      error: (err) => {
        alert(err.error?.message || "Erreur lors du blocage du compte.");
        console.error(err);
      }
    });
  }

  private remplacer(updated: AlerteSecurite): void {
    const index = this.alertes.findIndex(x => x.id === updated.id);
    if (index !== -1) this.alertes[index] = updated;
  }

  libelleType(type: TypeAnomalieLike): string {
    const libelles: Record<string, string> = {
      HORAIRE_INHABITUEL: 'Horaire inhabituel',
      ECHECS_REPETES: 'Échecs répétés',
      IP_INHABITUELLE: 'IP inhabituelle',
      LOCALISATION_INHABITUELLE: 'Localisation inhabituelle'
    };
    return libelles[type] || type;
  }
}

type TypeAnomalieLike = string;