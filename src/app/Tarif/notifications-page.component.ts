// notifications-page.component.ts
import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { NotificationService, Notification } from '../services/notification.service';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-notifications-page',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule],
  template: `

    <div class="notifications-page">

      <!-- =========================================================
           HEADER
      ========================================================== -->
      <header class="page-header">

        <div class="header-content">

          <div class="header-icon">
            <svg viewBox="0 0 24 24">
              <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/>
              <path d="M13.73 21a2 2 0 0 1-3.46 0"/>
            </svg>

            <span
              class="notification-dot"
              *ngIf="compteur.total > 0">
            </span>
          </div>

          <div>
            <div class="breadcrumb">
              <span>Accueil</span>
              <span>/</span>
              <strong>Notifications</strong>
            </div>

            <h1>Centre de notifications</h1>

            <p>
              Consultez et gérez les alertes de votre espace BNA SmartBank.
            </p>
          </div>

        </div>

        <div class="header-buttons">

          <button
            class="btn btn-outline"
            (click)="actualiser()">

            <svg viewBox="0 0 24 24">
              <polyline points="23 4 23 10 17 10"/>
              <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/>
            </svg>

            Actualiser
          </button>

          <button
            class="btn btn-primary"
            *ngIf="compteur.total > 0"
            (click)="toutMarquerLu()">

            <svg viewBox="0 0 24 24">
              <path d="M20 6L9 17l-5-5"/>
            </svg>

            Tout marquer lu
            <span class="btn-count">{{ compteur.total }}</span>
          </button>

        </div>

      </header>


      <!-- =========================================================
           ROLE SELECTOR
      ========================================================== -->
      <section class="role-panel">

        <div class="role-left">

          <div class="role-icon">
            <svg viewBox="0 0 24 24">
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
              <circle cx="12" cy="7" r="4"/>
            </svg>
          </div>

          <div>
            <span class="role-title">Vue utilisateur</span>
            <span class="role-description">
              Affichage des notifications selon le rôle sélectionné
            </span>
          </div>

        </div>

        <div class="role-select-wrapper">

          <span class="role-status"></span>

          <select
            [(ngModel)]="roleUtilisateur"
            (ngModelChange)="onRoleChange()">

            <option value="RESPONSABLE_TARIFAIRE">
              Responsable Tarifaire
            </option>

            <option value="DIRECTEUR">
              Directeur
            </option>

            <option value="CONSEILLER_BANCAIRE">
              Conseiller Bancaire
            </option>

            <option value="SUPER_ADMIN">
              Super Admin
            </option>

          </select>

        </div>

      </section>


      <!-- =========================================================
           STATISTICS
      ========================================================== -->
      <section class="stats-grid">

        <div class="stat-card">

          <div class="stat-icon blue">
            <svg viewBox="0 0 24 24">
              <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/>
              <path d="M13.73 21a2 2 0 0 1-3.46 0"/>
            </svg>
          </div>

          <div class="stat-content">
            <span class="stat-label">Non lues</span>
            <strong>{{ compteur.total }}</strong>
            <small>Notifications à consulter</small>
          </div>

        </div>


        <div class="stat-card">

          <div class="stat-icon red">
            <svg viewBox="0 0 24 24">
              <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
              <line x1="12" y1="9" x2="12" y2="13"/>
              <line x1="12" y1="17" x2="12.01" y2="17"/>
            </svg>
          </div>

          <div class="stat-content">
            <span class="stat-label">Critiques</span>
            <strong>{{ compteur.critique }}</strong>
            <small>Action immédiate requise</small>
          </div>

        </div>


        <div class="stat-card">

          <div class="stat-icon orange">
            <svg viewBox="0 0 24 24">
              <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
              <line x1="12" y1="9" x2="12" y2="13"/>
              <line x1="12" y1="17" x2="12.01" y2="17"/>
            </svg>
          </div>

          <div class="stat-content">
            <span class="stat-label">Priorité haute</span>
            <strong>{{ compteur.haute }}</strong>
            <small>À traiter prochainement</small>
          </div>

        </div>


        <div class="stat-card">

          <div class="stat-icon green">
            <svg viewBox="0 0 24 24">
              <polyline points="20 6 9 17 4 12"/>
            </svg>
          </div>

          <div class="stat-content">
            <span class="stat-label">Normales</span>
            <strong>{{ compteur.normale }}</strong>
            <small>Informations générales</small>
          </div>

        </div>

      </section>


      <!-- =========================================================
           FILTER TOOLBAR
      ========================================================== -->
      <section class="filter-card">

        <div class="filter-header">

          <div>
            <h2>Notifications</h2>
            <span>{{ notifsFiltrees.length }} résultat(s)</span>
          </div>

          <div class="filter-reset"
               *ngIf="filtreStatut !== 'TOUS'
               || filtreUrgence !== 'TOUTES'
               || filtreType !== 'TOUS'"
               (click)="
                 filtreStatut='TOUS';
                 filtreUrgence='TOUTES';
                 filtreType='TOUS';
                 appliquerFiltres()
               ">

            Réinitialiser les filtres
          </div>

        </div>


        <div class="filters">

          <!-- Statut -->
          <div class="filter-group">

            <span class="filter-label">Statut</span>

            <div class="segmented">

              <button
                [class.active]="filtreStatut === 'TOUS'"
                (click)="setFiltreStatut('TOUS')">
                Toutes
                <span>{{ notifications.length }}</span>
              </button>

              <button
                [class.active]="filtreStatut === 'NON_LUE'"
                (click)="setFiltreStatut('NON_LUE')">
                Non lues
                <span>{{ compteur.total }}</span>
              </button>

              <button
                [class.active]="filtreStatut === 'LUE'"
                (click)="setFiltreStatut('LUE')">
                Lues
              </button>

            </div>

          </div>


          <!-- Urgence -->
          <div class="filter-group">

            <span class="filter-label">Priorité</span>

            <div class="priority-filters">

              <button
                [class.active]="filtreUrgence === 'TOUTES'"
                (click)="setFiltreUrgence('TOUTES')">
                Toutes
              </button>

              <button
                class="critical"
                [class.active]="filtreUrgence === 'CRITIQUE'"
                (click)="setFiltreUrgence('CRITIQUE')">

                <span class="priority-dot red-dot"></span>
                Critique
                <b>{{ compteur.critique }}</b>

              </button>

              <button
                class="high"
                [class.active]="filtreUrgence === 'HAUTE'"
                (click)="setFiltreUrgence('HAUTE')">

                <span class="priority-dot orange-dot"></span>
                Haute
                <b>{{ compteur.haute }}</b>

              </button>

              <button
                class="normal"
                [class.active]="filtreUrgence === 'NORMALE'"
                (click)="setFiltreUrgence('NORMALE')">

                <span class="priority-dot blue-dot"></span>
                Normale
                <b>{{ compteur.normale }}</b>

              </button>

            </div>

          </div>


          <!-- Type -->
          <div class="filter-group type-filter">

            <span class="filter-label">Type</span>

            <select
              [(ngModel)]="filtreType"
              (ngModelChange)="appliquerFiltres()">

              <option value="TOUS">Tous les types</option>
              <option value="SOUMISSION">Soumissions</option>
              <option value="PUBLICATION">Publications</option>
              <option value="ANOMALIE_IA">Anomalies IA</option>
              <option value="SCORE_CRITIQUE">Scores critiques</option>
              <option value="VALIDATION">Validations</option>
              <option value="REJET">Rejets</option>
              <option value="IMPORT">Imports</option>

            </select>

          </div>

        </div>

      </section>


      <!-- =========================================================
           EMPTY STATE
      ========================================================== -->
      <div
        class="empty-state"
        *ngIf="notifsFiltrees.length === 0">

        <div class="empty-circle">

          <svg viewBox="0 0 24 24">
            <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/>
            <path d="M13.73 21a2 2 0 0 1-3.46 0"/>
          </svg>

        </div>

        <h3>Aucune notification</h3>

        <p>{{ getEmptyMessage() }}</p>

        <button
          class="empty-button"
          (click)="
            filtreStatut='TOUS';
            filtreUrgence='TOUTES';
            filtreType='TOUS';
            appliquerFiltres()
          ">
          Afficher toutes les notifications
        </button>

      </div>


      <!-- =========================================================
           NOTIFICATIONS
      ========================================================== -->
      <section
        class="notifications-list"
        *ngIf="notifsFiltrees.length > 0">

        <div
          *ngFor="let n of notifsFiltrees; trackBy: trackById"
          class="notification-card"
          [class.unread]="!n.lue"
          [class.critical]="n.urgence === 'CRITIQUE'"
          [class.high]="n.urgence === 'HAUTE'">


          <!-- Priority line -->
          <div
            class="priority-line"
            [class.red]="n.urgence === 'CRITIQUE'"
            [class.orange]="n.urgence === 'HAUTE'"
            [class.blue]="n.urgence === 'NORMALE'">
          </div>


          <!-- Icon -->
          <div class="notification-icon">

            <span>
              {{ getIcone(n.type) }}
            </span>

          </div>


          <!-- Main -->
          <div
            class="notification-main"
            (click)="marquerLue(n)">

            <div class="notification-header">

              <div class="title-wrapper">

                <h3 [class.unread-title]="!n.lue">
                  {{ n.titre }}
                </h3>

                <span
                  class="priority-badge"
                  [class.critical-badge]="n.urgence === 'CRITIQUE'"
                  [class.high-badge]="n.urgence === 'HAUTE'"
                  [class.normal-badge]="n.urgence === 'NORMALE'">

                  <span class="mini-dot"></span>

                  {{ n.urgence }}

                </span>

                <span
                  class="unread-badge"
                  *ngIf="!n.lue">
                  NOUVEAU
                </span>

              </div>

              <time>
                {{ formaterDate(n.date_creation) }}
              </time>

            </div>


            <!-- Message -->
            <p
              class="notification-message"
              [class.expanded]="notifExpanded === n.id">

              {{ n.message }}

            </p>


            <button
              class="more-button"
              *ngIf="n.message.length > 120"
              (click)="toggleExpand(n.id, $event)">

              {{ notifExpanded === n.id
                  ? 'Voir moins'
                  : 'Voir plus' }}

              <span>
                {{ notifExpanded === n.id ? '↑' : '↓' }}
              </span>

            </button>


            <!-- Metadata -->
            <div class="notification-meta">

              <span
                class="meta"
                *ngIf="n.tarif_nature">

                <svg viewBox="0 0 24 24">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                  <polyline points="14 2 14 8 20 8"/>
                </svg>

                <b>Tarif</b>
                {{ n.tarif_nature | slice:0:50 }}
                <span *ngIf="n.tarif_nature.length > 50">...</span>

              </span>


              <span
                class="meta"
                *ngIf="n.score_ia !== null && n.score_ia !== undefined">

                <svg viewBox="0 0 24 24">
                  <path d="M12 2a10 10 0 1 0 10 10"/>
                  <path d="M12 6v6l4 2"/>
                </svg>

                <b>Score IA</b>

                <strong
                  [style.color]="getScoreColor(n.score_ia)">
                  {{ n.score_ia | number:'1.0-1' }}/100
                </strong>

              </span>


              <span class="meta">

                <svg viewBox="0 0 24 24">
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
                  <circle cx="12" cy="7" r="4"/>
                </svg>

                <b>Émetteur</b>
                {{ n.emetteur }}

              </span>


              <span
                class="meta read-meta"
                *ngIf="n.lue && n.date_lecture">

                <svg viewBox="0 0 24 24">
                  <polyline points="20 6 9 17 4 12"/>
                </svg>

                Lu {{ formaterDate(n.date_lecture) }}

              </span>

            </div>

          </div>


          <!-- Actions -->
          <div class="notification-actions">

            <button
              *ngIf="!n.lue"
              class="action-button read"
              (click)="marquerLue(n)"
              title="Marquer comme lu">

              <svg viewBox="0 0 24 24">
                <polyline points="20 6 9 17 4 12"/>
              </svg>

            </button>


            <button
              *ngIf="n.tarif_id"
              class="action-button open"
              [routerLink]="['/tarifs', n.tarif_id, 'modifier']"
              title="Ouvrir le tarif">

              <svg viewBox="0 0 24 24">
                <path d="M5 12h14"/>
                <path d="M12 5l7 7-7 7"/>
              </svg>

            </button>


            <button
              class="action-button delete"
              (click)="supprimer(n)"
              title="Supprimer">

              <svg viewBox="0 0 24 24">
                <polyline points="3 6 5 6 21 6"/>
                <path d="M19 6l-1 14H6L5 6"/>
                <path d="M10 11v6"/>
                <path d="M14 11v6"/>
                <path d="M9 6V4h6v2"/>
              </svg>

            </button>

          </div>

        </div>

      </section>

    </div>
  `,

  styles: [`

    /* ============================================================
       GLOBAL
    ============================================================ */

    :host {
      display: block;
      min-height: 100vh;
      background: #f5f7fb;
    }

    * {
      box-sizing: border-box;
    }

    .notifications-page {
      width: 100%;
      max-width: 1380px;
      margin: auto;
      padding: 32px 36px 50px;
      font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      color: #172033;
    }


    /* ============================================================
       HEADER
    ============================================================ */

    .page-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 25px;
      margin-bottom: 28px;
    }

    .header-content {
      display: flex;
      align-items: center;
      gap: 18px;
    }

    .header-icon {
      position: relative;
      width: 58px;
      height: 58px;
      border-radius: 17px;
      display: flex;
      align-items: center;
      justify-content: center;
      background: linear-gradient(135deg, #047857, #10b981);;
      box-shadow: rgba(16, 185, 129, .12);
    }

    .header-icon svg {
      width: 27px;
      height: 27px;
      fill: none;
      stroke: white;
      stroke-width: 1.8;
      stroke-linecap: round;
      stroke-linejoin: round;
    }

    .notification-dot {
      position: absolute;
      right: 3px;
      top: 3px;
      width: 12px;
      height: 12px;
      background: #ef4444;
      border: 3px solid white;
      border-radius: 50%;
    }

    .breadcrumb {
      display: flex;
      gap: 8px;
      font-size: 12px;
      color: #94a3b8;
      margin-bottom: 5px;
    }

    .breadcrumb strong {
      color: #64748b;
      font-weight: 600;
    }

    h1 {
      margin: 0;
      font-size: 28px;
      font-weight: 750;
      letter-spacing: -.5px;
      color: #111827;
    }

    .header-content p {
      margin: 5px 0 0;
      font-size: 13px;
      color: #7b8798;
    }

    .header-buttons {
      display: flex;
      gap: 10px;
    }

    .btn {
      height: 42px;
      padding: 0 16px;
      border-radius: 10px;
      display: flex;
      align-items: center;
      gap: 9px;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      transition: .2s ease;
    }

    .btn svg {
      width: 16px;
      height: 16px;
      fill: none;
      stroke: currentColor;
      stroke-width: 2;
      stroke-linecap: round;
      stroke-linejoin: round;
    }

    .btn-outline {
      background: white;
      border: 1px solid #e1e7ef;
      color: #475569;
    }

    .btn-outline:hover {
      background: #f8fafc;
      border-color: #cbd5e1;
      transform: translateY(-1px);
    }

    .btn-primary {
      border: none;
      color: white;
      background: linear-gradient(135deg, #047857, #10b981);
      box-shadow:rgba(16, 185, 129, .12);
    }

    .btn-primary:hover {
      transform: translateY(-1px);
      box-shadow: rgba(16, 185, 129, .12);
    }

    .btn-count {
      padding: 3px 7px;
      background: rgba(255,255,255,.18);
      border-radius: 6px;
      font-size: 11px;
    }


    /* ============================================================
       ROLE
    ============================================================ */

    .role-panel {
      background: white;
      border: 1px solid #e5eaf1;
      border-radius: 15px;
      min-height: 76px;
      padding: 15px 18px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 20px;
      box-shadow: 0 2px 8px rgba(15, 23, 42, .025);
    }

    .role-left {
      display: flex;
      align-items: center;
      gap: 13px;
    }

    .role-icon {
      width: 43px;
      height: 43px;
      border-radius: 11px;
      display: flex;
      align-items: center;
      justify-content: center;
      background: #eef4ff;
      color: #2563eb;
    }

    .role-icon svg {
      width: 21px;
      height: 21px;
      fill: none;
      stroke: currentColor;
      stroke-width: 1.7;
      stroke-linecap: round;
      stroke-linejoin: round;
    }

    .role-title {
      display: block;
      font-size: 13px;
      font-weight: 700;
      color: #334155;
    }

    .role-description {
      display: block;
      margin-top: 3px;
      font-size: 11px;
      color: #94a3b8;
    }

    .role-select-wrapper {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 5px 8px;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 9px;
    }

    .role-status {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: #22c55e;
      box-shadow: 0 0 0 3px #dcfce7;
    }

    .role-select-wrapper select {
      border: none;
      outline: none;
      background: transparent;
      color: #334155;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
      padding: 5px 8px;
    }


    /* ============================================================
       STATS
    ============================================================ */

    .stats-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 15px;
      margin-bottom: 20px;
    }

    .stat-card {
      background: white;
      border: 1px solid #e5eaf1;
      border-radius: 15px;
      padding: 18px;
      display: flex;
      align-items: center;
      gap: 14px;
      transition: .2s ease;
    }

    .stat-card:hover {
      transform: translateY(-2px);
      box-shadow: 0 10px 25px rgba(15, 23, 42, .06);
    }

    .stat-icon {
      flex: 0 0 46px;
      width: 46px;
      height: 46px;
      border-radius: 12px;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .stat-icon svg {
      width: 21px;
      height: 21px;
      fill: none;
      stroke: currentColor;
      stroke-width: 1.8;
      stroke-linecap: round;
      stroke-linejoin: round;
    }

    .stat-icon.blue {
      color: #2563eb;
      background: #eff6ff;
    }

    .stat-icon.red {
      color: #dc2626;
      background: #fef2f2;
    }

    .stat-icon.orange {
      color: #d97706;
      background: #fffbeb;
    }

    .stat-icon.green {
      color: #16a34a;
      background: #f0fdf4;
    }

    .stat-content {
      min-width: 0;
    }

    .stat-label {
      display: block;
      color: #64748b;
      font-size: 11px;
      font-weight: 600;
    }

    .stat-content strong {
      display: block;
      margin: 2px 0;
      color: #111827;
      font-size: 25px;
      line-height: 1;
    }

    .stat-content small {
      color: #a0aaba;
      font-size: 10px;
    }


    /* ============================================================
       FILTER CARD
    ============================================================ */

    .filter-card {
      background: white;
      border: 1px solid #e5eaf1;
      border-radius: 15px;
      margin-bottom: 20px;
      box-shadow: 0 2px 8px rgba(15, 23, 42, .025);
    }

    .filter-header {
      padding: 15px 18px;
      border-bottom: 1px solid #edf1f5;
      display: flex;
      align-items: center;
      justify-content: space-between;
    }

    .filter-header h2 {
      margin: 0;
      font-size: 14px;
      font-weight: 700;
      color: #1e293b;
    }

    .filter-header span {
      display: block;
      margin-top: 2px;
      font-size: 10px;
      color: #94a3b8;
    }

    .filter-reset {
      color: #2563eb;
      font-size: 11px;
      font-weight: 600;
      cursor: pointer;
    }

    .filter-reset:hover {
      text-decoration: underline;
    }

    .filters {
      display: flex;
      align-items: flex-end;
      gap: 22px;
      padding: 15px 18px;
      flex-wrap: wrap;
    }

    .filter-group {
      display: flex;
      flex-direction: column;
      gap: 7px;
    }

    .filter-label {
      font-size: 10px;
      color: #94a3b8;
      text-transform: uppercase;
      font-weight: 700;
      letter-spacing: .5px;
    }

    .segmented {
      display: flex;
      background: #f5f7fa;
      border-radius: 9px;
      padding: 3px;
    }

    .segmented button {
      border: none;
      background: transparent;
      padding: 7px 11px;
      border-radius: 7px;
      font-size: 11px;
      color: #64748b;
      cursor: pointer;
      transition: .2s;
    }

    .segmented button span {
      margin-left: 4px;
      color: #94a3b8;
    }

    .segmented button.active {
      background: white;
      color: #1d4ed8;
      font-weight: 700;
      box-shadow: 0 2px 5px rgba(15,23,42,.08);
    }

    .priority-filters {
      display: flex;
      gap: 5px;
    }

    .priority-filters button {
      border: 1px solid #e5e7eb;
      background: white;
      padding: 7px 10px;
      border-radius: 8px;
      font-size: 10px;
      color: #64748b;
      cursor: pointer;
      display: flex;
      align-items: center;
      gap: 6px;
      transition: .2s;
    }

    .priority-filters button:hover {
      background: #f8fafc;
    }

    .priority-filters button.active {
      font-weight: 700;
    }

    .priority-filters button.critical.active {
      color: #dc2626;
      background: #fef2f2;
      border-color: #fecaca;
    }

    .priority-filters button.high.active {
      color: #d97706;
      background: #fffbeb;
      border-color: #fde68a;
    }

    .priority-filters button.normal.active {
      color: #2563eb;
      background: #eff6ff;
      border-color: #bfdbfe;
    }

    .priority-dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
    }

    .red-dot { background: #ef4444; }
    .orange-dot { background: #f59e0b; }
    .blue-dot { background: #3b82f6; }

    .priority-filters b {
      font-size: 9px;
      font-weight: 700;
    }

    .type-filter {
      margin-left: auto;
    }

    .type-filter select {
      min-width: 170px;
      height: 34px;
      padding: 0 10px;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      background: white;
      color: #475569;
      outline: none;
      font-size: 11px;
      cursor: pointer;
    }


    /* ============================================================
       NOTIFICATIONS LIST
    ============================================================ */

    .notifications-list {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .notification-card {
      position: relative;
      display: flex;
      background: white;
      border: 1px solid #e4e9f0;
      border-radius: 14px;
      overflow: hidden;
      transition: .2s ease;
    }

    .notification-card:hover {
      transform: translateY(-1px);
      border-color: #cfd8e5;
      box-shadow: 0 9px 25px rgba(15, 23, 42, .06);
    }

    .notification-card.unread {
      background: #fbfdff;
      border-color: #c8dcfa;
    }

    .priority-line {
      width: 4px;
      flex: 0 0 4px;
    }

    .priority-line.red {
      background: #ef4444;
    }

    .priority-line.orange {
      background: #f59e0b;
    }

    .priority-line.blue {
      background: #3b82f6;
    }

    .notification-icon {
      width: 65px;
      display: flex;
      align-items: flex-start;
      justify-content: center;
      padding-top: 21px;
      flex-shrink: 0;
    }

    .notification-icon span {
      width: 39px;
      height: 39px;
      display: flex;
      align-items: center;
      justify-content: center;
      border-radius: 11px;
      background: #f1f5f9;
      font-size: 19px;
    }

    .notification-main {
      flex: 1;
      min-width: 0;
      padding: 17px 5px 17px 0;
      cursor: pointer;
    }

    .notification-header {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 15px;
    }

    .title-wrapper {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }

    .notification-header h3 {
      margin: 0;
      color: #475569;
      font-size: 13px;
      font-weight: 600;
    }

    .notification-header h3.unread-title {
      color: #172033;
      font-weight: 750;
    }

    .notification-header time {
      flex-shrink: 0;
      color: #94a3b8;
      font-size: 10px;
      white-space: nowrap;
      padding-top: 2px;
    }

    .priority-badge,
    .unread-badge {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 3px 7px;
      border-radius: 6px;
      font-size: 8px;
      font-weight: 750;
      letter-spacing: .4px;
    }

    .mini-dot {
      width: 5px;
      height: 5px;
      border-radius: 50%;
    }

    .critical-badge {
      color: #dc2626;
      background: #fef2f2;
    }

    .critical-badge .mini-dot {
      background: #ef4444;
    }

    .high-badge {
      color: #d97706;
      background: #fffbeb;
    }

    .high-badge .mini-dot {
      background: #f59e0b;
    }

    .normal-badge {
      color: #2563eb;
      background: #eff6ff;
    }

    .normal-badge .mini-dot {
      background: #3b82f6;
    }

    .unread-badge {
      color: #2563eb;
      background: #eaf2ff;
    }

    .notification-message {
      margin: 8px 0 5px;
      max-width: 95%;
      color: #64748b;
      font-size: 12px;
      line-height: 1.55;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }

    .notification-message.expanded {
      display: block;
    }

    .more-button {
      padding: 0;
      margin: 0 0 9px;
      border: none;
      background: transparent;
      color: #2563eb;
      font-size: 10px;
      font-weight: 600;
      cursor: pointer;
    }

    .more-button span {
      margin-left: 3px;
    }

    .notification-meta {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 12px;
    }

    .meta {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      color: #94a3b8;
      font-size: 9px;
      max-width: 280px;
    }

    .meta svg {
      width: 13px;
      height: 13px;
      flex-shrink: 0;
      fill: none;
      stroke: #94a3b8;
      stroke-width: 1.7;
      stroke-linecap: round;
      stroke-linejoin: round;
    }

    .meta b {
      color: #64748b;
      font-weight: 600;
    }

    .meta strong {
      font-weight: 750;
    }

    .read-meta {
      color: #16a34a;
    }

    .read-meta svg {
      stroke: #16a34a;
    }


    /* ============================================================
       ACTIONS
    ============================================================ */

    .notification-actions {
      width: 54px;
      display: flex;
      flex-direction: column;
      justify-content: center;
      align-items: center;
      gap: 6px;
      border-left: 1px solid #edf1f5;
      padding: 10px 8px;
    }

    .action-button {
      width: 31px;
      height: 31px;
      border-radius: 8px;
      border: 1px solid #e5eaf0;
      background: white;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      transition: .18s ease;
    }

    .action-button svg {
      width: 14px;
      height: 14px;
      fill: none;
      stroke: currentColor;
      stroke-width: 1.8;
      stroke-linecap: round;
      stroke-linejoin: round;
    }

    .action-button.read {
      color: #16a34a;
    }

    .action-button.read:hover {
      background: #f0fdf4;
      border-color: #86efac;
    }

    .action-button.open {
      color: #2563eb;
    }

    .action-button.open:hover {
      background: #eff6ff;
      border-color: #93c5fd;
    }

    .action-button.delete {
      color: #94a3b8;
    }

    .action-button.delete:hover {
      color: #dc2626;
      background: #fef2f2;
      border-color: #fecaca;
    }


    /* ============================================================
       EMPTY
    ============================================================ */

    .empty-state {
      background: white;
      border: 1px solid #e5eaf1;
      border-radius: 15px;
      text-align: center;
      padding: 70px 20px;
    }

    .empty-circle {
      width: 70px;
      height: 70px;
      margin: auto auto 15px;
      display: flex;
      align-items: center;
      justify-content: center;
      border-radius: 50%;
      background: #f1f5f9;
      color: #94a3b8;
    }

    .empty-circle svg {
      width: 30px;
      height: 30px;
      fill: none;
      stroke: currentColor;
      stroke-width: 1.5;
      stroke-linecap: round;
      stroke-linejoin: round;
    }

    .empty-state h3 {
      margin: 0;
      color: #334155;
      font-size: 17px;
    }

    .empty-state p {
      margin: 7px 0 18px;
      color: #94a3b8;
      font-size: 12px;
    }

    .empty-button {
      border: none;
      background: #eff6ff;
      color: #2563eb;
      border-radius: 8px;
      padding: 8px 13px;
      font-size: 11px;
      font-weight: 650;
      cursor: pointer;
    }


    /* ============================================================
       RESPONSIVE
    ============================================================ */

    @media (max-width: 1100px) {

      .stats-grid {
        grid-template-columns: repeat(2, 1fr);
      }

      .filters {
        gap: 15px;
      }

      .type-filter {
        margin-left: 0;
      }

    }


    @media (max-width: 800px) {

      .notifications-page {
        padding: 20px 15px 40px;
      }

      .page-header {
        flex-direction: column;
        align-items: flex-start;
      }

      .header-buttons {
        width: 100%;
      }

      .header-buttons .btn {
        flex: 1;
        justify-content: center;
      }

      .role-panel {
        align-items: flex-start;
        gap: 15px;
        flex-direction: column;
      }

      .role-select-wrapper {
        width: 100%;
      }

      .role-select-wrapper select {
        width: 100%;
      }

      .notification-main {
        padding-right: 10px;
      }

    }


    @media (max-width: 600px) {

      h1 {
        font-size: 22px;
      }

      .header-icon {
        width: 48px;
        height: 48px;
      }

      .stats-grid {
        grid-template-columns: 1fr;
      }

      .filters {
        flex-direction: column;
        align-items: stretch;
      }

      .filter-group {
        width: 100%;
      }

      .segmented,
      .priority-filters {
        width: 100%;
      }

      .segmented button,
      .priority-filters button {
        flex: 1;
        justify-content: center;
      }

      .type-filter select {
        width: 100%;
      }

      .notification-icon {
        width: 52px;
      }

      .notification-icon span {
        width: 34px;
        height: 34px;
        font-size: 16px;
      }

      .notification-header {
        flex-direction: column;
        gap: 5px;
      }

      .notification-meta {
        gap: 7px;
      }

      .meta {
        max-width: 100%;
      }

      .notification-actions {
        width: 45px;
      }

      .action-button {
        width: 28px;
        height: 28px;
      }

    }

  `]
})
export class NotificationsPageComponent implements OnInit, OnDestroy {

  notifications: Notification[] = [];

  compteur = {
    total: 0,
    critique: 0,
    haute: 0,
    normale: 0
  };

  notifsFiltrees: Notification[] = [];

  filtreStatut = 'TOUS';
  filtreUrgence = 'TOUTES';
  filtreType = 'TOUS';

  notifExpanded: string | null = null;

  roleUtilisateur = 'RESPONSABLE_TARIFAIRE';

  private subs: Subscription[] = [];

  constructor(
    private notifService: NotificationService
  ) {}

  ngOnInit(): void {

    const roleStocke =
      localStorage.getItem('userRole') || '';

    this.roleUtilisateur =
      this.mapperRole(roleStocke);

    this.charger();
  }

  ngOnDestroy(): void {
    this.subs.forEach(s => s.unsubscribe());
  }


  // ============================================================
  // CHARGEMENT
  // ============================================================

  private charger(): void {

    this.notifService.initialiser(
      this.roleUtilisateur
    );

    this.subs.forEach(s => s.unsubscribe());

    this.subs = [];

    this.subs.push(

      this.notifService.notifications
        .subscribe(n => {

          this.notifications = n;

          this.appliquerFiltres();

        }),

      this.notifService.compteur
        .subscribe(c => {

          this.compteur = c;

        })

    );
  }


  onRoleChange(): void {

    localStorage.setItem(
      'userRole',
      this.roleUtilisateur
    );

    this.charger();
  }


  // ============================================================
  // ROLE
  // ============================================================

  private mapperRole(role: string): string {

    const map: Record<string, string> = {

      'Responsable Tarifaire':
        'RESPONSABLE_TARIFAIRE',

      'RESPONSABLE_TARIFAIRE':
        'RESPONSABLE_TARIFAIRE',

      'Directeur':
        'DIRECTEUR',

      'DIRECTEUR':
        'DIRECTEUR',

      'Conseiller':
        'CONSEILLER_BANCAIRE',

      'CONSEILLER_BANCAIRE':
        'CONSEILLER_BANCAIRE',

      'Admin':
        'SUPER_ADMIN',

      'SUPER_ADMIN':
        'SUPER_ADMIN'
    };

    return map[role] ||
      'RESPONSABLE_TARIFAIRE';
  }


  // ============================================================
  // FILTRES
  // ============================================================

  setFiltreStatut(s: string): void {

    this.filtreStatut = s;

    this.appliquerFiltres();
  }


  setFiltreUrgence(u: string): void {

    this.filtreUrgence = u;

    this.appliquerFiltres();
  }


  appliquerFiltres(): void {

    let result =
      [...this.notifications];

    if (this.filtreStatut === 'NON_LUE') {

      result =
        result.filter(n => !n.lue);
    }

    if (this.filtreStatut === 'LUE') {

      result =
        result.filter(n => n.lue);
    }

    if (this.filtreUrgence !== 'TOUTES') {

      result =
        result.filter(
          n => n.urgence === this.filtreUrgence
        );
    }

    if (this.filtreType !== 'TOUS') {

      result =
        result.filter(
          n => n.type === this.filtreType
        );
    }

    this.notifsFiltrees = result;
  }


  // ============================================================
  // ACTIONS
  // ============================================================

  marquerLue(n: Notification): void {

    if (!n.lue) {

      this.notifService
        .marquerLue(
          n.id,
          this.roleUtilisateur
        )
        .subscribe();

    }
  }


  toutMarquerLu(): void {

    this.notifService
      .marquerToutesLues(
        this.roleUtilisateur
      )
      .subscribe();

  }


  supprimer(n: Notification): void {

    this.notifService
      .supprimer(
        n.id,
        this.roleUtilisateur
      )
      .subscribe();

  }


  actualiser(): void {

    this.notifService
      .chargerNotifications(
        this.roleUtilisateur
      );

    this.notifService
      .chargerCompteur(
        this.roleUtilisateur
      );
  }


  toggleExpand(
    id: string,
    event: Event
  ): void {

    event.stopPropagation();

    this.notifExpanded =
      this.notifExpanded === id
        ? null
        : id;
  }


  // ============================================================
  // HELPERS
  // ============================================================

  getIcone(type: string): string {

    return this.notifService
      .getIconeType(type);
  }


  formaterDate(dateStr: string): string {

    return this.notifService
      .formaterDate(dateStr);
  }


  getScoreColor(score: number): string {

    if (score < 30)
      return '#dc2626';

    if (score < 50)
      return '#d97706';

    if (score < 80)
      return '#2563eb';

    return '#16a34a';
  }


  getEmptyMessage(): string {

    if (this.filtreStatut === 'NON_LUE') {

      return 'Toutes vos notifications ont été lues.';
    }

    if (this.filtreUrgence !== 'TOUTES') {

      return `Aucune notification de niveau ${this.filtreUrgence}.`;
    }

    if (this.filtreType !== 'TOUS') {

      return 'Aucune notification de ce type.';
    }

    return 'Aucune notification pour le moment.';
  }


  trackById(
    _: number,
    n: Notification
  ): string {

    return n.id;
  }

}