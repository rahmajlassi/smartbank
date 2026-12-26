import {
Component,
OnInit,
OnDestroy,
ChangeDetectorRef,
ChangeDetectionStrategy
} from '@angular/core';

import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';

import {
Subscription,
interval,
forkJoin,
of
} from 'rxjs';

import { catchError } from 'rxjs/operators';

import { DataService } from '../services/data.service';

/* =========================================================
INTERFACES
========================================================= */

interface Statistiques {
total: number;
effets: number;
cheques: number;
virements: number;
aval: number;
}

interface Modification {
id: string | number;

natureOperation: string;

tarif: string;

modifiePar: string;

dateModification: string | Date;

version: string | number;

statut: string;
}

/* =========================================================
COMPONENT
========================================================= */

@Component({
selector: 'app-dashboard',

standalone: true,

imports: [
CommonModule,
RouterModule
],

templateUrl: './dashboard.component.html',

styleUrls: [
'./dashboard.component.scss'
],

changeDetection:
ChangeDetectionStrategy.OnPush
})

export class DashboardComponent
implements OnInit, OnDestroy {

/* =========================================================
VARIABLES PRINCIPALES
========================================================= */

loading = true;

statistiques: Statistiques = {
total: 0,
effets: 0,
cheques: 0,
virements: 0,
aval: 0
};

dernieresModifications:
Modification[] = [];

private refreshSubscription?:
Subscription;

/* =========================================================
VARIABLES DASHBOARD
========================================================= */

heureActualisation = '--:--';

nombreValides = 0;

nombreEnAttente = 0;

nombreRejetes = 0;

tauxValidation = 0;

scoreIntelligence = 92;

niveauAlerte:
'success' |
'warning' |
'danger' = 'success';

titreAlerte =
'Surveillance intelligente active';

messageAlerte =
'Aucune anomalie critique détectée dans les données actuellement affichées.';

categorieDominante =
'Effets';

categorieDominanteValeur = 0;

categorieIcone =
'ti-receipt';

/* =========================================================
CONSTRUCTOR
========================================================= */

constructor(
private dataService: DataService,


private router: Router,

private cdr: ChangeDetectorRef


) {}

/* =========================================================
INIT
========================================================= */

ngOnInit(): void {


this.chargerDashboard();

/*
 * Actualisation automatique
 * toutes les 30 secondes.
 */

this.refreshSubscription =
  interval(30000)
    .subscribe(() => {

      this.chargerDashboard(true);

    });


}

/* =========================================================
DESTROY
========================================================= */

ngOnDestroy(): void {


if (this.refreshSubscription) {

  this.refreshSubscription.unsubscribe();

}


}

/* =========================================================
CHARGEMENT DASHBOARD
========================================================= */

chargerDashboard(
silent = false
): void {


if (!silent) {

  this.loading = true;

}


forkJoin({

  statistiques:
    this.dataService
      .getStatistiques()
      .pipe(

        catchError(error => {

          console.error(
            'Erreur statistiques :',
            error
          );

          return of(null);

        })

      ),


  modifications:
    this.dataService
      .getDernieresModifications()
      .pipe(

        catchError(error => {

          console.error(
            'Erreur modifications :',
            error
          );

          return of([]);

        })

      )

})


.subscribe({

  next: (result: any) => {


    /* =================================================
       STATISTIQUES
    ================================================= */

    if (result.statistiques) {

      this.statistiques = {

        total:
          Number(
            result.statistiques.total ??
            result.statistiques.totalTarifs ??
            0
          ),

        effets:
          Number(
            result.statistiques.effets ??
            0
          ),

        cheques:
          Number(
            result.statistiques.cheques ??
            result.statistiques.chèques ??
            0
          ),

        virements:
          Number(
            result.statistiques.virements ??
            0
          ),

        aval:
          Number(
            result.statistiques.aval ??
            0
          )

      };

    }


    /* =================================================
       MODIFICATIONS
    ================================================= */

    if (
      Array.isArray(
        result.modifications
      )
    ) {

      this.dernieresModifications =
        result.modifications.map(
          (item: any) => ({

            id:
              item.id,

            natureOperation:
              item.natureOperation ??
              item.operation ??
              item.nature ??
              'Opération',

            tarif:
              item.tarif ??
              item.libelleTarif ??
              '—',

            modifiePar:
              item.modifiePar ??
              item.utilisateur ??
              item.user ??
              'Utilisateur',

            dateModification:
              item.dateModification ??
              item.date ??
              new Date(),

            version:
              item.version ??
              1,

            statut:
              item.statut ??
              item.status ??
              'En attente'

          })

        );

    }


    /* =================================================
       CALCUL DES INDICATEURS
    ================================================= */

    this.calculerIndicateurs();


    /* =================================================
       HEURE ACTUALISATION
    ================================================= */

    this.heureActualisation =
      new Date().toLocaleTimeString(
        'fr-FR',
        {
          hour: '2-digit',
          minute: '2-digit'
        }
      );


    this.loading = false;


    this.cdr.markForCheck();

  },


  error: error => {

    console.error(
      'Erreur générale dashboard :',
      error
    );

    this.loading = false;

    this.cdr.markForCheck();

  }

});


}

/* =========================================================
CALCUL DES INDICATEURS
========================================================= */

private calculerIndicateurs(): void {


/* =================================================
   COMPTER LES STATUTS
================================================= */

this.nombreValides =
  this.compterStatuts([
    'valide',
    'validee',
    'publie',
    'publiee',
    'approuve',
    'approuvee'
  ]);


this.nombreEnAttente =
  this.compterStatuts([
    'en attente',
    'attente',
    'pending'
  ]);


this.nombreRejetes =
  this.compterStatuts([
    'rejete',
    'rejetee',
    'refuse',
    'refusee'
  ]);


/* =================================================
   TAUX VALIDATION
================================================= */

const totalSuivi =
  this.nombreValides +
  this.nombreEnAttente +
  this.nombreRejetes;


if (totalSuivi > 0) {

  this.tauxValidation =
    Math.round(
      (
        this.nombreValides /
        totalSuivi
      ) * 100
    );

} else {

  this.tauxValidation = 0;

}


/* =================================================
   CATEGORIE DOMINANTE
================================================= */

const categories = [

  {
    nom: 'Effets',
    valeur: this.statistiques.effets,
    icone: 'ti-receipt'
  },

  {
    nom: 'Chèques',
    valeur: this.statistiques.cheques,
    icone: 'ti-credit-card'
  },

  {
    nom: 'Virements',
    valeur: this.statistiques.virements,
    icone: 'ti-transfer'
  },

  {
    nom: 'Aval',
    valeur: this.statistiques.aval,
    icone: 'ti-shield'
  }

];


const dominante =
  categories.reduce(
    (max, item) =>
      item.valeur > max.valeur
        ? item
        : max,
    categories[0]
  );


this.categorieDominante =
  dominante.nom;

this.categorieDominanteValeur =
  dominante.valeur;

this.categorieIcone =
  dominante.icone;


/* =================================================
   GENERATION ALERTE
================================================= */

this.calculerAlerte();


/* =================================================
   SCORE INTELLIGENCE
================================================= */

let score = 100;


/*
 * Les éléments en attente diminuent
 * légèrement le score de surveillance.
 */

if (this.nombreEnAttente > 0) {

  score -= Math.min(
    18,
    this.nombreEnAttente * 2
  );

}


/*
 * Les rejets ont un impact plus important.
 */

if (this.nombreRejetes > 0) {

  score -= Math.min(
    25,
    this.nombreRejetes * 4
  );

}


this.scoreIntelligence =
  Math.max(
    0,
    Math.min(
      100,
      score
    )
  );


}

/* =========================================================
COMPTER STATUTS
========================================================= */

private compterStatuts(
statuts: string[]
): number {


return this.dernieresModifications
  .filter(item => {

    const statut =
      this.normaliserStatut(
        item.statut
      );

    return statuts.includes(
      statut
    );

  })
  .length;


}

/* =========================================================
NORMALISER STATUT
========================================================= */

private normaliserStatut(
statut: string | null | undefined
): string {


if (!statut) {

  return '';

}

return statut
  .toLowerCase()
  .normalize('NFD')
  .replace(
    /[\u0300-\u036f]/g,
    ''
  )
  .trim();


}

/* =========================================================
GENERATION ALERTE
========================================================= */

private calculerAlerte(): void {


if (this.nombreRejetes >= 3) {

  this.niveauAlerte =
    'danger';

  this.titreAlerte =
    'Attention : plusieurs tarifs rejetés';

  this.messageAlerte =
    `${this.nombreRejetes} tarif(s) rejeté(s) nécessitent une vérification du responsable tarifaire.`;

  return;

}


if (this.nombreEnAttente > 0) {

  this.niveauAlerte =
    'warning';

  this.titreAlerte =
    'Des tarifs nécessitent une validation';

  this.messageAlerte =
    `${this.nombreEnAttente} tarif(s) sont actuellement en attente de validation ou de publication.`;

  return;

}


this.niveauAlerte =
  'success';

this.titreAlerte =
  'Surveillance intelligente active';

this.messageAlerte =
  'Aucune situation critique détectée dans les données actuellement affichées.';


}

/* =========================================================
POURCENTAGE
========================================================= */

getPercentage(
value: number
): number {


if (
  !this.statistiques.total ||
  this.statistiques.total <= 0
) {

  return 0;

}

return Math.round(
  (
    Number(value) /
    Number(this.statistiques.total)
  ) * 100
);


}

/* =========================================================
PROGRESS BAR
========================================================= */

getProgressWidth(
value: number,
total: number
): string {


if (
  !total ||
  total <= 0
) {

  return '0%';

}


const percentage =
  (
    Number(value) /
    Number(total)
  ) * 100;


const safePercentage =
  Math.max(
    0,
    Math.min(
      100,
      percentage
    )
  );


return `${safePercentage.toFixed(1)}%`;


}

/* =========================================================
FORMAT DATE
========================================================= */

formatDate(
date:
string |
Date |
null |
undefined
): string {


if (!date) {

  return '—';

}


const parsedDate =
  new Date(date);


if (
  isNaN(
    parsedDate.getTime()
  )
) {

  return '—';

}


return parsedDate.toLocaleDateString(
  'fr-FR',
  {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  }
);


}

/* =========================================================
FORMAT DATE + HEURE
========================================================= */

formatDateTime(
date:
string |
Date |
null |
undefined
): string {


if (!date) {

  return '—';

}


const parsedDate =
  new Date(date);


if (
  isNaN(
    parsedDate.getTime()
  )
) {

  return '—';

}


return parsedDate.toLocaleString(
  'fr-FR',
  {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }
);


}

/* =========================================================
STATUT CLASS
========================================================= */

getStatutClass(
statut:
string |
null |
undefined
): string {


const value =
  this.normaliserStatut(
    statut
  );


switch (value) {

  case 'valide':
  case 'validee':
  case 'publie':
  case 'publiee':
  case 'approuve':
  case 'approuvee':

    return 'status-success';


  case 'en attente':
  case 'attente':
  case 'pending':

    return 'status-warning';


  case 'rejete':
  case 'rejetee':
  case 'refuse':
  case 'refusee':

    return 'status-danger';


  case 'brouillon':
  case 'draft':

    return 'status-draft';


  case 'modifie':
  case 'modifiee':

    return 'status-info';


  default:

    return 'status-default';

}

}

/* =========================================================
ACTIVITY DOT
========================================================= */

getActivityDotClass(
statut: string
): string {


const classe =
  this.getStatutClass(
    statut
  );


switch (classe) {

  case 'status-success':
    return 'dot-success';

  case 'status-warning':
    return 'dot-warning';

  case 'status-danger':
    return 'dot-danger';

  case 'status-info':
    return 'dot-info';

  default:
    return '';

}


}

/* =========================================================
VOIR TARIF
========================================================= */

voirTarif(
id: string | number
): void {


if (!id) {

  return;

}


this.router.navigate([
  '/tarifs',
  id
]);


}

/* =========================================================
MODIFIER TARIF
========================================================= */

modifierTarif(
id: string | number
): void {


if (!id) {

  return;

}


this.router.navigate([
  '/tarifs',
  'modifier',
  id
]);


}

/* =========================================================
ACTUALISER
========================================================= */

actualiser(): void {


this.chargerDashboard();


}

/* =========================================================
TRACK BY
========================================================= */

trackByModification(
index: number,
item: Modification
): string | number {


return item.id ?? index;


}

}
