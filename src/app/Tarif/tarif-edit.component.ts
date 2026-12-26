import { Component, OnInit, ChangeDetectorRef, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule, ActivatedRoute, Router } from '@angular/router';
import { TarifService } from '../services/tarif.service';
import { AnalyseService, ResultatAnalyse } from '../services/analyse.service';
import { Tarif } from '../models/tarif.model';

@Component({
  selector: 'app-tarif-edit',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './tarif-edit.component.html',
  styleUrls: ['./tarif-edit.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class TarifEditComponent implements OnInit {

  tarif:      Tarif | null = null;
  form = { natureOperation: '', assiette: '', tarif: '', categorie: '' };
  motif       = '';
  loading     = false;
  loaded      = false;
  saving      = false;
  isNew       = false;
  id          = '';
  message     = '';
  messageType = '';
  showConfirm = false;

  // ── ANALYSE IA ──────────────────────────────────────────────────────────────
  analyseResultat: ResultatAnalyse | null = null;
  peutSoumettre   = false;

  // Cache pour éviter de recréer l'objet à chaque cycle de détection (OnPush)
  private _formDataCache: any = null;
  private _lastFormSnapshot = '';

  categories = ['EFFETS', 'CHEQUES', 'VIREMENTS', 'AVAL', 'DIVERS'];
  assiettes  = [
    'Effet', 'Chèque', 'Virement', 'Opération', 'Compte',
    'Echéance', 'Montant', 'Abonnement', 'Relevé', 'Document', 'Coffre'
  ];

  constructor(
    private tarifService:  TarifService,
    private analyseService: AnalyseService,
    private route:  ActivatedRoute,
    private router: Router,
    private cdr:    ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.id    = this.route.snapshot.paramMap.get('id') || '';
    this.isNew = !this.id || this.id === 'nouveau';
    this.tarif   = null;
    this.loaded  = false;
    this.message = '';
    this.loading = false;

    if (!this.isNew) {
      this.loadTarif();
    } else {
      this.loaded = true;
      this.cdr.markForCheck();
    }
  }

  loadTarif(): void {
    this.loading = true;
    this.loaded  = false;
    this.message = '';

    this.tarifService.getById(this.id).subscribe({
      next: (t: Tarif) => {
        this.tarif = t;
        this.loaded = true;
        this.form  = {
          natureOperation: t.natureOperation || '',
          assiette:        t.assiette        || '',
          tarif:           t.tarif           || '',
          categorie:       t.categorie       || ''
        };
        this.loading = false;
        this.cdr.markForCheck();
      },
      error: (err: any) => {
        this.loading = false;
        this.loaded  = false;
        this.tarif   = null;
        if (err.status === 404) {
          this.showMessage(`Tarif introuvable (id: ${this.id}). Retournez à la liste et réessayez.`, 'error');
        } else if (err.status === 0) {
          this.showMessage('Impossible de contacter le serveur. Vérifiez que le backend est bien démarré.', 'error');
        } else {
          this.showMessage(`Erreur serveur (${err.status}): ${err.message || 'Erreur inconnue'}`, 'error');
        }
        this.cdr.markForCheck();
      }
    });
  }

  // ── ANALYSE IA ──────────────────────────────────────────────────────────────

  onAnalyseSoumettre(resultat: ResultatAnalyse): void {
    this.analyseResultat = resultat;
    this.peutSoumettre   = resultat.peut_soumettre;
    if (this.tarif?.id && resultat.peut_soumettre) {
      this.soumettreWorkflow();
    }
    this.cdr.markForCheck();
  }

  soumettreWorkflow(): void {
    if (!this.tarif?.id) return;
    this.saving = true;
    this.cdr.markForCheck();

    this.tarifService.soumettre(this.tarif.id).subscribe({
      next: (updated: Tarif) => {
        this.tarif  = updated;
        this.saving = false;
        this.analyseResultat = null;
        this.peutSoumettre   = false;
        this.showMessage('✅ Tarif soumis pour validation avec succès.', 'success');
        this.cdr.markForCheck();
        setTimeout(() => this.router.navigate(['/tarifs']), 2000);
      },
      error: (err: any) => {
        this.saving = false;
        this.showMessage(`Erreur lors de la soumission (${err.status}).`, 'error');
        this.cdr.markForCheck();
      }
    });
  }

  /**
   * Mémoïsé : ne recrée l'objet que si le formulaire a réellement changé.
   * Évite de déclencher ngOnChanges en boucle sur <app-tarif-analyse>.
   */
  getFormDataForAnalyse(): any {
    const snapshot = JSON.stringify(this.form);
    if (snapshot !== this._lastFormSnapshot) {
      this._lastFormSnapshot = snapshot;
      this._formDataCache = {
        natureOperation: this.form.natureOperation,
        assiette:        this.form.assiette,
        tarif:           this.form.tarif,
        categorie:       this.form.categorie,
        version:         this.tarif?.version || 1,
        historique:      this.tarif?.historique || []
      };
    }
    return this._formDataCache;
  }

  /**
   * Getter mémoïsé pour l'historique récent (évite slice().reverse() dans le template).
   */
  get dernierHistorique(): any[] {
    return this.tarif?.historique?.slice(-3).reverse() ?? [];
  }

  trackByVersion(index: number, h: any): number {
    return h.version;
  }

  // ── SAUVEGARDE ──────────────────────────────────────────────────────────────

  onSave(): void {
    if (!this.form.natureOperation.trim()) {
      this.showMessage("La nature d'opération est obligatoire.", 'error');
      return;
    }
    if (!this.form.tarif.trim()) {
      this.showMessage('Le tarif est obligatoire.', 'error');
      return;
    }
    if (!this.motif.trim() && !this.isNew) {
      this.showMessage('Le motif de modification est obligatoire.', 'error');
      return;
    }
    this.showConfirm = true;
    this.cdr.markForCheck();
  }

  confirmerSauvegarde(): void {
    this.showConfirm = false;
    this.saving      = true;
    this.cdr.markForCheck();

    const payload: Tarif = {
      natureOperation:  this.form.natureOperation,
      assiette:         this.form.assiette,
      tarif:            this.form.tarif,
      categorie:        this.form.categorie,
      statut:           'BROUILLON',
      version:          1,
      modifiePar:       '',
      dateModification: '',
      actif:            true
    };

    if (this.isNew) {
      this.tarifService.create(payload).subscribe({
        next: () => {
          this.saving = false;
          this.showMessage('Tarif créé avec succès.', 'success');
          this.cdr.markForCheck();
          setTimeout(() => this.router.navigate(['/tarifs']), 1500);
        },
        error: () => {
          this.saving = false;
          this.showMessage('Erreur lors de la création du tarif.', 'error');
          this.cdr.markForCheck();
        }
      });
    } else {
      this.tarifService.update(this.id, payload, this.motif).subscribe({
        next: (updated: Tarif) => {
          this.tarif  = updated;
          this.saving = false;
          this.motif  = '';
          this.analyseResultat = null;
          this.peutSoumettre   = false;
          this.showMessage(`✅ Tarif modifié — Version v${updated.version} enregistrée.`, 'success');
          this.cdr.markForCheck();
        },
        error: (err: any) => {
          this.saving = false;
          if (err.status === 404) {
            this.showMessage('Tarif introuvable sur le serveur. Retournez à la liste.', 'error');
          } else {
            this.showMessage('Erreur lors de la modification du tarif.', 'error');
          }
          this.cdr.markForCheck();
        }
      });
    }
  }

  annulerConfirmation(): void {
    this.showConfirm = false;
    this.cdr.markForCheck();
  }

  retourListe(): void {
    this.router.navigate(['/tarifs']);
  }

  private showMessage(msg: string, type: string): void {
    this.message     = msg;
    this.messageType = type;
    this.cdr.markForCheck();
    if (type === 'success') {
      setTimeout(() => {
        this.message = '';
        this.cdr.markForCheck();
      }, 5000);
    }
  }

  getStatutClass(statut: string): string {
    const map: { [key: string]: string } = {
      'BROUILLON':  'badge-brouillon',
      'EN_ATTENTE': 'badge-attente',
      'VALIDE':     'badge-valide',
      'PUBLIE':     'badge-publie',
      'REJETE':     'badge-rejete'
    };
    return map[statut] || '';
  }

  hasChanged(): boolean {
    if (!this.tarif) return true;
    return (
      this.form.natureOperation !== this.tarif.natureOperation ||
      this.form.assiette        !== this.tarif.assiette        ||
      this.form.tarif           !== this.tarif.tarif           ||
      this.form.categorie       !== this.tarif.categorie
    );
  }
}