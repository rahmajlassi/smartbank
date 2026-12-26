// simulateur.component.ts
import { Component, ChangeDetectorRef, ChangeDetectionStrategy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SimulateurService, SimulationResponse, TypeOperation } from "../../Directeur d'Agence/service/simulateur.service";

@Component({
  selector: 'app-simulateur',
  standalone: true,
  imports: [CommonModule, FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './simulateur.component.html',
  styleUrls: ['./simulateur.component.scss']
})
export class SimulateurComponent implements OnInit {
  typesOperations: TypeOperation[] = [];
  typeOperationSelectionne = '';
  operationSelectionneeEstVariable = false;
  montant: number | null = null;
  devise = 'TND';
  resultat: SimulationResponse | null = null;
  erreur = '';
  chargement = false;

  constructor(
    private simulateurService: SimulateurService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.simulateurService.getTypesOperations().subscribe(types => {
      this.typesOperations = types;
      this.cdr.markForCheck();
    });
  }

  onOperationChange(): void {
    const op = this.typesOperations.find(t => t.designation === this.typeOperationSelectionne);
    this.operationSelectionneeEstVariable = op?.variable ?? false;
    this.montant = null;
    this.resultat = null;
    this.erreur = '';

    if (!this.typeOperationSelectionne) {
      this.cdr.markForCheck();
      return;
    }

    if (!this.operationSelectionneeEstVariable) {
      // Tarif fixe → calcul immédiat, pas besoin de montant
      this.calculer(0);
    } else {
      this.cdr.markForCheck();
    }
  }

  calculerAuto(): void {
    if (this.montant !== null && this.montant >= 0) {
      this.calculer(this.montant);
    }
  }

  calculer(montant: number): void {
    this.chargement = true;
    this.erreur = '';
    this.cdr.markForCheck();

    this.simulateurService.calculer({
      type_operation: this.typeOperationSelectionne,
      montant: montant,
      devise: this.devise
    }).subscribe({
      next: (res) => {
        this.resultat = res;
        this.chargement = false;
        this.cdr.markForCheck();
      },
      error: (err) => {
        this.erreur = err.error?.detail || 'Erreur lors du calcul.';
        this.resultat = null;
        this.chargement = false;
        this.cdr.markForCheck();
      }
    });
  }
}