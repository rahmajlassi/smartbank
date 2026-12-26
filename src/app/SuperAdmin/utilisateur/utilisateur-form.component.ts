import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { UtilisateurService } from './utilisateur.service';
import {
  Role,
  CreateUtilisateurRequest,
  UpdateUtilisateurRequest
} from '../../models/utilisateur.model';

@Component({
  selector: 'app-utilisateur-form',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './utilisateur-form.component.html',
  styleUrls: ['./utilisateur-form.component.scss']
})
export class UtilisateurFormComponent implements OnInit {

  // =========================================================
  // SERVICES
  // =========================================================

  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private utilisateurService = inject(UtilisateurService);

  // =========================================================
  // MODAL
  // =========================================================

  /**
   * Contrôle l'affichage du modal.
   * Comme le formulaire est utilisé comme page, on le laisse
   * visible par défaut.
   */
  visible = true;

  // =========================================================
  // FORMULAIRE
  // =========================================================

  roles = Object.values(Role);

  modeEdition = false;
  utilisateurId: string | null = null;

  nom = '';
  prenom = '';
  email = '';
  motDePasse = '';

  role: Role | '' = '';

  agence = '';

  // =========================================================
  // ETAT
  // =========================================================

  erreur: string | null = null;
  enregistrement = false;

  // =========================================================
  // INITIALISATION
  // =========================================================

  ngOnInit(): void {

    this.utilisateurId = this.route.snapshot.paramMap.get('id');

    // ---------------------------------------------------------
    // MODE MODIFICATION
    // ---------------------------------------------------------

    if (this.utilisateurId) {

      this.modeEdition = true;

      this.utilisateurService.getById(this.utilisateurId).subscribe({

        next: (u) => {

          this.nom = u.nom || '';
          this.prenom = u.prenom || '';
          this.email = u.email || '';
          this.role = u.role;
          this.agence = u.agence || '';

          this.erreur = null;
        },

        error: (err) => {

          console.error(
            'Erreur lors du chargement de l’utilisateur :',
            err
          );

          this.erreur =
            err?.error?.message ||
            "Impossible de charger l'utilisateur.";
        }

      });

    }

  }

  // =========================================================
  // AGENCE OBLIGATOIRE SELON LE ROLE
  // =========================================================

  get agenceRequise(): boolean {

    return (
      this.role === Role.DIRECTEUR_AGENCE ||
      this.role === Role.CONSEILLER_BANCAIRE
    );

  }

  // =========================================================
  // FERMETURE DU MODAL PAR CLIC EXTERIEUR
  // =========================================================

  fermerSiClicExterieur(event: MouseEvent): void {

    /**
     * On vérifie que le clic est directement sur l'overlay
     * et non sur le contenu du modal.
     */
    if (event.target === event.currentTarget) {

      this.annuler();

    }

  }

  // =========================================================
  // ENREGISTREMENT
  // =========================================================

  enregistrer(): void {

    this.erreur = null;

    // ---------------------------------------------------------
    // VALIDATION
    // ---------------------------------------------------------

    if (
      !this.nom.trim() ||
      !this.prenom.trim() ||
      !this.email.trim() ||
      !this.role
    ) {

      this.erreur =
        'Tous les champs obligatoires doivent être remplis.';

      return;
    }

    // ---------------------------------------------------------
    // MOT DE PASSE OBLIGATOIRE EN CREATION
    // ---------------------------------------------------------

    if (!this.modeEdition && !this.motDePasse.trim()) {

      this.erreur =
        'Le mot de passe est obligatoire pour un nouvel utilisateur.';

      return;
    }

    // ---------------------------------------------------------
    // AGENCE OBLIGATOIRE SELON LE ROLE
    // ---------------------------------------------------------

    if (
      this.agenceRequise &&
      !this.agence.trim()
    ) {

      this.erreur =
        "L'agence est obligatoire pour ce rôle.";

      return;
    }

    // ---------------------------------------------------------
    // DEBUT ENREGISTREMENT
    // ---------------------------------------------------------

    this.enregistrement = true;

    // =========================================================
    // MODIFICATION
    // =========================================================

    if (
      this.modeEdition &&
      this.utilisateurId
    ) {

      const request: UpdateUtilisateurRequest = {

        nom: this.nom.trim(),

        prenom: this.prenom.trim(),

        email: this.email.trim(),

        role: this.role as Role,

        agence: this.agenceRequise
          ? this.agence.trim()
          : null

      };

      this.utilisateurService
        .update(this.utilisateurId, request)
        .subscribe({

          next: () => {

            this.enregistrement = false;

            this.router.navigate([
              '/admin/utilisateurs'
            ]);

          },

          error: (err) => {

            console.error(
              'Erreur lors de la modification :',
              err
            );

            this.erreur =
              err?.error?.message ||
              'Erreur lors de la modification de l’utilisateur.';

            this.enregistrement = false;

          }

        });

      return;
    }

    // =========================================================
    // CREATION
    // =========================================================

    const request: CreateUtilisateurRequest = {

      nom: this.nom.trim(),

      prenom: this.prenom.trim(),

      email: this.email.trim(),

      motDePasse: this.motDePasse,

      role: this.role as Role,

      agence: this.agenceRequise
        ? this.agence.trim()
        : null

    };

    this.utilisateurService
      .create(request)
      .subscribe({

        next: () => {

          this.enregistrement = false;

          this.router.navigate([
            '/admin/utilisateurs'
          ]);

        },

        error: (err) => {

          console.error(
            'Erreur lors de la création :',
            err
          );

          this.erreur =
            err?.error?.message ||
            'Erreur lors de la création de l’utilisateur.';

          this.enregistrement = false;

        }

      });

  }

  // =========================================================
  // ANNULER / FERMER
  // =========================================================

  annuler(): void {

    this.visible = false;

    this.router.navigate([
      '/admin/utilisateurs'
    ]);

  }

}