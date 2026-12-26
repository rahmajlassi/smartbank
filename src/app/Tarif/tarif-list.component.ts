import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule, Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { TarifService } from '../services/tarif.service';
import { Tarif } from '../models/tarif.model';

@Component({
  selector: 'app-tarif-list',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './tarif-list.component.html',
  styleUrls: ['./tarif-list.component.scss']
})
export class TarifListComponent implements OnInit {

  tarifs: Tarif[] = [];
  filteredTarifs: Tarif[] = [];
  loading = false;
  searchQuery = '';
  selectedCategorie = '';
  selectedStatut = '';
  message = '';
  messageType = '';

  categories = ['', 'EFFETS', 'CHEQUES', 'VIREMENTS', 'AVAL', 'DIVERS'];
  statuts = ['', 'BROUILLON', 'EN_ATTENTE', 'VALIDE', 'PUBLIE', 'REJETE'];

  constructor(
    private tarifService: TarifService,
    private http: HttpClient,
    private router: Router,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.loadTarifs();
  }

  loadTarifs(): void {
    this.loading = true;
    this.tarifService.getAll().subscribe({
      next: (data: Tarif[]) => {
        this.tarifs = data;
        this.applyFilters();
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.loading = false;
        this.cdr.detectChanges();
      }
    });
  }

  applyFilters(): void {
    let result = [...this.tarifs];
    if (this.searchQuery.trim()) {
      const q = this.searchQuery.toLowerCase();
      result = result.filter(t =>
        (t.natureOperation || '').toLowerCase().includes(q) ||
        (t.tarif || '').toLowerCase().includes(q) ||
        (t.assiette || '').toLowerCase().includes(q)
      );
    }
    if (this.selectedCategorie) result = result.filter(t => t.categorie === this.selectedCategorie);
    if (this.selectedStatut) result = result.filter(t => t.statut === this.selectedStatut);
    this.filteredTarifs = result;
    this.cdr.detectChanges();
  }

  onSearch(): void { this.applyFilters(); }
  onFilter(): void { this.applyFilters(); }

  trackById(index: number, t: Tarif): string {
    return t.id || index.toString();
  }

  ouvrirChoixVersion(): void {
    this.router.navigate(['/tarifs', 'nouveau']);
  }

  soumettre(tarif: Tarif): void {
    if (!tarif.id) return;
    this.tarifService.soumettre(tarif.id).subscribe({
      next: (updated: Tarif) => {
        this.updateLocal(updated);
        this.showMessage('Tarif soumis pour validation avec succès', 'success');
      }
    });
  }

  publier(tarif: Tarif): void {
    if (!tarif.id) return;
    this.tarifService.publier(tarif.id).subscribe({
      next: (updated: Tarif) => {
        this.updateLocal(updated);
        this.showMessage('Tarif publié avec succès', 'success');
      }
    });
  }

  supprimer(tarif: Tarif): void {
    if (!tarif.id || !confirm('Confirmer la suppression ?')) return;
    this.tarifService.delete(tarif.id).subscribe({
      next: () => {
        this.tarifs = this.tarifs.filter(t => t.id !== tarif.id);
        this.applyFilters();
        this.showMessage('Tarif supprimé', 'warning');
      }
    });
  }

  importBNA(): void {
    this.loading = true;
    this.cdr.detectChanges();

    this.http.get<any[]>('assets/resultat_final.json').subscribe({
      next: (jsonData: any[]) => {
        const bnaData = jsonData.map(row => ({
          "NATURE D'OPERATION": row["NATURE D'OPERATION"] || row["natureOperation"] || '',
          "ASSIETTE":           row["ASSIETTE"]           || row["assiette"]        || '',
          "TARIF":              row["TARIF"]              || row["tarif"]           || ''
        }));

        this.tarifService.importBNA(bnaData).subscribe({
          next: (result: Tarif[]) => {
            this.loadTarifs();
            this.showMessage(`${result.length} tarifs importés depuis resultat_final.json`, 'success');
          },
          error: () => {
            this.loading = false;
            this.showMessage("Erreur lors de l'import côté serveur.", 'error');
            this.cdr.detectChanges();
          }
        });
      },
      error: () => {
        this.loading = false;
        this.showMessage('Fichier resultat_final.json introuvable dans assets/.', 'error');
        this.cdr.detectChanges();
      }
    });
  }

  private updateLocal(updated: Tarif): void {
    const idx = this.tarifs.findIndex(t => t.id === updated.id);
    if (idx > -1) this.tarifs[idx] = updated;
    this.applyFilters();
  }

  private showMessage(msg: string, type: string): void {
    this.message = msg;
    this.messageType = type;
    this.cdr.detectChanges();
    setTimeout(() => {
      this.message = '';
      this.cdr.detectChanges();
    }, 4000);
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

  getCategorieClass(cat: string): string {
    const map: { [key: string]: string } = {
      'EFFETS':     'cat-effets',
      'CHEQUES':    'cat-cheques',
      'VIREMENTS':  'cat-virements',
      'AVAL':       'cat-aval',
      'DIVERS':     'cat-divers'
    };
    return map[cat] || '';
  }
}