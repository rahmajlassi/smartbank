import {
ChangeDetectionStrategy,
ChangeDetectorRef,
Component,
OnInit,
inject
} from '@angular/core';

import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';

import {
PrevisionService,
PrevisionAgence,
ImpactTarif
} from '../service/prevision.service';

@Component({
selector: 'app-prevision-revenus',

standalone: true,

imports: [
CommonModule,
FormsModule
],

templateUrl: './prevision-revenus.component.html',

styleUrls: [
'./prevision-revenus.component.scss'
],

changeDetection:
ChangeDetectionStrategy.OnPush
})
export class PrevisionRevenusComponent
implements OnInit {

// =========================================================
// DEPENDENCIES
// =========================================================

private readonly previsionService =
inject(PrevisionService);

private readonly cdr =
inject(ChangeDetectorRef);

private readonly route =
inject(ActivatedRoute);

// =========================================================
// AGENCE
// =========================================================

agenceId = '';

// =========================================================
// PERIODE
// =========================================================

nbMois = 6;

// =========================================================
// PREVISION
// =========================================================

prevision:
PrevisionAgence | null = null;

chargement = false;

erreur:
string | null = null;

// =========================================================
// SIMULATION
// =========================================================

tarifIdSimulation = '';

nouvelleValeurSimulation:
number | null = null;

resultatSimulation:
ImpactTarif | null = null;

simulationEnCours = false;

erreurSimulation:
string | null = null;

// =========================================================
// INITIALISATION
// =========================================================

ngOnInit(): void {


this.agenceId =
  this.route.snapshot.paramMap.get(
    'agenceId'
  ) || 'agence_001';


this.chargerPrevisions();


}

// =========================================================
// CHARGER PREVISIONS
// =========================================================

chargerPrevisions(): void {


this.chargement = true;

this.erreur = null;

this.prevision = null;

this.previsionService
  .getPrevisionAgence(
    this.agenceId,
    this.nbMois
  )
  .subscribe({

    next: (
      data: PrevisionAgence
    ) => {

      this.prevision = data;

      this.chargement = false;

      this.cdr.markForCheck();
    },


    error: (err) => {

      console.error(
        'Erreur prévisions :',
        err
      );

      this.erreur =
        'Impossible de charger les prévisions de revenus. Veuillez réessayer.';

      this.chargement = false;

      this.cdr.markForCheck();
    }

  });


}

// =========================================================
// CHANGEMENT PERIODE
// =========================================================

onChangerPeriode(): void {


this.resultatSimulation = null;

this.erreurSimulation = null;

this.chargerPrevisions();


}

// =========================================================
// SIMULATION
// =========================================================

lancerSimulation(): void {


this.erreurSimulation = null;


// ---------------------------------------------
// ID
// ---------------------------------------------

if (
  !this.tarifIdSimulation ||
  !this.tarifIdSimulation.trim()
) {

  this.erreurSimulation =
    'Veuillez renseigner l’identifiant du tarif.';

  this.cdr.markForCheck();

  return;
}


// ---------------------------------------------
// VALEUR
// ---------------------------------------------

if (
  this.nouvelleValeurSimulation === null ||
  this.nouvelleValeurSimulation === undefined
) {

  this.erreurSimulation =
    'Veuillez renseigner la nouvelle valeur tarifaire.';

  this.cdr.markForCheck();

  return;
}


if (
  !Number.isFinite(
    this.nouvelleValeurSimulation
  ) ||
  this.nouvelleValeurSimulation < 0
) {

  this.erreurSimulation =
    'La valeur tarifaire doit être un nombre positif.';

  this.cdr.markForCheck();

  return;
}


// ---------------------------------------------
// START
// ---------------------------------------------

this.simulationEnCours = true;

this.resultatSimulation = null;


// ---------------------------------------------
// API
// ---------------------------------------------

this.previsionService
  .simulerImpactTarif(
    this.tarifIdSimulation.trim(),
    this.nouvelleValeurSimulation,
    this.nbMois
  )
  .subscribe({

    next: (
      data: ImpactTarif
    ) => {

      this.resultatSimulation = data;

      this.simulationEnCours = false;

      this.cdr.markForCheck();
    },


    error: (err) => {

      console.error(
        'Erreur simulation :',
        err
      );

      this.erreurSimulation =
        'Erreur lors de la simulation. Vérifiez l’ID du tarif et réessayez.';

      this.simulationEnCours = false;

      this.cdr.markForCheck();
    }

  });


}

// =========================================================
// BARRE DU GRAPHIQUE
// =========================================================

getPourcentageBarre(
revenu: number,
max: number
): number {


const revenuNumber =
  Number(revenu);

const maxNumber =
  Number(max);


if (
  !Number.isFinite(revenuNumber) ||
  !Number.isFinite(maxNumber) ||
  maxNumber <= 0
) {
  return 3;
}


const percentage =
  (revenuNumber / maxNumber) * 100;


return Math.min(
  100,
  Math.max(
    3,
    Math.round(percentage)
  )
);


}

// =========================================================
// MAX CATEGORIE
// =========================================================

getRevenuMaxCategorie(
cat: {
projection: {
revenu_estime: number
}[]
}
): number {


if (
  !cat ||
  !cat.projection ||
  cat.projection.length === 0
) {

  return 1;
}


const values =
  cat.projection

    .map(
      item =>
        Number(item.revenu_estime)
    )

    .filter(
      value =>
        Number.isFinite(value)
    );


if (!values.length) {
  return 1;
}


return Math.max(
  ...values,
  1
);


}

}
