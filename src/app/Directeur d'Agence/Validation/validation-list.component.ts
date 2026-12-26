import {
  Component,
  OnInit,
  ChangeDetectionStrategy,
  ChangeDetectorRef
} from '@angular/core';

import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';

import {
  ValidationService,
  TarifSoumis
} from  '../../services/validation.service';;

@Component({
  selector: 'app-validation-list',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,

  template: `
    <div class="validation-page">

      <!-- =========================================================
           BACKGROUND DECORATION
           ========================================================= -->
      <div class="background-decoration background-decoration--one"></div>
      <div class="background-decoration background-decoration--two"></div>

      <div class="page-container">

        <!-- =======================================================
             HEADER
             ======================================================= -->
        <header class="page-header">

          <div class="header-main">

            <div class="header-icon-wrapper">
              <div class="header-icon">
                <i class="ti ti-clipboard-check"></i>
              </div>

              <span class="header-pulse"></span>
            </div>

            <div class="header-content">
              <div class="breadcrumb">
                <span>Direction</span>
                <i class="ti ti-chevron-right"></i>
                <span>Validation</span>
              </div>

              <h1>
                Validation des tarifs
              </h1>

              <p>
                Examinez et validez les tarifs soumis avant leur publication.
              </p>
            </div>

          </div>

          <!-- Header right -->
          <div class="header-status">

            <div
              class="pending-badge"
              [class.pending-badge--active]="tarifs.length > 0"
            >
              <span class="status-dot"></span>

              <div class="pending-content">
                <strong>{{ tarifs.length }}</strong>
                <span>
                  {{ tarifs.length > 1 ? 'tarifs en attente' : 'tarif en attente' }}
                </span>
              </div>
            </div>

          </div>

        </header>


        <!-- =======================================================
             QUICK STATS
             ======================================================= -->
        <section
          class="stats-grid"
          *ngIf="!loading && tarifs.length > 0"
        >

          <!-- Total -->
          <div class="stat-card">

            <div class="stat-icon stat-icon--green">
              <i class="ti ti-file-check"></i>
            </div>

            <div class="stat-content">
              <span class="stat-label">À examiner</span>
              <strong>{{ tarifs.length }}</strong>
              <small>Tarifs soumis</small>
            </div>

            <div class="stat-decoration">
              <i class="ti ti-arrow-up-right"></i>
            </div>

          </div>


          <!-- Score moyen -->
          <div class="stat-card">

            <div class="stat-icon stat-icon--lime">
              <i class="ti ti-brain"></i>
            </div>

            <div class="stat-content">
              <span class="stat-label">Score IA moyen</span>

              <strong>
                {{ getAverageScore() }}
                <small class="score-unit">/100</small>
              </strong>

              <small>Analyse automatique</small>
            </div>

            <div class="stat-decoration">
              <i class="ti ti-sparkles"></i>
            </div>

          </div>


          <!-- Score élevé -->
          <div class="stat-card">

            <div class="stat-icon stat-icon--teal">
              <i class="ti ti-shield-check"></i>
            </div>

            <div class="stat-content">
              <span class="stat-label">Confiance élevée</span>

              <strong>
                {{ getHighScoreCount() }}
              </strong>

              <small>Score ≥ 75</small>
            </div>

            <div class="stat-decoration">
              <i class="ti ti-circle-check"></i>
            </div>

          </div>


          <!-- Vérification -->
          <div class="stat-card">

            <div class="stat-icon stat-icon--warning">
              <i class="ti ti-alert-triangle"></i>
            </div>

            <div class="stat-content">
              <span class="stat-label">À vérifier</span>

              <strong>
                {{ getVerificationCount() }}
              </strong>

              <small>Score &lt; 75</small>
            </div>

            <div class="stat-decoration">
              <i class="ti ti-alert-circle"></i>
            </div>

          </div>

        </section>


        <!-- =======================================================
             LOADING
             ======================================================= -->
        <div
          class="loading-card"
          *ngIf="loading"
        >

          <div class="loading-animation">

            <div class="loading-ring"></div>

            <div class="loading-icon">
              <i class="ti ti-brain"></i>
            </div>

          </div>

          <div class="loading-text">
            <strong>Chargement des tarifs</strong>
            <span>
              Récupération des tarifs soumis pour validation…
            </span>
          </div>

        </div>


        <!-- =======================================================
             EMPTY STATE
             ======================================================= -->
        <div
          class="empty-card"
          *ngIf="!loading && tarifs.length === 0"
        >

          <div class="empty-illustration">

            <div class="empty-circle empty-circle--one"></div>
            <div class="empty-circle empty-circle--two"></div>

            <div class="empty-icon">
              <i class="ti ti-circle-check"></i>
            </div>

          </div>

          <h2>Aucun tarif en attente</h2>

          <p>
            Excellent ! Tous les tarifs soumis ont été examinés
            et traités.
          </p>

          <div class="empty-status">
            <i class="ti ti-check"></i>
            <span>Tout est à jour</span>
          </div>

        </div>


        <!-- =======================================================
             TABLE SECTION
             ======================================================= -->
        <section
          class="table-section"
          *ngIf="!loading && tarifs.length > 0"
        >

          <!-- Table header -->
          <div class="table-header">

            <div class="table-title">

              <div class="table-title-icon">
                <i class="ti ti-list-details"></i>
              </div>

              <div>
                <h2>Tarifs à valider</h2>

                <p>
                  Consultez les informations avant de prendre une décision.
                </p>
              </div>

            </div>

            <div class="table-info">
              <i class="ti ti-info-circle"></i>
              <span>Analyse IA disponible</span>
            </div>

          </div>


          <!-- Responsive table -->
          <div class="table-wrapper">

            <table class="validation-table">

              <thead>
                <tr>

                  <th class="col-operation">
                    <span>Opération</span>
                  </th>

                  <th>
                    <span>Catégorie</span>
                  </th>

                  <th>
                    <span>Assiette</span>
                  </th>

                  <th>
                    <span>Nouveau tarif</span>
                  </th>

                  <th>
                    <span>Score IA</span>
                  </th>

                  <th>
                    <span>Modifié par</span>
                  </th>

                  <th>
                    <span>Modification</span>
                  </th>

                  <th class="col-action">
                    <span>Action</span>
                  </th>

                </tr>
              </thead>


              <tbody>

                <tr
                  *ngFor="let t of tarifs; let i = index"
                  class="table-row"
                >

                  <!-- Operation -->
                  <td class="operation-cell">

                    <div class="operation-wrapper">

                      <div class="operation-number">
                        {{ i + 1 | number:'2.0' }}
                      </div>

                      <div class="operation-content">

                        <strong>
                          {{ t.natureOperation }}
                        </strong>

                        <span>
                          Référence tarifaire
                        </span>

                      </div>

                    </div>

                  </td>


                  <!-- Category -->
                  <td>

                    <span class="category-badge">
                      <i class="ti ti-tag"></i>
                      {{ t.categorie }}
                    </span>

                  </td>


                  <!-- Assiette -->
                  <td>

                    <div class="value-cell">
                      <span class="value-label">
                        Assiette
                      </span>

                      <strong>
                        {{ t.assiette || '—' }}
                      </strong>
                    </div>

                  </td>


                  <!-- Tarif -->
                  <td>

                    <div class="tarif-cell">

                      <div class="tarif-icon">
                        <i class="ti ti-currency-dollar"></i>
                      </div>

                      <div>
                        <span>Nouveau</span>
                        <strong>{{ t.tarif }}</strong>
                      </div>

                    </div>

                  </td>


                  <!-- Score IA -->
                  <td>

                    <div
                      class="score-container"
                      [ngClass]="getScoreClass(t.scoreIA)"
                    >

                      <div class="score-icon">
                        <i class="ti ti-brain"></i>
                      </div>

                      <div class="score-content">

                        <strong>
                          {{ t.scoreIA }}
                          <small>/100</small>
                        </strong>

                        <span>
                          {{ getScoreLabel(t.scoreIA) }}
                        </span>

                      </div>

                    </div>

                  </td>


                  <!-- User -->
                  <td>

                    <div class="user-cell">

                      <div class="user-avatar">
                        <i class="ti ti-user"></i>
                      </div>

                      <div class="user-content">

                        <strong>
                          {{ t.modifiePar || 'Utilisateur' }}
                        </strong>

                        <span>
                          Éditeur
                        </span>

                      </div>

                    </div>

                  </td>


                  <!-- Date -->
                  <td>

                    <div class="date-cell">

                      <i class="ti ti-calendar-event"></i>

                      <div>
                        <strong>
                          {{ t.dateModification | date:'dd/MM/yyyy' }}
                        </strong>

                        <span>
                          {{ t.dateModification | date:'HH:mm' }}
                        </span>
                      </div>

                    </div>

                  </td>


                  <!-- Action -->
                  <td>

                    <a
                      [routerLink]="['/directeur/validation', t.id]"
                      class="btn-examine"
                    >

                      <span>
                        Examiner
                      </span>

                      <i class="ti ti-arrow-right"></i>

                    </a>

                  </td>

                </tr>

              </tbody>

            </table>

          </div>


          <!-- Table footer -->
          <div class="table-footer">

            <div class="footer-result">

              <i class="ti ti-database"></i>

              <span>
                {{ tarifs.length }}
                {{ tarifs.length > 1 ? 'résultats' : 'résultat' }}
              </span>

            </div>

            <div class="footer-hint">

              <i class="ti ti-shield-check"></i>

              <span>
                Les décisions sont enregistrées automatiquement
              </span>

            </div>

          </div>

        </section>

      </div>

    </div>
  `,

  styles: [`

    /* ============================================================
       ROOT
       ============================================================ */

    :host {
      display: block;
      min-height: 100%;
      font-family:
        Inter,
        "Segoe UI",
        Roboto,
        Helvetica,
        Arial,
        sans-serif;

      color: #17231f;
    }


    * {
      box-sizing: border-box;
    }


    .validation-page {
      position: relative;
      min-height: 100vh;
      overflow: hidden;

      background:
        linear-gradient(
          135deg,
          #f7faf9 0%,
          #f1f7f5 45%,
          #f8faf3 100%
        );

      padding: 30px;
    }


    .page-container {
      position: relative;
      z-index: 2;

      width: 100%;
      max-width: 1500px;

      margin: 0 auto;
    }


    /* ============================================================
       BACKGROUND
       ============================================================ */

    .background-decoration {
      position: fixed;
      pointer-events: none;
      border-radius: 50%;
      filter: blur(1px);
      opacity: .35;
      z-index: 0;
    }


    .background-decoration--one {
      width: 420px;
      height: 420px;

      top: -180px;
      right: -120px;

      background:
        radial-gradient(
          circle,
          rgba(129, 199, 188, .25) 0%,
          rgba(129, 199, 188, 0) 70%
        );
    }


    .background-decoration--two {
      width: 500px;
      height: 500px;

      bottom: -280px;
      left: -220px;

      background:
        radial-gradient(
          circle,
          rgba(210, 213, 82, .18) 0%,
          rgba(210, 213, 82, 0) 70%
        );
    }


    /* ============================================================
       HEADER
       ============================================================ */

    .page-header {
      display: flex;
      align-items: center;
      justify-content: space-between;

      gap: 30px;

      margin-bottom: 28px;

      animation: fadeDown .45s ease both;
    }


    .header-main {
      display: flex;
      align-items: center;
      gap: 18px;
    }


    .header-icon-wrapper {
      position: relative;
      flex: 0 0 auto;
    }


    .header-icon {
      width: 62px;
      height: 62px;

      display: flex;
      align-items: center;
      justify-content: center;

      border-radius: 18px;

      color: white;
      font-size: 27px;

      background:
        linear-gradient(
          135deg,
          #0b5544 0%,
          #0f6e56 48%,
          #81c7bc 100%
        );

      box-shadow:
        0 12px 30px rgba(15, 110, 86, .22),
        inset 0 1px 0 rgba(255,255,255,.25);
    }


    .header-pulse {
      position: absolute;

      width: 11px;
      height: 11px;

      right: 1px;
      top: 1px;

      border-radius: 50%;

      background: #d2d552;

      border: 2px solid #f7faf9;

      animation: pulse 2s infinite;
    }


    .header-content {
      min-width: 0;
    }


    .breadcrumb {
      display: flex;
      align-items: center;
      gap: 6px;

      margin-bottom: 4px;

      font-size: 11px;
      font-weight: 600;

      color: #73918a;

      text-transform: uppercase;
      letter-spacing: .08em;
    }


    .breadcrumb i {
      font-size: 13px;
      color: #a6bcb7;
    }


    .header-content h1 {
      margin: 0;

      color: #16352d;

      font-size: 28px;
      line-height: 1.15;
      font-weight: 800;

      letter-spacing: -.025em;
    }


    .header-content p {
      margin: 7px 0 0;

      color: #70817d;

      font-size: 13px;
      line-height: 1.5;
    }


    /* ============================================================
       PENDING BADGE
       ============================================================ */

    .pending-badge {
      display: flex;
      align-items: center;
      gap: 11px;

      padding: 10px 16px;

      border-radius: 15px;

      background: rgba(255,255,255,.75);

      border: 1px solid rgba(15,110,86,.08);

      box-shadow:
        0 8px 25px rgba(25, 70, 58, .06);

      backdrop-filter: blur(12px);
    }


    .status-dot {
      width: 10px;
      height: 10px;

      border-radius: 50%;

      background: #a7b7b3;
    }


    .pending-badge--active .status-dot {
      background: #d2d552;

      box-shadow:
        0 0 0 5px rgba(210,213,82,.14);

      animation: pulse 2s infinite;
    }


    .pending-content {
      display: flex;
      flex-direction: column;
      gap: 1px;
    }


    .pending-content strong {
      color: #173d33;

      font-size: 16px;
      line-height: 1;
    }


    .pending-content span {
      color: #788b86;

      font-size: 11px;
      font-weight: 500;
    }


    /* ============================================================
       STATS
       ============================================================ */

    .stats-grid {
      display: grid;

      grid-template-columns:
        repeat(4, minmax(0, 1fr));

      gap: 16px;

      margin-bottom: 22px;

      animation: fadeUp .5s .05s ease both;
    }


    .stat-card {
      position: relative;
      overflow: hidden;

      display: flex;
      align-items: center;

      min-height: 116px;

      padding: 18px;

      border-radius: 18px;

      background: rgba(255,255,255,.88);

      border: 1px solid rgba(19, 79, 63, .07);

      box-shadow:
        0 8px 30px rgba(20, 65, 53, .055);

      transition:
        transform .25s ease,
        box-shadow .25s ease;
    }


    .stat-card:hover {
      transform: translateY(-3px);

      box-shadow:
        0 15px 35px rgba(20, 65, 53, .10);
    }


    .stat-icon {
      width: 46px;
      height: 46px;

      flex: 0 0 46px;

      display: flex;
      align-items: center;
      justify-content: center;

      margin-right: 14px;

      border-radius: 14px;

      font-size: 20px;
    }


    .stat-icon--green {
      color: #0f6e56;
      background: #e6f5f0;
    }


    .stat-icon--lime {
      color: #68700d;
      background: #f2f3d5;
    }


    .stat-icon--teal {
      color: #287e73;
      background: #e4f3f0;
    }


    .stat-icon--warning {
      color: #8a7110;
      background: #faf5d9;
    }


    .stat-content {
      display: flex;
      flex-direction: column;
      min-width: 0;
    }


    .stat-label {
      color: #758681;

      font-size: 11px;
      font-weight: 600;

      margin-bottom: 5px;
    }


    .stat-content > strong {
      color: #173c33;

      font-size: 25px;
      line-height: 1;

      letter-spacing: -.03em;
    }


    .stat-content small {
      margin-top: 5px;

      color: #9aa9a5;

      font-size: 10px;
      font-weight: 500;
    }


    .score-unit {
      font-size: 12px !important;
      color: #91a09c !important;
    }


    .stat-decoration {
      position: absolute;

      right: -10px;
      bottom: -15px;

      font-size: 65px;

      color: rgba(15,110,86,.035);

      transform: rotate(-12deg);
    }


    /* ============================================================
       LOADING
       ============================================================ */

    .loading-card {
      min-height: 300px;

      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;

      gap: 18px;

      border-radius: 22px;

      background: rgba(255,255,255,.9);

      border: 1px solid rgba(15,110,86,.07);

      box-shadow:
        0 10px 35px rgba(25,70,58,.06);

      animation: fadeUp .4s ease both;
    }


    .loading-animation {
      position: relative;

      width: 70px;
      height: 70px;

      display: flex;
      align-items: center;
      justify-content: center;
    }


    .loading-ring {
      position: absolute;

      inset: 0;

      border-radius: 50%;

      border: 3px solid #e4efec;

      border-top-color: #0f6e56;
      border-right-color: #81c7bc;

      animation: spin .9s linear infinite;
    }


    .loading-icon {
      width: 42px;
      height: 42px;

      display: flex;
      align-items: center;
      justify-content: center;

      border-radius: 50%;

      color: #0f6e56;
      background: #eef8f5;

      font-size: 19px;
    }


    .loading-text {
      display: flex;
      flex-direction: column;

      align-items: center;

      gap: 5px;
    }


    .loading-text strong {
      color: #24463e;
      font-size: 14px;
    }


    .loading-text span {
      color: #8b9b97;
      font-size: 12px;
    }


    /* ============================================================
       EMPTY
       ============================================================ */

    .empty-card {
      min-height: 400px;

      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;

      padding: 50px 25px;

      text-align: center;

      border-radius: 22px;

      background: rgba(255,255,255,.9);

      border: 1px solid rgba(15,110,86,.07);

      box-shadow:
        0 10px 35px rgba(25,70,58,.06);

      animation: fadeUp .45s ease both;
    }


    .empty-illustration {
      position: relative;

      width: 100px;
      height: 100px;

      display: flex;
      align-items: center;
      justify-content: center;

      margin-bottom: 20px;
    }


    .empty-circle {
      position: absolute;

      border-radius: 50%;
    }


    .empty-circle--one {
      width: 100px;
      height: 100px;

      background: #eaf7f3;
    }


    .empty-circle--two {
      width: 75px;
      height: 75px;

      background: #f4f8df;
    }


    .empty-icon {
      position: relative;
      z-index: 2;

      width: 52px;
      height: 52px;

      display: flex;
      align-items: center;
      justify-content: center;

      border-radius: 50%;

      color: #0f6e56;

      background: white;

      font-size: 28px;

      box-shadow:
        0 8px 25px rgba(15,110,86,.12);
    }


    .empty-card h2 {
      margin: 0 0 8px;

      color: #28453e;

      font-size: 18px;
      font-weight: 750;
    }


    .empty-card > p {
      max-width: 450px;

      margin: 0;

      color: #84948f;

      font-size: 13px;
      line-height: 1.6;
    }


    .empty-status {
      display: inline-flex;
      align-items: center;
      gap: 7px;

      margin-top: 20px;

      padding: 7px 13px;

      border-radius: 20px;

      color: #287763;

      background: #edf8f4;

      font-size: 11px;
      font-weight: 600;
    }


    /* ============================================================
       TABLE SECTION
       ============================================================ */

    .table-section {
      overflow: hidden;

      border-radius: 22px;

      background: rgba(255,255,255,.94);

      border: 1px solid rgba(15,110,86,.07);

      box-shadow:
        0 12px 40px rgba(25,70,58,.07);

      animation: fadeUp .55s .08s ease both;
    }


    .table-header {
      display: flex;
      align-items: center;
      justify-content: space-between;

      gap: 20px;

      padding: 21px 23px;

      border-bottom: 1px solid #edf2f0;
    }


    .table-title {
      display: flex;
      align-items: center;
      gap: 12px;
    }


    .table-title-icon {
      width: 42px;
      height: 42px;

      display: flex;
      align-items: center;
      justify-content: center;

      border-radius: 12px;

      color: #0f6e56;

      background: #eaf6f2;

      font-size: 19px;
    }


    .table-title h2 {
      margin: 0;

      color: #1d4037;

      font-size: 15px;
      font-weight: 750;
    }


    .table-title p {
      margin: 3px 0 0;

      color: #91a09c;

      font-size: 11px;
    }


    .table-info {
      display: flex;
      align-items: center;
      gap: 7px;

      padding: 7px 11px;

      border-radius: 9px;

      color: #397b6b;

      background: #f1f9f6;

      font-size: 10.5px;
      font-weight: 600;
    }


    .table-info i {
      font-size: 14px;
    }


    /* ============================================================
       TABLE
       ============================================================ */

    .table-wrapper {
      width: 100%;
      overflow-x: auto;
    }


    .validation-table {
      width: 100%;
      min-width: 1180px;

      border-collapse: separate;
      border-spacing: 0;
    }


    .validation-table thead {
      background: #f8fbfa;
    }


    .validation-table th {
      padding: 13px 15px;

      text-align: left;

      color: #84958f;

      font-size: 9.5px;
      font-weight: 750;

      text-transform: uppercase;
      letter-spacing: .07em;

      white-space: nowrap;

      border-bottom: 1px solid #edf2f0;
    }


    .validation-table th:first-child {
      padding-left: 22px;
    }


    .validation-table th:last-child {
      padding-right: 22px;
    }


    .table-row {
      background: white;

      transition:
        background .2s ease,
        transform .2s ease;
    }


    .table-row:hover {
      background: #fbfdfc;
    }


    .validation-table td {
      padding: 16px 15px;

      color: #40514c;

      font-size: 12px;

      vertical-align: middle;

      border-bottom: 1px solid #f0f3f2;
    }


    .validation-table tbody tr:last-child td {
      border-bottom: none;
    }


    .validation-table td:first-child {
      padding-left: 22px;
    }


    .validation-table td:last-child {
      padding-right: 22px;
    }


    /* ============================================================
       OPERATION
       ============================================================ */

    .operation-wrapper {
      display: flex;
      align-items: center;
      gap: 11px;

      min-width: 200px;
    }


    .operation-number {
      width: 32px;
      height: 32px;

      flex: 0 0 32px;

      display: flex;
      align-items: center;
      justify-content: center;

      border-radius: 9px;

      color: #0f6e56;

      background: #edf7f4;

      font-size: 10px;
      font-weight: 750;
    }


    .operation-content {
      display: flex;
      flex-direction: column;

      min-width: 0;
      gap: 3px;
    }


    .operation-content strong {
      max-width: 220px;

      overflow: hidden;

      color: #253f38;

      font-size: 12px;
      font-weight: 700;

      text-overflow: ellipsis;
      white-space: nowrap;
    }


    .operation-content span {
      color: #a0ada9;
      font-size: 9.5px;
    }


    /* ============================================================
       CATEGORY
       ============================================================ */

    .category-badge {
      display: inline-flex;
      align-items: center;
      gap: 6px;

      padding: 6px 9px;

      border-radius: 8px;

      color: #56720f;

      background: #f4f6df;

      border: 1px solid #ebedca;

      font-size: 10px;
      font-weight: 650;

      white-space: nowrap;
    }


    .category-badge i {
      font-size: 12px;
    }


    /* ============================================================
       VALUES
       ============================================================ */

    .value-cell {
      display: flex;
      flex-direction: column;
      gap: 3px;
    }


    .value-label {
      color: #a2afab;

      font-size: 9px;
      font-weight: 500;
    }


    .value-cell strong {
      max-width: 150px;

      overflow: hidden;

      color: #465852;

      font-size: 11px;
      font-weight: 600;

      text-overflow: ellipsis;
      white-space: nowrap;
    }


    /* ============================================================
       TARIF
       ============================================================ */

    .tarif-cell {
      display: flex;
      align-items: center;
      gap: 9px;
    }


    .tarif-icon {
      width: 30px;
      height: 30px;

      display: flex;
      align-items: center;
      justify-content: center;

      border-radius: 8px;

      color: #0f6e56;

      background: #eaf7f3;

      font-size: 14px;
    }


    .tarif-cell > div:last-child {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }


    .tarif-cell span {
      color: #9aa8a4;
      font-size: 9px;
    }


    .tarif-cell strong {
      color: #0f6e56;

      font-size: 12px;
      font-weight: 750;
    }


    /* ============================================================
       SCORE
       ============================================================ */

    .score-container {
      display: inline-flex;
      align-items: center;
      gap: 8px;

      min-width: 100px;

      padding: 7px 9px;

      border-radius: 10px;
    }


    .score-icon {
      width: 25px;
      height: 25px;

      display: flex;
      align-items: center;
      justify-content: center;

      border-radius: 7px;

      font-size: 12px;
    }


    .score-content {
      display: flex;
      flex-direction: column;
      gap: 1px;
    }


    .score-content strong {
      font-size: 11px;
      line-height: 1;
    }


    .score-content strong small {
      font-size: 8px;
      opacity: .7;
    }


    .score-content span {
      font-size: 8px;
      font-weight: 600;
    }


    .score-high {
      color: #27765e;

      background: #edf8f3;

      border: 1px solid #dcefe8;
    }


    .score-high .score-icon {
      background: #dff2eb;
    }


    .score-med {
      color: #817010;

      background: #faf8e6;

      border: 1px solid #efebc8;
    }


    .score-med .score-icon {
      background: #f2efcf;
    }


    .score-low {
      color: #a04b3e;

      background: #fcf0ee;

      border: 1px solid #f5ddda;
    }


    .score-low .score-icon {
      background: #f8e4e1;
    }


    /* ============================================================
       USER
       ============================================================ */

    .user-cell {
      display: flex;
      align-items: center;
      gap: 8px;
    }


    .user-avatar {
      width: 31px;
      height: 31px;

      flex: 0 0 31px;

      display: flex;
      align-items: center;
      justify-content: center;

      border-radius: 9px;

      color: #48766c;

      background: #edf5f3;

      font-size: 13px;
    }


    .user-content {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }


    .user-content strong {
      max-width: 105px;

      overflow: hidden;

      color: #465852;

      font-size: 10.5px;
      font-weight: 650;

      text-overflow: ellipsis;
      white-space: nowrap;
    }


    .user-content span {
      color: #a2afab;
      font-size: 8.5px;
    }


    /* ============================================================
       DATE
       ============================================================ */

    .date-cell {
      display: flex;
      align-items: center;
      gap: 7px;
    }


    .date-cell > i {
      color: #81a79e;
      font-size: 15px;
    }


    .date-cell > div {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }


    .date-cell strong {
      color: #586963;

      font-size: 10px;
      font-weight: 650;
    }


    .date-cell span {
      color: #a4b0ad;

      font-size: 9px;
    }


    /* ============================================================
       ACTION
       ============================================================ */

    .btn-examine {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 7px;

      min-width: 104px;

      padding: 8px 12px;

      color: white;

      background:
        linear-gradient(
          135deg,
          #0f6e56,
          #187e66
        );

      border-radius: 9px;

      font-size: 10.5px;
      font-weight: 650;

      text-decoration: none;

      box-shadow:
        0 5px 14px rgba(15,110,86,.15);

      transition:
        transform .2s ease,
        box-shadow .2s ease,
        background .2s ease;
    }


    .btn-examine i {
      font-size: 13px;

      transition:
        transform .2s ease;
    }


    .btn-examine:hover {
      color: white;

      background:
        linear-gradient(
          135deg,
          #0b5946,
          #126d58
        );

      transform: translateY(-2px);

      box-shadow:
        0 8px 20px rgba(15,110,86,.23);
    }


    .btn-examine:hover i {
      transform: translateX(3px);
    }


    /* ============================================================
       FOOTER
       ============================================================ */

    .table-footer {
      display: flex;
      align-items: center;
      justify-content: space-between;

      padding: 12px 22px;

      background: #fbfcfc;

      border-top: 1px solid #edf2f0;
    }


    .footer-result,
    .footer-hint {
      display: flex;
      align-items: center;
      gap: 7px;

      color: #899994;

      font-size: 9.5px;
      font-weight: 500;
    }


    .footer-result i {
      color: #6e958b;
      font-size: 13px;
    }


    .footer-hint i {
      color: #81a79e;
      font-size: 13px;
    }


    /* ============================================================
       ANIMATIONS
       ============================================================ */

    @keyframes fadeDown {
      from {
        opacity: 0;
        transform: translateY(-12px);
      }

      to {
        opacity: 1;
        transform: translateY(0);
      }
    }


    @keyframes fadeUp {
      from {
        opacity: 0;
        transform: translateY(14px);
      }

      to {
        opacity: 1;
        transform: translateY(0);
      }
    }


    @keyframes spin {
      to {
        transform: rotate(360deg);
      }
    }


    @keyframes pulse {
      0% {
        box-shadow: 0 0 0 0 rgba(210,213,82,.4);
      }

      70% {
        box-shadow: 0 0 0 7px rgba(210,213,82,0);
      }

      100% {
        box-shadow: 0 0 0 0 rgba(210,213,82,0);
      }
    }


    /* ============================================================
       RESPONSIVE
       ============================================================ */

    @media (max-width: 1200px) {

      .stats-grid {
        grid-template-columns:
          repeat(2, minmax(0, 1fr));
      }

    }


    @media (max-width: 768px) {

      .validation-page {
        padding: 18px;
      }


      .page-header {
        align-items: flex-start;

        flex-direction: column;

        margin-bottom: 20px;
      }


      .header-content h1 {
        font-size: 23px;
      }


      .header-content p {
        font-size: 12px;
      }


      .header-status {
        width: 100%;
      }


      .pending-badge {
        width: 100%;
      }


      .stats-grid {
        grid-template-columns: 1fr;

        gap: 11px;
      }


      .stat-card {
        min-height: 95px;
      }


      .table-header {
        align-items: flex-start;

        flex-direction: column;

        padding: 17px;
      }


      .table-info {
        width: 100%;
        justify-content: center;
      }


      .table-footer {
        align-items: flex-start;

        flex-direction: column;

        gap: 8px;

        padding: 12px 17px;
      }

    }


    @media (max-width: 480px) {

      .validation-page {
        padding: 12px;
      }


      .header-main {
        align-items: flex-start;
      }


      .header-icon {
        width: 50px;
        height: 50px;

        border-radius: 14px;

        font-size: 22px;
      }


      .breadcrumb {
        font-size: 9px;
      }


      .header-content h1 {
        font-size: 20px;
      }


      .header-content p {
        display: none;
      }


      .table-section {
        border-radius: 16px;
      }


      .empty-card {
        min-height: 330px;
      }

    }

  `]
})
export class ValidationListComponent implements OnInit {

  tarifs: TarifSoumis[] = [];

  loading = true;


  constructor(
    private validationService: ValidationService,
    private cdr: ChangeDetectorRef
  ) {}


  ngOnInit(): void {

    this.loading = true;

    this.validationService.getTarifsSoumis().subscribe({

      next: (data: TarifSoumis[]) => {

        this.tarifs = data ?? [];

        this.loading = false;

        this.cdr.markForCheck();
      },

      error: (error) => {

        console.error(
          'Erreur lors du chargement des tarifs soumis :',
          error
        );

        this.tarifs = [];

        this.loading = false;

        this.cdr.markForCheck();
      }

    });

  }


  /**
   * Retourne la classe CSS correspondant au score IA.
   */
  getScoreClass(score: number): string {

    const value = Number(score) || 0;

    if (value >= 75) {
      return 'score-high';
    }

    if (value >= 50) {
      return 'score-med';
    }

    return 'score-low';
  }


  /**
   * Retourne le libellé du score.
   */
  getScoreLabel(score: number): string {

    const value = Number(score) || 0;

    if (value >= 90) {
      return 'Excellent';
    }

    if (value >= 75) {
      return 'Élevé';
    }

    if (value >= 50) {
      return 'Moyen';
    }

    return 'Faible';
  }


  /**
   * Calcule le score IA moyen.
   */
  getAverageScore(): number {

    if (!this.tarifs.length) {
      return 0;
    }

    const total = this.tarifs.reduce(
      (sum, tarif) => sum + (Number(tarif.scoreIA) || 0),
      0
    );

    return Math.round(total / this.tarifs.length);
  }


  /**
   * Nombre de tarifs avec un score élevé.
   */
  getHighScoreCount(): number {

    return this.tarifs.filter(
      tarif => (Number(tarif.scoreIA) || 0) >= 75
    ).length;
  }


  /**
   * Nombre de tarifs nécessitant une vérification.
   */
  getVerificationCount(): number {

    return this.tarifs.filter(
      tarif => (Number(tarif.scoreIA) || 0) < 75
    ).length;
  }

}
