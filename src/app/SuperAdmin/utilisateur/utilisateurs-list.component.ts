import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { UtilisateurService } from './utilisateur.service';
import { Utilisateur, Role } from '../../models/utilisateur.model';

@Component({
  selector: 'app-utilisateurs-list',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './utilisateurs-list.component.html',
  styleUrls: ['./utilisateurs-list.component.scss']
})
export class UtilisateursListComponent implements OnInit {
  private utilisateurService = inject(UtilisateurService);

  utilisateurs: Utilisateur[] = [];
  utilisateursFiltres: Utilisateur[] = [];
  roles = Object.values(Role);

  filtreRole = '';
  filtreStatut = '';
  filtreRecherche = '';

  loading = false;
  erreur: string | null = null;

  ngOnInit(): void {
    this.chargerUtilisateurs();
  }

  chargerUtilisateurs(): void {
    this.loading = true;
    this.erreur = null;
    this.utilisateurService.getAll().subscribe({
      next: (data) => {
        this.utilisateurs = data;
        this.appliquerFiltres();
        this.loading = false;
      },
      error: (err) => {
        this.erreur = "Erreur lors du chargement des utilisateurs.";
        this.loading = false;
        console.error(err);
      }
    });
  }

  appliquerFiltres(): void {
    this.utilisateursFiltres = this.utilisateurs.filter(u => {
      const matchRole = !this.filtreRole || u.role === this.filtreRole;
      const matchStatut =
        !this.filtreStatut ||
        (this.filtreStatut === 'actif' && u.actif) ||
        (this.filtreStatut === 'inactif' && !u.actif);
      const recherche = this.filtreRecherche.toLowerCase();
      const matchRecherche =
        !recherche ||
        u.nom.toLowerCase().includes(recherche) ||
        u.prenom.toLowerCase().includes(recherche) ||
        u.email.toLowerCase().includes(recherche);
      return matchRole && matchStatut && matchRecherche;
    });
  }

  toggleActif(u: Utilisateur): void {
    this.utilisateurService.toggleActif(u.id).subscribe({
      next: (updated) => {
        const index = this.utilisateurs.findIndex(x => x.id === updated.id);
        if (index !== -1) this.utilisateurs[index] = updated;
        this.appliquerFiltres();
      },
      error: (err) => console.error(err)
    });
  }

  supprimer(u: Utilisateur): void {
    if (!confirm(`Supprimer l'utilisateur ${u.prenom} ${u.nom} ?`)) return;
    this.utilisateurService.delete(u.id).subscribe({
      next: () => {
        this.utilisateurs = this.utilisateurs.filter(x => x.id !== u.id);
        this.appliquerFiltres();
      },
      error: (err) => console.error(err)
    });
  }

  libelleRole(role: Role): string {
    const libelles: Record<string, string> = {
      SUPER_ADMIN: 'Super Admin',
      RESPONSABLE_TARIFAIRE: 'Responsable Tarifaire',
      DIRECTEUR_AGENCE: "Directeur d'Agence",
      CONSEILLER_BANCAIRE: 'Conseiller Bancaire',
      AUDITEUR: 'Auditeur'
    };
    return libelles[role] || role;
  }
}