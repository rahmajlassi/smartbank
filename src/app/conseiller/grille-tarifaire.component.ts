import {
Component,
ChangeDetectionStrategy,
ChangeDetectorRef,
OnInit
} from '@angular/core';

import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { GrilleTarifaireService } from '../conseiller/grille-tarifaire.service';

import {
TarifPublie,
CategorieTarif,
GrilleTarifaireResponse,
CategoriesResponse
} from '../models/grille-tarifaire.model';

@Component({
selector: 'app-grille-tarifaire',
standalone: true,
imports: [
CommonModule,
FormsModule
],
templateUrl: './grille-tarifaire.component.html',
styleUrls: ['./grille-tarifaire.component.scss'],
changeDetection: ChangeDetectionStrategy.OnPush
})
export class GrilleTarifaireComponent implements OnInit {

tarifs: TarifPublie[] = [];

categories: CategorieTarif[] = [];

categorieSelectionnee = '';

texteRecherche = '';

total = 0;

chargementEnCours = false;

messageErreur = '';

constructor(
private grilleTarifaireService: GrilleTarifaireService,
private cdr: ChangeDetectorRef
) {}

ngOnInit(): void {
this.chargerCategories();
this.chargerGrille();
}

chargerCategories(): void {


this.grilleTarifaireService
  .obtenirCategories()
  .subscribe({

    next: (reponse: CategoriesResponse) => {

      this.categories = reponse.categories;

      this.cdr.markForCheck();
    },

    error: (erreur: unknown) => {

      console.error(
        'Erreur lors du chargement des catégories',
        erreur
      );

    }

  });


}

chargerGrille(): void {


this.chargementEnCours = true;

this.messageErreur = '';

this.cdr.markForCheck();


this.grilleTarifaireService
  .obtenirGrilleTarifaire(
    this.categorieSelectionnee || undefined,
    this.texteRecherche.trim() || undefined
  )
  .subscribe({

    next: (reponse: GrilleTarifaireResponse) => {

      this.tarifs = reponse.tarifs;

      this.total = reponse.total;

      this.chargementEnCours = false;

      this.cdr.markForCheck();
    },


    error: (erreur: unknown) => {

      console.error(
        'Erreur lors du chargement de la grille tarifaire',
        erreur
      );

      this.messageErreur =
        'Impossible de charger la grille tarifaire. Veuillez réessayer.';

      this.chargementEnCours = false;

      this.cdr.markForCheck();
    }

  });


}

surChangementCategorie(categorie: string): void {


this.categorieSelectionnee = categorie;

this.chargerGrille();


}

surRecherche(): void {


this.texteRecherche = this.texteRecherche.trim();

this.chargerGrille();


}

reinitialiserFiltres(): void {


this.categorieSelectionnee = '';

this.texteRecherche = '';

this.chargerGrille();


}

libelleCategorie(valeur: string): string {


const categorie = this.categories.find(
  c => c.valeur === valeur
);

return categorie
  ? categorie.libelle
  : valeur;


}
}
