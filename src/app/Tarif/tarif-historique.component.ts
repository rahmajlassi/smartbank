import { Component, OnInit ,ChangeDetectorRef} from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, ActivatedRoute } from '@angular/router';
import { TarifService } from '../services/tarif.service';
import { Tarif } from '../models/tarif.model';

@Component({
  selector: 'app-tarif-historique',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <div style="padding:24px; font-family:Sora,sans-serif; background:#0a0f1e; min-height:100vh; color:#f1f5f9;">

      <button routerLink="/app/tarifs"
              style="background:#111827; border:1px solid #1e2d45; color:#94a3b8;
                     padding:8px 16px; border-radius:8px; cursor:pointer; margin-bottom:20px;">
        ← Retour
      </button>

      <h1 style="font-size:20px; margin-bottom:4px;">🕐 Historique des Versions</h1>

      <!-- LOADING -->
      <div *ngIf="loading" style="color:#94a3b8; margin-top:20px;">
        <span>Chargement...</span>
      </div>

      <!-- ERREUR -->
      <div *ngIf="!loading && !tarif"
           style="margin-top:20px; padding:16px; background:#1a0a0a;
                  border:1px solid #7f1d1d; border-radius:12px; color:#fca5a5;">
        Tarif introuvable. Retournez à la liste.
      </div>

      <!-- CONTENU -->
      <div *ngIf="!loading && tarif !== null">
        <p style="color:#94a3b8; margin-bottom:20px; font-size:14px;">
          {{ tarif.natureOperation }}
        </p>

        <!-- VERSION ACTUELLE -->
        <div style="margin-bottom:20px; padding:16px; background:#111827;
                    border:1px solid #1e3a5f; border-radius:12px;">
          <p style="font-size:12px; color:#94a3b8; margin-bottom:8px; text-transform:uppercase; letter-spacing:0.05em;">
            Version actuelle
          </p>
          <div style="display:flex; align-items:center; gap:16px; flex-wrap:wrap;">
            <span style="font-family:monospace; color:#06b6d4; font-size:18px; font-weight:700;">
              {{ tarif.tarif }}
            </span>
            <span style="font-size:12px; color:#475569;">v{{ tarif.version }}</span>
            <span style="font-size:12px; padding:2px 10px; border-radius:999px; background:#1e2d45; color:#94a3b8;">
              {{ tarif.statut }}
            </span>
            <span style="font-size:12px; color:#475569;">
              Modifié par {{ tarif.modifiePar || '—' }}
            </span>
          </div>
        </div>

        <!-- TABLE HISTORIQUE -->
        <div style="background:#111827; border:1px solid #1e2d45; border-radius:12px; overflow:hidden;">
          <table style="width:100%; border-collapse:collapse;">
            <thead>
              <tr style="background:#0d1528;">
                <th style="padding:12px 16px; text-align:left; font-size:11px; color:#475569; text-transform:uppercase; letter-spacing:0.05em;">Version</th>
                <th style="padding:12px 16px; text-align:left; font-size:11px; color:#475569; text-transform:uppercase; letter-spacing:0.05em;">Ancien Tarif</th>
                <th style="padding:12px 16px; text-align:left; font-size:11px; color:#475569; text-transform:uppercase; letter-spacing:0.05em;">Ancienne Assiette</th>
                <th style="padding:12px 16px; text-align:left; font-size:11px; color:#475569; text-transform:uppercase; letter-spacing:0.05em;">Motif</th>
                <th style="padding:12px 16px; text-align:left; font-size:11px; color:#475569; text-transform:uppercase; letter-spacing:0.05em;">Modifié par</th>
                <th style="padding:12px 16px; text-align:left; font-size:11px; color:#475569; text-transform:uppercase; letter-spacing:0.05em;">Date</th>
              </tr>
            </thead>
            <tbody>
              <ng-container *ngIf="tarif.historique && tarif.historique.length > 0; else aucunHisto">
                <tr *ngFor="let h of getHistoriqueInverse()"
                    style="border-top:1px solid #1e2d45; transition:background 0.15s;"
                    onmouseover="this.style.background='#0d1528'"
                    onmouseout="this.style.background='transparent'">
                  <td style="padding:12px 16px; font-weight:700; color:#8b5cf6;">v{{ h.version }}</td>
                  <td style="padding:12px 16px; font-family:monospace; color:#f59e0b;">{{ h.ancienTarif || '—' }}</td>
                  <td style="padding:12px 16px; color:#94a3b8;">{{ h.ancienneAssiette || '—' }}</td>
                  <td style="padding:12px 16px; color:#94a3b8;">{{ h.motif || '—' }}</td>
                  <td style="padding:12px 16px; color:#94a3b8;">{{ h.modifiePar || '—' }}</td>
                  <td style="padding:12px 16px; color:#475569; font-size:12px;">
                    {{ h.dateModification | date:'dd/MM/yyyy HH:mm' }}
                  </td>
                </tr>
              </ng-container>
              <ng-template #aucunHisto>
                <tr>
                  <td colspan="6"
                      style="padding:40px; text-align:center; color:#475569; font-size:14px;">
                    Aucune modification antérieure enregistrée
                  </td>
                </tr>
              </ng-template>
            </tbody>
          </table>
        </div>

        <!-- BOUTON MODIFIER -->
        <div style="margin-top:20px;">
          <a [routerLink]="['/app/tarifs', tarif.id, 'modifier']"
             style="display:inline-flex; align-items:center; gap:8px; padding:10px 20px;
                    background:#1e2d45; border-radius:8px; color:#94a3b8;
                    text-decoration:none; font-size:14px; transition:background 0.2s;"
             onmouseover="this.style.background='#1e3a5f'"
             onmouseout="this.style.background='#1e2d45'">
            ✏️ Modifier ce tarif
          </a>
        </div>
      </div>
    </div>
  `
})
export class TarifHistoriqueComponent implements OnInit {
  tarif: Tarif | null = null;
  loading = false;
  id = '';

 constructor(
  private tarifService: TarifService,
  private route: ActivatedRoute,
  private cdr: ChangeDetectorRef
) {}
  ngOnInit(): void {
    this.id = this.route.snapshot.paramMap.get('id') || '';
    console.log('[TarifHistorique] id =', this.id);
    if (!this.id) return;

    this.loading = true;
    this.tarifService.getById(this.id).subscribe({
      next: (t: Tarif) => {
        this.tarif = t;
        this.loading = false;
        this.cdr.detectChanges();
        console.log('[TarifHistorique] Tarif chargé:', t);
      },
      error: (err: any) => {
        console.error('[TarifHistorique] Erreur:', err);
        this.loading = false;
      }
    });
  }

  // Evite le .slice().reverse() directement dans le template (cause TS2532)
  getHistoriqueInverse(): any[] {
    return this.tarif?.historique ? [...this.tarif.historique].reverse() : [];
  }
}