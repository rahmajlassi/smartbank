import {
ChangeDetectionStrategy,
ChangeDetectorRef,
Component,
OnInit
} from '@angular/core';

import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import {
AuditeurHistoriqueService,
EvenementAuditDTO,
HistoriqueResponse
} from './auditeur-historique.service';

@Component({
selector: 'app-auditeur-historique',

standalone: true,

imports: [
CommonModule,
FormsModule
],

templateUrl: './auditeur-historique.component.html',

styleUrls: [
'./auditeur-historique.component.scss'
],

changeDetection: ChangeDetectionStrategy.OnPush
})
export class AuditeurHistoriqueComponent implements OnInit {

// =========================================================
// DONNÉES
// =========================================================

evenements: EvenementAuditDTO[] = [];

utilisateurs: string[] = [];

typesOperation: string[] = [];

// =========================================================
// FILTRES
// =========================================================

filtres = {
dateDebut: '',
dateFin: '',
utilisateur: '',
typeOperation: ''
};

// =========================================================
// PAGINATION
// =========================================================

page = 0;

size = 20;

total = 0;

// =========================================================
// UI
// =========================================================

loading = false;

erreur: string | null = null;

expandedRow: string | null = null;

constructor(
private historiqueService: AuditeurHistoriqueService,
private cdr: ChangeDetectorRef
) {}

// =========================================================
// INIT
// =========================================================

ngOnInit(): void {


this.chargerMetadonnees();

this.chargerHistorique();


}

// =========================================================
// PAGINATION
// =========================================================

get totalPages(): number {


return Math.ceil(
  this.total / this.size
);


}

get pages(): number[] {
const count = this.totalPages;

const current = this.page;

const delta = 2;

const range: number[] = [];

if (count <= 0) {
  return [];
}

for (
  let i = Math.max(0, current - delta);
  i <= Math.min(
    count - 1,
    current + delta
  );
  i++
) {

  range.push(i);
}

return range;


}

get debutIndex(): number {


if (this.total === 0) {
  return 0;
}

return this.page * this.size + 1;


}

get finIndex(): number {

return Math.min(
  (this.page + 1) * this.size,
  this.total
);


}

// =========================================================
// METADONNÉES
// =========================================================

chargerMetadonnees(): void {
this.historiqueService
  .getUtilisateurs()
  .subscribe({

    next: (data) => {

      this.utilisateurs = data;

      this.cdr.markForCheck();
    },

    error: () => {

      this.utilisateurs = [];

      this.cdr.markForCheck();
    }

  });


this.historiqueService
  .getTypesOperation()
  .subscribe({

    next: (data) => {

      this.typesOperation = data;

      this.cdr.markForCheck();
    },

    error: () => {

      this.typesOperation = [];

      this.cdr.markForCheck();
    }

  });


}

// =========================================================
// CHARGEMENT HISTORIQUE
// =========================================================

chargerHistorique(): void {


this.loading = true;

this.erreur = null;

this.expandedRow = null;

this.cdr.markForCheck();


const params: any = {

  page: this.page,

  size: this.size
};


// DATE DEBUT

if (this.filtres.dateDebut) {

  const dateDebut =
    new Date(
      this.filtres.dateDebut
    );

  if (!isNaN(dateDebut.getTime())) {

    params.dateDebut =
      dateDebut.toISOString();
  }
}


// DATE FIN

if (this.filtres.dateFin) {

  const dateFin =
    new Date(
      this.filtres.dateFin
    );

  if (!isNaN(dateFin.getTime())) {

    params.dateFin =
      dateFin.toISOString();
  }
}


// UTILISATEUR

if (this.filtres.utilisateur) {

  params.utilisateur =
    this.filtres.utilisateur;
}


// TYPE OPERATION

if (this.filtres.typeOperation) {

  params.typeOperation =
    this.filtres.typeOperation;
}


// API

this.historiqueService
  .getHistorique(params)
  .subscribe({

    next: (res: HistoriqueResponse) => {

      this.evenements =
        res.data ?? [];

      this.total =
        res.total ?? 0;

      this.loading = false;

      this.cdr.markForCheck();
    },


    error: () => {

      this.evenements = [];

      this.total = 0;

      this.erreur =
        "Impossible de charger l'historique. " +
        "Vérifiez la connexion au serveur.";

      this.loading = false;

      this.cdr.markForCheck();
    }

  });


}

// =========================================================
// FILTRES
// =========================================================

appliquerFiltres(): void {


this.page = 0;

this.expandedRow = null;

this.chargerHistorique();


}

reinitialiserFiltres(): void {


this.filtres = {

  dateDebut: '',

  dateFin: '',

  utilisateur: '',

  typeOperation: ''
};


this.page = 0;

this.expandedRow = null;

this.chargerHistorique();


}

// =========================================================
// PAGINATION
// =========================================================

allerPage(p: number): void {


if (
  p < 0 ||
  p >= this.totalPages
) {
  return;
}


if (p === this.page) {
  return;
}


this.page = p;

this.expandedRow = null;

this.chargerHistorique();


}

// =========================================================
// DETAIL
// =========================================================

toggleDetail(id: string): void {


this.expandedRow =
  this.expandedRow === id
    ? null
    : id;

this.cdr.markForCheck();


}

// =========================================================
// BADGE OPERATION
// =========================================================

badgeClasse(type: string): string {


const map: Record<string, string> = {

  CREATION:
    'badge--creation',

  MODIFICATION:
    'badge--modification',

  VALIDATION:
    'badge--validation',

  REJET:
    'badge--rejet',

  PUBLICATION:
    'badge--publication'
};


return (
  map[type] ??
  'badge--default'
);


}

// =========================================================
// STATUT
// =========================================================

statutClasse(
statut: string
): string {


if (!statut) {
  return 'statut--default';
}


const s =
  statut
    .toUpperCase()
    .trim();


if (
  s === 'VALIDE' ||
  s === 'APPROUVE' ||
  s === 'APPROUVÉ' ||
  s === 'PUBLIE' ||
  s === 'PUBLIÉ'
) {

  return 'statut--ok';
}


if (
  s === 'REJETE' ||
  s === 'REJETÉ'
) {

  return 'statut--ko';
}


if (
  s === 'EN_ATTENTE' ||
  s === 'EN ATTENTE'
) {

  return 'statut--attente';
}


return 'statut--default';


}

// =========================================================
// DATE
// =========================================================

formatDate(
date: string | Date | null
): string {


if (!date) {
  return '—';
}


const d = new Date(date);


if (isNaN(d.getTime())) {
  return '—';
}


return d.toLocaleString(
  'fr-TN',
  {
    day: '2-digit',

    month: '2-digit',

    year: 'numeric',

    hour: '2-digit',

    minute: '2-digit'
  }
);


}

// =========================================================
// ANCIENNES VALEURS
// =========================================================

ancienneValeurEntries(
ev: EvenementAuditDTO
): {
key: string;
value: any;
}[] {


if (!ev.ancienneValeur) {
  return [];
}


return Object
  .entries(ev.ancienneValeur)

  .filter(
    ([, value]) =>
      value !== null &&
      value !== undefined &&
      value !== ''
  )

  .map(
    ([key, value]) => ({
      key,
      value
    })
  );


}

// =========================================================
// TRACK BY
// =========================================================

trackById(
_: number,
ev: EvenementAuditDTO
): string {


return (
  String(ev.tarifId) +
  String(ev.dateEvenement)
);


}

}
