import {
  Component,
  OnInit,
  ChangeDetectorRef,
  ChangeDetectionStrategy
} from '@angular/core';

import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import {
  AlertesService,
  Alerte,
  StatistiquesAlertes
} from '../../services/alertes.service';


@Component({
  selector: 'app-directeur-alertes',

  standalone: true,

  imports: [
    CommonModule,
    FormsModule
  ],

  templateUrl: './directeur-alertes.component.html',

  styleUrls: [
    './directeur-alertes.component.scss'
  ],

  changeDetection: ChangeDetectionStrategy.OnPush
})


export class DirecteurAlertesComponent implements OnInit {


  // =========================================================
  // DONNÉES
  // =========================================================

  alertes: Alerte[] = [];

  statistiques: StatistiquesAlertes | null = null;


  // =========================================================
  // FILTRES
  // =========================================================

  filtreStatut = '';

  filtreType = '';


  // =========================================================
  // ÉTAT
  // =========================================================

  chargement = true;

  erreur = '';


  // =========================================================
  // MODAL
  // =========================================================

  alerteSelectionnee: Alerte | null = null;

  actionChoisie = 'revision_declenchee';

  commentaireTraitement = '';

  envoiEnCours = false;


  // =========================================================
  // CONSTRUCTEUR
  // =========================================================

  constructor(
    private alertesService: AlertesService,
    private cdr: ChangeDetectorRef
  ) {}


  // =========================================================
  // INIT
  // =========================================================

  ngOnInit(): void {

    this.chargerAlertes();

    this.chargerStatistiques();

  }


  // =========================================================
  // CHARGER ALERTES
  // =========================================================

  chargerAlertes(): void {

    this.chargement = true;

    this.erreur = '';

    this.alertesService
      .getAlertes(
        this.filtreStatut || undefined,
        this.filtreType || undefined
      )
      .subscribe({

        next: (data: Alerte[]) => {

          this.alertes = data || [];

          this.chargement = false;

          this.cdr.markForCheck();

        },

        error: (error) => {

          console.error(
            'Erreur chargement alertes :',
            error
          );

          this.erreur =
            'Impossible de charger les alertes. Vérifiez la connexion au serveur.';

          this.chargement = false;

          this.cdr.markForCheck();

        }

      });

  }


  // =========================================================
  // STATISTIQUES
  // =========================================================

  chargerStatistiques(): void {

    this.alertesService
      .getStatistiques()
      .subscribe({

        next: (stats: StatistiquesAlertes) => {

          this.statistiques = stats;

          this.cdr.markForCheck();

        },

        error: (error) => {

          console.warn(
            'Impossible de charger les statistiques :',
            error
          );

        }

      });

  }


  // =========================================================
  // ACTUALISER
  // =========================================================

  actualiser(): void {

    this.chargerAlertes();

    this.chargerStatistiques();

  }


  // =========================================================
  // FILTRES
  // =========================================================

  appliquerFiltres(): void {

    this.chargerAlertes();

  }


  reinitialiserFiltres(): void {

    this.filtreStatut = '';

    this.filtreType = '';

    this.chargerAlertes();

  }


  // =========================================================
  // STATISTIQUES CALCULÉES
  // =========================================================

  get nombreEnCours(): number {

    return this.alertes.filter(
      a => a.statut === 'en_cours'
    ).length;

  }


  get nombreTraitees(): number {

    return this.alertes.filter(
      a => a.statut === 'traitee'
    ).length;

  }


  // =========================================================
  // OUVRIR MODAL
  // =========================================================

  ouvrirTraitement(alerte: Alerte): void {

    this.alerteSelectionnee = alerte;

    this.actionChoisie =
      'revision_declenchee';

    this.commentaireTraitement = '';

    this.envoiEnCours = false;

    this.cdr.markForCheck();

  }


  // =========================================================
  // FERMER MODAL
  // =========================================================

  fermerTraitement(): void {

    if (this.envoiEnCours) {
      return;
    }

    this.alerteSelectionnee = null;

    this.commentaireTraitement = '';

    this.cdr.markForCheck();

  }


  // =========================================================
  // CONFIRMER TRAITEMENT
  // =========================================================

  confirmerTraitement(): void {

    if (!this.alerteSelectionnee) {
      return;
    }


    if (this.envoiEnCours) {
      return;
    }


    this.envoiEnCours = true;

    this.erreur = '';


    this.alertesService
      .traiterAlerte(

        this.alerteSelectionnee.id,

        this.actionChoisie,

        this.commentaireTraitement.trim()

      )
      .subscribe({

        next: () => {

          this.envoiEnCours = false;

          this.alerteSelectionnee = null;

          this.commentaireTraitement = '';

          this.chargerAlertes();

          this.chargerStatistiques();

          this.cdr.markForCheck();

        },


        error: (error) => {

          console.error(
            'Erreur traitement alerte :',
            error
          );

          this.envoiEnCours = false;

          this.erreur =
            "Erreur lors du traitement de l'alerte.";

          this.cdr.markForCheck();

        }

      });

  }


  // =========================================================
  // TYPE
  // =========================================================

  libelleType(type: string): string {

    switch (type) {

      case 'incoherence':
        return 'Incohérence tarifaire';

      case 'obsolescence':
        return 'Tarif obsolète';

      case 'anomalie':
        return 'Anomalie détectée';

      default:
        return type || 'Alerte';

    }

  }


  // =========================================================
  // ICÔNE TYPE
  // =========================================================

  iconeType(type: string): string {

    switch (type) {

      case 'incoherence':
        return '↔';

      case 'obsolescence':
        return '◷';

      case 'anomalie':
        return '⚠';

      default:
        return '!';
    }

  }


  // =========================================================
  // GRAVITÉ
  // =========================================================

  libelleGravite(gravite: string): string {

    switch (gravite) {

      case 'haute':
        return 'Critique';

      case 'moyenne':
        return 'Moyenne';

      case 'basse':
        return 'Faible';

      default:
        return gravite || 'Non définie';

    }

  }


  // =========================================================
  // STATUT
  // =========================================================

  libelleStatut(statut: string): string {

    switch (statut) {

      case 'nouvelle':
        return 'Nouvelle';

      case 'en_cours':
        return 'En cours';

      case 'traitee':
        return 'Traitée';

      case 'ignoree':
        return 'Ignorée';

      default:
        return statut || 'Inconnu';

    }

  }


  // =========================================================
  // ICÔNE STATUT
  // =========================================================

  iconeStatut(statut: string): string {

    switch (statut) {

      case 'nouvelle':
        return '●';

      case 'en_cours':
        return '◔';

      case 'traitee':
        return '✓';

      case 'ignoree':
        return '−';

      default:
        return '•';

    }

  }


  // =========================================================
  // ACTION
  // =========================================================

  libelleAction(action: string | null | undefined): string {

    switch (action) {

      case 'revision_declenchee':
        return 'Révision déclenchée';

      case 'contact_responsable':
        return 'Responsable tarifaire contacté';

      case 'ignoree':
        return 'Alerte ignorée';

      default:
        return action || 'Aucune action';

    }

  }

}