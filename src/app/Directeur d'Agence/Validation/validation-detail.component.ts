import {
  Component, OnInit, ChangeDetectionStrategy, ChangeDetectorRef
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { ValidationService, TarifSoumis } from '../../services/validation.service';

@Component({
  selector: 'app-validation-detail',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page-wrapper">
      <a routerLink="/directeur/validation" class="back-link">
        <i class="ti ti-arrow-left"></i> Retour à la liste
      </a>

      <div class="loading-state" *ngIf="loading">
        <div class="spinner"></div>
        <span>Chargement de la fiche tarifaire…</span>
      </div>

      <ng-container *ngIf="!loading && tarif">

        <div class="page-header">
          <div class="header-icon"><i class="ti ti-file-invoice"></i></div>
          <div>
            <h1 class="page-title">{{ tarif.natureOperation }}</h1>
            <p class="page-subtitle">
              Modifié par <strong>{{ tarif.modifiePar ?? '—' }}</strong>
              le {{ tarif.dateModification | date:'dd/MM/yyyy à HH:mm' }}
            </p>
          </div>
          <div class="status-pill status-pending">
            <i class="ti ti-clock"></i> En attente de validation
          </div>
        </div>

        <div class="grid-2">

          <!-- Fiche tarifaire -->
          <div class="card">
            <div class="card-header">
              <i class="ti ti-list-details"></i> Fiche Tarifaire
            </div>
            <div class="card-body">
              <div class="field-row">
                <span class="field-label">Nature opération</span>
                <span class="field-value fw-bold">{{ tarif.natureOperation }}</span>
              </div>
              <div class="field-row">
                <span class="field-label">Catégorie</span>
                <span class="chip chip-blue">{{ tarif.categorie }}</span>
              </div>
              <div class="field-row">
                <span class="field-label">Assiette</span>
                <span class="field-value">{{ tarif.assiette }}</span>
              </div>
              <div class="field-row">
                <span class="field-label">Tarif</span>
                <span class="field-value fw-bold td-new">{{ tarif.tarif }}</span>
              </div>
              <div class="field-row">
                <span class="field-label">Version</span>
                <span class="field-value">v{{ tarif.version }}</span>
              </div>
              <div class="field-row" *ngIf="tarif.datePublication">
                <span class="field-label">Date publication</span>
                <span class="field-value">
                  {{ tarif.datePublication | date:'dd/MM/yyyy' }}
                </span>
              </div>
            </div>
          </div>

          <!-- Score IA -->
          <div class="card">
            <div class="card-header">
              <i class="ti ti-brain"></i> Analyse IA
            </div>
            <div class="card-body">
              <div class="score-gauge-wrapper">
                <svg viewBox="0 0 120 70" class="gauge-svg">
                  <path d="M 10 65 A 55 55 0 0 1 110 65" fill="none"
                    stroke="#e2e8f0" stroke-width="10" stroke-linecap="round"/>
                  <path d="M 10 65 A 55 55 0 0 1 110 65" fill="none"
                    [attr.stroke]="getScoreColor(tarif.scoreIA)"
                    stroke-width="10" stroke-linecap="round"
                    [attr.stroke-dasharray]="getGaugeDash(tarif.scoreIA)"
                    stroke-dashoffset="0"/>
                  <text x="60" y="62" text-anchor="middle" font-size="18" font-weight="700"
                    [attr.fill]="getScoreColor(tarif.scoreIA)">{{ tarif.scoreIA }}</text>
                  <text x="60" y="74" text-anchor="middle" font-size="7" fill="#94a3b8">/100</text>
                </svg>
                <div class="score-verdict" [ngClass]="getScoreClass(tarif.scoreIA)">
                  {{ getScoreLabel(tarif.scoreIA) }}
                </div>
              </div>

              <!-- Résumé % cohérent / % incorrect -->
              <div class="pct-summary" *ngIf="tarif.pourcentageCoherent !== undefined">
                <div class="pct-box pct-ok">
                  <span class="pct-value">{{ tarif.pourcentageCoherent }}%</span>
                  <span class="pct-label">Cohérent</span>
                </div>
                <div class="pct-box pct-ko">
                  <span class="pct-value">{{ tarif.pourcentageIncoherent }}%</span>
                  <span class="pct-label">Incorrect</span>
                </div>
              </div>

              <div class="ai-recommendation" *ngIf="tarif.recommandationIA">
                <i class="ti ti-bulb rec-icon"></i>
                <p>{{ tarif.recommandationIA }}</p>
              </div>
            </div>
          </div>
        </div>

        <!-- Détail des critères -->
        <div class="card block-card" *ngIf="tarif.criteres?.length">
          <div class="card-header">
            <i class="ti ti-checklist"></i> Détail de la cohérence par critère
          </div>
          <div class="card-body">
            <div class="critere" *ngFor="let c of tarif.criteres">
              <div class="critere-top">
                <span class="critere-icon" [ngClass]="'ic-' + c.statut">
                  {{ c.statut === 'ok' ? '✓' : (c.statut === 'moyen' ? '!' : '✗') }}
                </span>
                <span class="critere-name">{{ c.label }}</span>
                <span class="critere-poids">poids {{ c.poids }}%</span>
                <span class="critere-pct pct-green">{{ c.scorePct }}% cohérent</span>
                <span class="critere-pct pct-red" *ngIf="c.incorrectPct > 0">
                  {{ c.incorrectPct }}% incorrect
                </span>
              </div>
              <div class="criteria-bar-wrapper">
                <div class="criteria-bar" [style.width.%]="c.scorePct"
                  [ngClass]="getBarClass(c.scorePct / 100)"></div>
              </div>
              <p class="critere-expl">
                {{ c.explication }}
                <span class="lost" *ngIf="c.pointsPerdus > 0">
                  (−{{ c.pointsPerdus }} pts sur le score)
                </span>
              </p>
            </div>
          </div>
        </div>

        <!-- Alertes -->
        <div class="alert-box" *ngIf="tarif.alertes?.length">
          <div class="alert-title"><i class="ti ti-alert-triangle"></i> Points à corriger</div>
          <ul>
            <li *ngFor="let a of tarif.alertes">{{ a }}</li>
          </ul>
        </div>

        <!-- Modèle ML -->
        <div class="ml-box" *ngIf="tarif.anomalieML !== undefined && tarif.anomalieML !== null"
          [class.ml-bad]="tarif.anomalieML">
          <div class="ml-title">
            <i class="ti ti-chart-dots"></i>
            Détection statistique (Isolation Forest) :
            <strong>{{ tarif.anomalieML ? 'Anomalie détectée' : 'Aucune anomalie' }}</strong>
            <span class="ml-score" *ngIf="tarif.scoreML !== null && tarif.scoreML !== undefined">
              score {{ tarif.scoreML }}
            </span>
          </div>
          <p *ngIf="tarif.messageML">{{ tarif.messageML }}</p>
        </div>

        <!-- Explication LLM -->
        <div class="llm-box" *ngIf="tarif.explicationIA">
          <div class="ml-title"><i class="ti ti-sparkles"></i> Synthèse de l'assistant IA</div>
          <p>{{ tarif.explicationIA }}</p>
        </div>
        <div class="llm-box llm-err" *ngIf="!tarif.explicationIA && tarif.erreurExplicationIA">
          <p>Synthèse IA indisponible : {{ tarif.erreurExplicationIA }}</p>
        </div>

        <!-- Décision -->
        <div class="decision-card" *ngIf="!decisionEnvoyee">
          <div class="card-header">
            <i class="ti ti-gavel"></i> Votre Décision
          </div>
          <div class="decision-body">
            <div class="decision-tabs">
              <button class="tab-btn" [class.active]="decision === 'approuver'"
                (click)="decision = 'approuver'">
                <i class="ti ti-circle-check"></i> Approuver
              </button>
              <button class="tab-btn tab-reject" [class.active]="decision === 'rejeter'"
                (click)="decision = 'rejeter'">
                <i class="ti ti-circle-x"></i> Rejeter
              </button>
            </div>

            <div class="comment-section">
              <label class="comment-label">
                Commentaire
                <span class="required" *ngIf="decision === 'rejeter'">*obligatoire</span>
              </label>
              <textarea
                [(ngModel)]="commentaire"
                class="comment-input"
                [placeholder]="decision === 'approuver'
                  ? 'Commentaire optionnel…'
                  : 'Expliquez la raison du rejet… (obligatoire)'"
                rows="4">
              </textarea>
            </div>

            <div class="decision-actions">
              <a routerLink="/directeur/validation" class="btn-cancel">Annuler</a>
              <button
                class="btn-submit"
                [class.btn-approve]="decision === 'approuver'"
                [class.btn-reject]="decision === 'rejeter'"
                [disabled]="!decision || (decision === 'rejeter' && !commentaire.trim()) || submitting"
                (click)="submitDecision()">
                <span class="spinner-sm" *ngIf="submitting"></span>
                <i class="ti ti-circle-check" *ngIf="!submitting && decision === 'approuver'"></i>
                <i class="ti ti-circle-x"    *ngIf="!submitting && decision === 'rejeter'"></i>
                {{ submitting ? 'Envoi…' : (decision === 'approuver'
                    ? "Confirmer l'approbation" : 'Confirmer le rejet') }}
              </button>
            </div>
          </div>
        </div>

        <!-- Confirmation -->
        <div class="confirmation-card" *ngIf="decisionEnvoyee">
          <div class="confirm-icon"
            [class.confirm-ok]="decision === 'approuver'"
            [class.confirm-ko]="decision === 'rejeter'">
            <i class="ti"
              [class.ti-circle-check]="decision === 'approuver'"
              [class.ti-circle-x]="decision === 'rejeter'"></i>
          </div>
          <h2 class="confirm-title">
            {{ decision === 'approuver' ? 'Tarif approuvé' : 'Tarif rejeté' }}
          </h2>
          <p class="confirm-sub">
            {{ decision === 'approuver'
              ? 'Le Responsable Tarifaire peut maintenant publier ce tarif.'
              : 'Le Responsable Tarifaire a été notifié avec votre commentaire.' }}
          </p>
          <a routerLink="/directeur/validation" class="btn-detail">
            <i class="ti ti-arrow-left"></i> Retour à la liste
          </a>
        </div>

      </ng-container>
    </div>
  `,
  styles: [`
    :host { font-family: 'Inter', sans-serif; }
    .page-wrapper { padding: 28px 32px; max-width: 1200px; margin: 0 auto; }
    .back-link {
      display: inline-flex; align-items: center; gap: 6px;
      color: #64748b; font-size: 13px; text-decoration: none;
      margin-bottom: 22px; transition: color 0.15s;
    }
    .back-link:hover { color: #0F6E56; }
    .page-header {
      display: flex; align-items: flex-start; gap: 16px; margin-bottom: 28px;
    }
    .header-icon {
      width: 48px; height: 48px; border-radius: 12px; flex-shrink: 0;
      background: linear-gradient(135deg, #0F6E56, #5DCAA5);
      display: flex; align-items: center; justify-content: center;
      color: white; font-size: 22px;
    }
    .page-title { font-size: 20px; font-weight: 700; color: #0f172a; margin: 0; }
    .page-subtitle { font-size: 13px; color: #64748b; margin: 3px 0 0; }
    .status-pill {
      margin-left: auto; display: inline-flex; align-items: center; gap: 6px;
      padding: 7px 16px; border-radius: 20px; font-size: 12.5px; font-weight: 600;
    }
    .status-pending { background: #fefce8; color: #854d0e; border: 0.5px solid #fde68a; }
    .loading-state {
      display: flex; align-items: center; gap: 12px;
      justify-content: center; padding: 80px; color: #64748b;
    }
    .spinner {
      width: 20px; height: 20px; border: 2px solid #e2e8f0;
      border-top-color: #0F6E56; border-radius: 50%;
      animation: spin 0.8s linear infinite;
    }
    @keyframes spin { to { transform: rotate(360deg); } }
    .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 20px; }
    .card {
      background: white; border-radius: 14px; border: 0.5px solid #e2e8f0;
      box-shadow: 0 1px 4px rgba(0,0,0,0.06); overflow: hidden;
    }
    .block-card { margin-bottom: 20px; }
    .card-header {
      display: flex; align-items: center; gap: 8px; padding: 14px 20px;
      font-size: 13px; font-weight: 600; color: #374151;
      background: #f8fafc; border-bottom: 0.5px solid #e2e8f0;
    }
    .card-body { padding: 20px; }
    .field-row {
      display: flex; align-items: flex-start; justify-content: space-between;
      padding: 10px 0; border-bottom: 0.5px solid #f1f5f9; gap: 12px;
    }
    .field-row:last-child { border-bottom: none; }
    .field-label { font-size: 12.5px; color: #94a3b8; font-weight: 500; flex-shrink: 0; }
    .field-value { font-size: 13.5px; color: #1e293b; text-align: right; }
    .fw-bold { font-weight: 600; }
    .td-new { color: #0F6E56; }
    .chip { padding: 3px 10px; border-radius: 20px; font-size: 12px; font-weight: 500; }
    .chip-blue { background: #eff6ff; color: #1d4ed8; border: 0.5px solid #bfdbfe; }
    .score-gauge-wrapper { display: flex; flex-direction: column; align-items: center; margin-bottom: 16px; }
    .gauge-svg { width: 140px; height: 90px; }
    .score-verdict {
      margin-top: 4px; font-size: 13px; font-weight: 600;
      padding: 4px 14px; border-radius: 20px;
    }
    .verdict-high { background: #f0fdf4; color: #166534; }
    .verdict-med  { background: #fefce8; color: #854d0e; }
    .verdict-low  { background: #fef2f2; color: #991b1b; }

    .pct-summary { display: flex; gap: 12px; margin-bottom: 16px; }
    .pct-box {
      flex: 1; border-radius: 10px; padding: 12px; text-align: center;
      display: flex; flex-direction: column; gap: 2px;
    }
    .pct-ok { background: #f0fdf4; border: 0.5px solid #bbf7d0; color: #166534; }
    .pct-ko { background: #fef2f2; border: 0.5px solid #fecaca; color: #991b1b; }
    .pct-value { font-size: 22px; font-weight: 700; }
    .pct-label { font-size: 12px; font-weight: 500; }

    .critere { padding: 12px 0; border-bottom: 0.5px solid #f1f5f9; }
    .critere:last-child { border-bottom: none; }
    .critere-top { display: flex; align-items: center; gap: 10px; margin-bottom: 8px; flex-wrap: wrap; }
    .critere-icon {
      width: 22px; height: 22px; border-radius: 50%; font-size: 12px; font-weight: 700;
      display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0;
    }
    .ic-ok    { background: #dcfce7; color: #166534; }
    .ic-moyen { background: #fef3c7; color: #92400e; }
    .ic-ko    { background: #fee2e2; color: #991b1b; }
    .critere-name { font-size: 13.5px; font-weight: 600; color: #1e293b; }
    .critere-poids { font-size: 11.5px; color: #94a3b8; }
    .critere-pct { font-size: 12px; font-weight: 600; margin-left: auto; }
    .critere-pct + .critere-pct { margin-left: 0; }
    .pct-green { color: #166534; }
    .pct-red   { color: #991b1b; }
    .critere-expl { font-size: 12.5px; color: #64748b; margin: 8px 0 0; line-height: 1.5; }
    .lost { color: #991b1b; font-weight: 500; }

    .criteria-bar-wrapper { height: 6px; background: #f1f5f9; border-radius: 10px; overflow: hidden; }
    .criteria-bar { height: 100%; border-radius: 10px; transition: width 0.5s ease; }
    .bar-high { background: #0F6E56; }
    .bar-med  { background: #f59e0b; }
    .bar-low  { background: #ef4444; }

    .ai-recommendation {
      background: #f0fdf4; border: 0.5px solid #bbf7d0; border-radius: 10px;
      padding: 14px; display: flex; gap: 10px; align-items: flex-start;
    }
    .rec-icon { color: #0F6E56; font-size: 18px; flex-shrink: 0; margin-top: 1px; }
    .ai-recommendation p { font-size: 13px; color: #166534; margin: 0; line-height: 1.6; }

    .alert-box {
      background: #fef2f2; border: 0.5px solid #fecaca; border-radius: 12px;
      padding: 16px 20px; margin-bottom: 20px; color: #991b1b;
    }
    .alert-title { font-size: 13.5px; font-weight: 600; margin-bottom: 6px; display: flex; gap: 8px; align-items: center; }
    .alert-box ul { margin: 0; padding-left: 20px; font-size: 13px; line-height: 1.7; }

    .ml-box, .llm-box {
      background: #f8fafc; border: 0.5px solid #e2e8f0; border-radius: 12px;
      padding: 16px 20px; margin-bottom: 20px;
    }
    .ml-box.ml-bad { background: #fff7ed; border-color: #fed7aa; }
    .ml-title { font-size: 13.5px; color: #374151; display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
    .ml-score { margin-left: auto; font-size: 12px; color: #94a3b8; }
    .ml-box p, .llm-box p { font-size: 13px; color: #475569; margin: 8px 0 0; line-height: 1.6; }
    .llm-box { background: #eff6ff; border-color: #bfdbfe; }
    .llm-err { background: #fefce8; border-color: #fde68a; }

    .decision-card {
      background: white; border-radius: 14px; border: 0.5px solid #e2e8f0;
      box-shadow: 0 1px 4px rgba(0,0,0,0.06); overflow: hidden;
    }
    .decision-body { padding: 24px; }
    .decision-tabs { display: flex; gap: 12px; margin-bottom: 20px; }
    .tab-btn {
      flex: 1; display: flex; align-items: center; justify-content: center; gap: 8px;
      padding: 12px; border-radius: 10px; font-size: 14px; font-weight: 500;
      border: 1.5px solid #e2e8f0; background: white; color: #64748b;
      cursor: pointer; transition: all 0.15s;
    }
    .tab-btn.active { border-color: #0F6E56; background: #f0fdf4; color: #0F6E56; }
    .tab-btn.tab-reject.active { border-color: #dc2626; background: #fef2f2; color: #dc2626; }
    .tab-btn:hover:not(.active) { border-color: #cbd5e1; background: #f8fafc; }
    .comment-label {
      display: flex; align-items: center; gap: 8px;
      font-size: 13px; font-weight: 500; color: #374151; margin-bottom: 8px;
    }
    .required { font-size: 11px; color: #dc2626; font-weight: 400; }
    .comment-input {
      width: 100%; padding: 12px 14px; border: 0.5px solid #e2e8f0;
      border-radius: 10px; font-size: 13.5px; color: #1e293b;
      font-family: 'Inter', sans-serif; resize: vertical;
      transition: border-color 0.15s; box-sizing: border-box;
    }
    .comment-input:focus { outline: none; border-color: #0F6E56; box-shadow: 0 0 0 3px rgba(15,110,86,0.08); }
    .decision-actions {
      display: flex; align-items: center; justify-content: flex-end;
      gap: 12px; margin-top: 20px;
    }
    .btn-cancel {
      padding: 10px 20px; border-radius: 8px; font-size: 13.5px;
      color: #64748b; text-decoration: none; font-weight: 500;
      border: 0.5px solid #e2e8f0; background: white; transition: background 0.15s;
    }
    .btn-cancel:hover { background: #f8fafc; }
    .btn-submit {
      display: inline-flex; align-items: center; gap: 7px;
      padding: 11px 24px; border-radius: 8px; font-size: 13.5px; font-weight: 600;
      border: none; cursor: pointer; transition: background 0.15s;
    }
    .btn-submit:disabled { opacity: 0.5; cursor: not-allowed; }
    .btn-approve { background: #0F6E56; color: white; }
    .btn-approve:hover:not(:disabled) { background: #0a5540; }
    .btn-reject { background: #dc2626; color: white; }
    .btn-reject:hover:not(:disabled) { background: #b91c1c; }
    .spinner-sm {
      width: 14px; height: 14px; border: 2px solid rgba(255,255,255,0.4);
      border-top-color: white; border-radius: 50%; animation: spin 0.8s linear infinite;
    }
    .confirmation-card {
      background: white; border-radius: 14px; border: 0.5px solid #e2e8f0;
      box-shadow: 0 1px 4px rgba(0,0,0,0.06); padding: 60px; text-align: center;
    }
    .confirm-icon {
      width: 72px; height: 72px; border-radius: 50%;
      display: inline-flex; align-items: center; justify-content: center;
      font-size: 36px; margin-bottom: 20px;
    }
    .confirm-ok { background: #f0fdf4; color: #0F6E56; }
    .confirm-ko { background: #fef2f2; color: #dc2626; }
    .confirm-title { font-size: 22px; font-weight: 700; color: #0f172a; margin: 0 0 10px; }
    .confirm-sub { font-size: 14px; color: #64748b; margin: 0 0 28px; }
    .btn-detail {
      display: inline-flex; align-items: center; gap: 6px;
      background: #0F6E56; color: white; padding: 11px 22px;
      border-radius: 8px; font-size: 13.5px; font-weight: 500;
      text-decoration: none; transition: background 0.15s;
    }
    .btn-detail:hover { background: #0a5540; }
  `]
})
export class ValidationDetailComponent implements OnInit {
  tarif: TarifSoumis | null = null;
  loading = true;
  decision: 'approuver' | 'rejeter' | null = null;
  commentaire = '';
  submitting = false;
  decisionEnvoyee = false;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private validationService: ValidationService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id')!;
    this.validationService.getTarifById(id).subscribe({
      next: (data: TarifSoumis) => {
        this.tarif = data;
        this.loading = false;
        this.cdr.markForCheck();
      },
      error: () => {
        this.loading = false;
        this.cdr.markForCheck();
      }
    });
  }

  submitDecision(): void {
    if (!this.decision || !this.tarif) return;
    if (this.decision === 'rejeter' && !this.commentaire.trim()) return;

    this.submitting = true;
    this.cdr.markForCheck();

    this.validationService.soumettrDecision(
      this.tarif.id,
      this.decision,
      this.commentaire
    ).subscribe({
      next: () => {
        this.submitting = false;
        this.decisionEnvoyee = true;
        this.cdr.markForCheck();
      },
      error: () => {
        this.submitting = false;
        this.cdr.markForCheck();
      }
    });
  }

  getScoreColor(score: number): string {
    if (score >= 80) return '#0F6E56';
    if (score >= 50) return '#f59e0b';
    return '#ef4444';
  }

  getGaugeDash(score: number): string {
    const filled = ((score ?? 0) / 100) * 172.8;
    return `${filled} 172.8`;
  }

  getScoreClass(score: number): string {
    if (score >= 80) return 'verdict-high';
    if (score >= 50) return 'verdict-med';
    return 'verdict-low';
  }

  getScoreLabel(score: number): string {
    if (score >= 80) return 'Cohérence élevée';
    if (score >= 50) return 'À vérifier';
    return 'Incohérent';
  }

  getBarClass(val: number): string {
    if (val >= 0.75) return 'bar-high';
    if (val >= 0.5)  return 'bar-med';
    return 'bar-low';
  }
}