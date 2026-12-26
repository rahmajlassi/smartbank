// src/app/directeur/dashboard-directeur.component.ts

import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  OnDestroy,
  OnInit
} from '@angular/core';

import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';

import {
  DashboardDirecteurService,
  DashboardStats
} from '../service/dashboard-directeur.service';

import { Subscription, interval } from 'rxjs';
import {
  startWith,
  switchMap
} from 'rxjs/operators';

@Component({
  selector: 'app-dashboard-directeur',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,

  template: `

    <main class="dashboard-page">

      <!-- =====================================================
           BACKGROUND
      ====================================================== -->

      <div class="dashboard-background">
        <div class="background-grid"></div>

        <div class="bg-circle circle-one"></div>
        <div class="bg-circle circle-two"></div>
        <div class="bg-circle circle-three"></div>

        <div class="background-glow glow-one"></div>
        <div class="background-glow glow-two"></div>
      </div>


      <!-- =====================================================
           MAIN CONTAINER
      ====================================================== -->

      <div class="dashboard-container">


        <!-- ===================================================
             HEADER
        ==================================================== -->

        <header class="dashboard-header">

          <div class="header-main">

            <div class="header-brand">

              <div class="brand-icon-wrapper">

                <div class="brand-icon">
                  <i class="ti ti-layout-dashboard"></i>
                </div>

                <span class="brand-status"></span>

              </div>


              <div class="header-copy">

                <div class="header-eyebrow">

                  <span class="eyebrow-bar"></span>

                  <span>ESPACE DIRECTION</span>

                  <span class="eyebrow-dot"></span>

                </div>

                <h1>
                  Tableau de bord
                </h1>

                <p>
                  Pilotez et supervisez l'activité tarifaire de votre agence.
                </p>

              </div>

            </div>

          </div>


          

            

              

              

                

                

                

              

         

           


          

        </header>


        <!-- ===================================================
             LOADING
        ==================================================== -->

        <section
          class="loading-section"
          *ngIf="loading && !stats"
        >

          <div class="loading-card">

            <div class="loader-wrapper">

              <div class="loader-ring"></div>

              <div class="loader-center">
                <i class="ti ti-chart-dots"></i>
              </div>

            </div>

            <h2>
              Chargement du tableau de bord
            </h2>

            <p>
              Récupération des dernières données...
            </p>

          </div>

        </section>


        <!-- ===================================================
             DASHBOARD
        ==================================================== -->

        <ng-container *ngIf="stats">


          <!-- =================================================
               KPI SECTION
          ================================================== -->

          <section class="kpi-grid">


            <!-- TOTAL -->

            <article
              class="kpi-card kpi-green"
              style="--delay: 0ms"
            >

              <div class="card-shine"></div>

              <div class="kpi-background-icon">
                <i class="ti ti-files"></i>
              </div>

              <div class="kpi-header">

                <div class="kpi-icon">
                  <i class="ti ti-files"></i>
                </div>

                <span class="kpi-tag">
                  ACTIFS
                </span>

              </div>

              <div class="kpi-body">

                <span class="kpi-label">
                  Tarifs actifs
                </span>

                <strong class="kpi-value">
                  {{ stats.total_tarifs }}
                </strong>

              </div>

              <div
                class="kpi-bottom"
                *ngIf="stats.nouveaux_ce_mois > 0"
              >

                <span class="trend positive">
                  <i class="ti ti-trending-up"></i>
                </span>

                <span>
                  <strong>+{{ stats.nouveaux_ce_mois }}</strong>
                  ce mois
                </span>

              </div>

            </article>


            <!-- ATTENTE -->

            <article
              class="kpi-card kpi-lime clickable"
              [class.has-warning]="(stats.en_attente || 0) > 0"
              routerLink="/validations"
              style="--delay: 70ms"
            >

              <div class="card-shine"></div>

              <div class="kpi-background-icon">
                <i class="ti ti-clock"></i>
              </div>

              <div class="kpi-header">

                <div class="kpi-icon">
                  <i class="ti ti-clock"></i>
                </div>

                <span class="kpi-tag">
                  ACTION
                </span>

              </div>

              <div class="kpi-body">

                <span class="kpi-label">
                  En attente
                </span>

                <strong class="kpi-value">
                  {{ stats.en_attente }}
                </strong>

              </div>

              <div class="kpi-bottom warning-text">

                <span>
                  {{
                    stats.en_attente > 0
                      ? 'À traiter maintenant'
                      : 'Aucune action requise'
                  }}
                </span>

                <i class="ti ti-arrow-right"></i>

              </div>

            </article>


            <!-- VALIDES -->

            <article
              class="kpi-card kpi-blue"
              style="--delay: 140ms"
            >

              <div class="card-shine"></div>

              <div class="kpi-background-icon">
                <i class="ti ti-circle-check"></i>
              </div>

              <div class="kpi-header">

                <div class="kpi-icon">
                  <i class="ti ti-circle-check"></i>
                </div>

                <span class="kpi-tag">
                  VALIDÉ
                </span>

              </div>

              <div class="kpi-body">

                <span class="kpi-label">
                  Validés non publiés
                </span>

                <strong class="kpi-value">
                  {{ stats.valides }}
                </strong>

              </div>

              <div class="progress-wrapper">

                <div class="progress-track">

                  <div
                    class="progress-bar"
                    [style.width.%]="getStatutPct(stats.valides)"
                  ></div>

                </div>

                <div class="progress-label">

                  <span>Progression</span>

                  <strong>
                    {{ getStatutPct(stats.valides) | number:'1.0-0' }}%
                  </strong>

                </div>

              </div>

            </article>


            <!-- PUBLIES -->

            <article
              class="kpi-card kpi-teal"
              style="--delay: 210ms"
            >

              <div class="card-shine"></div>

              <div class="kpi-background-icon">
                <i class="ti ti-world"></i>
              </div>

              <div class="kpi-header">

                <div class="kpi-icon">
                  <i class="ti ti-world"></i>
                </div>

                <span class="kpi-tag">
                  EN LIGNE
                </span>

              </div>

              <div class="kpi-body">

                <span class="kpi-label">
                  Publiés et actifs
                </span>

                <strong class="kpi-value">
                  {{ stats.publies }}
                </strong>

              </div>

              <div class="progress-wrapper">

                <div class="progress-track">

                  <div
                    class="progress-bar"
                    [style.width.%]="getStatutPct(stats.publies)"
                  ></div>

                </div>

                <div class="progress-label">

                  <span>Taux de publication</span>

                  <strong>
                    {{ getStatutPct(stats.publies) | number:'1.0-0' }}%
                  </strong>

                </div>

              </div>

            </article>


            <!-- IA -->

            <article
              class="kpi-card kpi-ai"
              [class.has-danger]="(stats.alertes_ia || 0) > 0"
              style="--delay: 280ms"
            >

              <div class="card-shine"></div>

              <div class="kpi-background-icon">
                <i class="ti ti-brain"></i>
              </div>

              <div class="kpi-header">

                <div class="kpi-icon">
                  <i class="ti ti-brain"></i>
                </div>

                <span
                  class="kpi-tag danger"
                  *ngIf="stats.alertes_ia > 0"
                >
                  ALERTE
                </span>

                <span
                  class="kpi-tag success"
                  *ngIf="stats.alertes_ia === 0"
                >
                  SÉCURISÉ
                </span>

              </div>

              <div class="kpi-body">

                <span class="kpi-label">
                  Alertes IA
                </span>

                <strong class="kpi-value">
                  {{ stats.alertes_ia }}
                </strong>

              </div>

              <div
                class="kpi-bottom"
                [class.danger-text]="stats.alertes_ia > 0"
              >

                <span
                  class="trend"
                  [class.positive]="stats.alertes_ia === 0"
                  [class.danger]="stats.alertes_ia > 0"
                >

                  <i
                    class="ti"
                    [class.ti-alert-triangle]="stats.alertes_ia > 0"
                    [class.ti-circle-check]="stats.alertes_ia === 0"
                  ></i>

                </span>

                <span>
                  {{
                    stats.alertes_ia > 0
                      ? 'Anomalies à examiner'
                      : 'Aucune anomalie détectée'
                  }}
                </span>

              </div>

            </article>


            <!-- SCORE -->

            <article
              class="kpi-card kpi-purple"
              style="--delay: 350ms"
            >

              <div class="card-shine"></div>

              <div class="kpi-background-icon">
                <i class="ti ti-chart-bar"></i>
              </div>

              <div class="kpi-header">

                <div class="kpi-icon">
                  <i class="ti ti-chart-bar"></i>
                </div>

                <span class="kpi-tag">
                  IA
                </span>

              </div>

              <div class="score-area">

                <div class="score-top">

                  <div class="score-number">

                    <strong>
                      {{ stats.score_moyen | number:'1.0-1' }}
                    </strong>

                    <span>/100</span>

                  </div>

                  <span class="score-label">
                    {{ getScoreLabel(stats.score_moyen) }}
                  </span>

                </div>

                <div class="score-track">

                  <div
                    class="score-bar"
                    [style.width.%]="stats.score_moyen"
                    [class.high]="stats.score_moyen >= 75"
                    [class.medium]="
                      stats.score_moyen >= 50 &&
                      stats.score_moyen < 75
                    "
                    [class.low]="stats.score_moyen < 50"
                  ></div>

                </div>

                <div class="score-footer">

                  <span>
                    Performance globale
                  </span>

                  <i class="ti ti-sparkles"></i>

                </div>

              </div>

            </article>

          </section>


          <!-- =================================================
               SECTION TITLE
          ================================================== -->

          <div class="section-header">

            <div class="section-title">

              <span class="section-kicker">
                ANALYSE & ACTIVITÉ
              </span>

              <h2>
                Vue opérationnelle
              </h2>

            </div>

            <div class="date-chip">

              <i class="ti ti-calendar"></i>

              <span>
                {{ today | date:'EEEE d MMMM yyyy' }}
              </span>

            </div>

          </div>


          <!-- =================================================
               ROW 1
          ================================================== -->

          <section class="content-grid">


            <!-- CATEGORIES -->

            <article class="dashboard-card">

              <div class="card-header">

                <div class="card-heading">

                  <div class="section-icon green">
                    <i class="ti ti-chart-donut"></i>
                  </div>

                  <div>

                    <span class="card-kicker">
                      DISTRIBUTION
                    </span>

                    <h3>
                      Répartition par catégorie
                    </h3>

                    <p>
                      Distribution des tarifs actifs
                    </p>

                  </div>

                </div>

                <button
                  type="button"
                  class="icon-button"
                  aria-label="Options"
                >
                  <i class="ti ti-dots"></i>
                </button>

              </div>


              <div class="card-content">

                <div
                  class="category-list"
                  *ngIf="
                    stats.par_categorie &&
                    stats.par_categorie.length > 0
                  "
                >

                  <div
                    class="category-item"
                    *ngFor="
                      let cat of stats.par_categorie;
                      let i = index
                    "
                    [style.animation-delay]="(i * 70) + 'ms'"
                  >

                    <div class="category-top">

                      <div class="category-name">

                        <span
                          class="category-dot"
                          [style.background-color]="cat.couleur"
                        ></span>

                        <span>
                          {{ cat.nom }}
                        </span>

                      </div>

                      <div class="category-count">

                        <strong>
                          {{ cat.count }}
                        </strong>

                        <span>
                          {{ cat.pourcentage | number:'1.0-0' }}%
                        </span>

                      </div>

                    </div>

                    <div class="category-progress">

                      <div
                        class="category-progress-bar"
                        [style.width.%]="cat.pourcentage"
                        [style.background-color]="cat.couleur"
                      ></div>

                    </div>

                  </div>

                </div>


                <div
                  class="empty-state"
                  *ngIf="
                    !stats.par_categorie ||
                    stats.par_categorie.length === 0
                  "
                >

                  <div class="empty-icon">
                    <i class="ti ti-chart-donut"></i>
                  </div>

                  <h4>
                    Aucune donnée
                  </h4>

                  <p>
                    Les catégories apparaîtront ici.
                  </p>

                </div>

              </div>

            </article>


            <!-- ACTIVITE -->

            <article class="dashboard-card">

              <div class="card-header">

                <div class="card-heading">

                  <div class="section-icon purple">
                    <i class="ti ti-history"></i>
                  </div>

                  <div>

                    <span class="card-kicker">
                      JOURNAL
                    </span>

                    <h3>
                      Activité récente
                    </h3>

                    <p>
                      Dernières opérations tarifaires
                    </p>

                  </div>

                </div>

                <div class="live-indicator">

                  <span></span>

                  LIVE

                </div>

              </div>


              <div class="card-content timeline-container">

                <div
                  class="timeline"
                  *ngIf="
                    stats.modifications_recentes &&
                    stats.modifications_recentes.length > 0
                  "
                >

                  <div
                    class="timeline-item"
                    *ngFor="
                      let m of stats.modifications_recentes;
                      let i = index
                    "
                    [style.animation-delay]="(i * 80) + 'ms'"
                  >

                    <div
                      class="timeline-icon"
                      [class.modification]="m.type === 'modification'"
                      [class.soumission]="m.type === 'soumission'"
                      [class.validation]="m.type === 'validation'"
                      [class.rejet]="m.type === 'rejet'"
                      [class.publication]="m.type === 'publication'"
                      [class.default]="
                        m.type !== 'modification' &&
                        m.type !== 'soumission' &&
                        m.type !== 'validation' &&
                        m.type !== 'rejet' &&
                        m.type !== 'publication'
                      "
                    >

                      <i
                        class="ti"
                        [class.ti-pencil]="m.type === 'modification'"
                        [class.ti-send]="m.type === 'soumission'"
                        [class.ti-circle-check]="m.type === 'validation'"
                        [class.ti-circle-x]="m.type === 'rejet'"
                        [class.ti-world]="m.type === 'publication'"
                        [class.ti-activity]="
                          m.type !== 'modification' &&
                          m.type !== 'soumission' &&
                          m.type !== 'validation' &&
                          m.type !== 'rejet' &&
                          m.type !== 'publication'
                        "
                      ></i>

                    </div>


                    <div class="timeline-content">

                      <div class="timeline-top">

                        <strong>
                          {{ m.natureOperation }}
                        </strong>

                        <time>
                          {{ m.dateModification | date:'dd/MM • HH:mm' }}
                        </time>

                      </div>


                      <div class="timeline-meta">

                        <span
                          class="status-badge"
                          [class.status-brouillon]="
                            m.statut.toLowerCase() === 'brouillon'
                          "
                          [class.status-attente]="
                            m.statut.toLowerCase() === 'en_attente'
                          "
                          [class.status-valide]="
                            m.statut.toLowerCase() === 'valide'
                          "
                          [class.status-publie]="
                            m.statut.toLowerCase() === 'publie'
                          "
                          [class.status-rejete]="
                            m.statut.toLowerCase() === 'rejete'
                          "
                        >
                          {{ m.statut }}
                        </span>

                        <span class="user-info">

                          <i class="ti ti-user"></i>

                          {{ m.modifiePar }}

                        </span>

                      </div>


                      <div
                        class="change-values"
                        *ngIf="m.ancienTarif"
                      >

                        <span class="old-value">
                          {{ m.ancienTarif }}
                        </span>

                        <span class="change-arrow">
                          <i class="ti ti-arrow-right"></i>
                        </span>

                        <span class="new-value">
                          {{ m.tarif }}
                        </span>

                      </div>

                    </div>

                  </div>

                </div>


                <div
                  class="empty-state"
                  *ngIf="
                    !stats.modifications_recentes ||
                    stats.modifications_recentes.length === 0
                  "
                >

                  <div class="empty-icon">
                    <i class="ti ti-inbox"></i>
                  </div>

                  <h4>
                    Aucune activité récente
                  </h4>

                  <p>
                    Les nouvelles opérations apparaîtront ici.
                  </p>

                </div>

              </div>

            </article>

          </section>


          <!-- =================================================
               ROW 2
          ================================================== -->

          <section class="content-grid">


            <!-- ETAT DES TARIFS -->

            <article class="dashboard-card">

              <div class="card-header">

                <div class="card-heading">

                  <div class="section-icon blue">
                    <i class="ti ti-activity"></i>
                  </div>

                  <div>

                    <span class="card-kicker">
                      PERFORMANCE
                    </span>

                    <h3>
                      État des tarifs
                    </h3>

                    <p>
                      Répartition par statut
                    </p>

                  </div>

                </div>

              </div>


              <div class="card-content">

                <div class="status-list">

                  <div
                    class="status-item"
                    *ngFor="
                      let item of statutItems;
                      let i = index
                    "
                    [style.animation-delay]="(i * 70) + 'ms'"
                  >

                    <div class="status-label">

                      <span
                        class="status-dot"
                        [style.background-color]="item.color"
                      ></span>

                      <span>
                        {{ item.label }}
                      </span>

                    </div>

                    <div class="status-progress">

                      <div
                        class="status-progress-bar"
                        [style.width.%]="getStatutPct(item.value)"
                        [style.background-color]="item.color"
                      ></div>

                    </div>

                    <strong>
                      {{ item.value }}
                    </strong>

                  </div>

                </div>


                <!-- TODAY -->

                <div class="today-card">

                  <div class="today-header">

                    <div class="today-title">

                      <span class="today-icon">
                        <i class="ti ti-calendar-event"></i>
                      </span>

                      <div>

                        <strong>
                          Activité aujourd'hui
                        </strong>

                        <span>
                          {{ today | date:'dd/MM/yyyy' }}
                        </span>

                      </div>

                    </div>

                  </div>


                  <div class="today-stats">

                    <div class="today-stat success">

                      <div class="today-stat-icon">
                        <i class="ti ti-check"></i>
                      </div>

                      <div>

                        <strong>
                          {{ stats.approuves_aujourd_hui }}
                        </strong>

                        <span>
                          Approuvés
                        </span>

                      </div>

                    </div>


                    <div class="today-divider"></div>


                    <div class="today-stat danger">

                      <div class="today-stat-icon">
                        <i class="ti ti-x"></i>
                      </div>

                      <div>

                        <strong>
                          {{ stats.rejetes_aujourd_hui }}
                        </strong>

                        <span>
                          Rejetés
                        </span>

                      </div>

                    </div>

                  </div>

                </div>

              </div>

            </article>


            <!-- ALERTES IA -->

            <article
              class="dashboard-card ai-card"
              [class.ai-card-alert]="stats.alertes_ia > 0"
            >

              <div class="card-header">

                <div class="card-heading">

                  <div class="section-icon red">
                    <i class="ti ti-brain"></i>
                  </div>

                  <div>

                    <span class="card-kicker">
                      INTELLIGENCE ARTIFICIELLE
                    </span>

                    <h3>
                      Alertes IA
                    </h3>

                    <p>
                      Tarifs nécessitant une vérification
                    </p>

                  </div>

                </div>


                <span
                  class="ai-count"
                  *ngIf="stats.alertes_ia > 0"
                >
                  {{ stats.alertes_ia }}
                </span>


                <span
                  class="ai-secure"
                  *ngIf="stats.alertes_ia === 0"
                >

                  <i class="ti ti-shield-check"></i>

                  Sécurisé

                </span>

              </div>


              <div class="card-content ai-content">

                <div
                  class="alert-list"
                  *ngIf="
                    stats.tarifs_alertes &&
                    stats.tarifs_alertes.length > 0
                  "
                >

                  <div
                    class="alert-item"
                    *ngFor="
                      let alert of stats.tarifs_alertes;
                      let i = index
                    "
                    [style.animation-delay]="(i * 70) + 'ms'"
                  >

                    <div
                      class="alert-score"
                      [ngClass]="{
                        'score-high': alert.scoreIA >= 75,
                        'score-medium':
                          alert.scoreIA >= 50 &&
                          alert.scoreIA < 75,
                        'score-low':
                          alert.scoreIA < 50
                      }"
                    >

                      <strong>
                        {{ alert.scoreIA | number:'1.0-0' }}
                      </strong>

                      <span>/100</span>

                    </div>


                    <div class="alert-details">

                      <strong>
                        {{ alert.natureOperation }}
                      </strong>

                      <span>
                        <i class="ti ti-tag"></i>
                        {{ alert.categorie }}
                      </span>

                    </div>


                    <div class="alert-price">

                      <span>
                        Tarif
                      </span>

                      <strong>
                        {{ alert.tarif }}
                      </strong>

                    </div>


                    <a
                      *ngIf="alert.statut === 'EN_ATTENTE'"
                      [routerLink]="[
                        '/validations',
                        alert.id
                      ]"
                      class="alert-view"
                      title="Examiner le tarif"
                    >

                      <i class="ti ti-eye"></i>

                    </a>

                  </div>

                </div>


                <!-- SECURE -->

                <div
                  class="secure-state"
                  *ngIf="
                    !stats.tarifs_alertes ||
                    stats.tarifs_alertes.length === 0
                  "
                >

                  <div class="secure-animation">

                    <div class="secure-ring ring-one"></div>
                    <div class="secure-ring ring-two"></div>

                    <div class="secure-icon">
                      <i class="ti ti-shield-check"></i>
                    </div>

                  </div>

                  <span class="secure-kicker">
                    SYSTÈME SÉCURISÉ
                  </span>

                  <h3>
                    Tout est en ordre
                  </h3>

                  <p>
                    L'intelligence artificielle n'a détecté
                    aucune anomalie dans les tarifs analysés.
                  </p>

                </div>

              </div>

            </article>

          </section>


          <!-- =================================================
               FOOTER
          ================================================== -->

          <footer class="dashboard-footer">

            <div class="footer-left">

              <span class="footer-status-dot"></span>

              <span>
                Données synchronisées automatiquement
              </span>

            </div>

            <div class="footer-right">

              <i class="ti ti-refresh"></i>

              <span>
                Actualisation toutes les 30 secondes
              </span>

            </div>

          </footer>

        </ng-container>

      </div>

    </main>
  `,

  styles: [`

    /* =========================================================
       VARIABLES
    ========================================================= */

    :host {

      --primary: #0F6E56;
      --primary-dark: #073F34;
      --primary-deep: #052F28;

      --primary-light: #81C7BC;
      --primary-soft: #E7F4F1;

      --lime: #d2d552;
      --lime-soft: #F5F5D9;

      --background: #F4F8F6;
      --background-light: #FAFCFB;

      --white: #FFFFFF;

      --text: #102C24;
      --text-dark: #173A30;
      --text-secondary: #60756D;
      --muted: #91A39C;

      --border: #DDE9E4;
      --border-light: #E9F0ED;

      --blue: #3B73C9;
      --blue-soft: #EAF1FB;

      --yellow: #B58D17;
      --yellow-soft: #FAF4DA;

      --red: #D95353;
      --red-soft: #FCEEEE;

      --purple: #7658C7;
      --purple-soft: #F0ECFA;

      display: block;
      width: 100%;

      font-family:
        Inter,
        "Segoe UI",
        Roboto,
        Helvetica,
        Arial,
        sans-serif;

      color: var(--text);

      box-sizing: border-box;
    }


    *,
    *::before,
    *::after {
      box-sizing: border-box;
    }


    /* =========================================================
       PAGE
    ========================================================= */

    .dashboard-page {

      position: relative;

      min-height: 100vh;

      padding: 30px 34px 26px;

      overflow: hidden;

      background:
        linear-gradient(
          135deg,
          #FBFDFC 0%,
          var(--background) 50%,
          #EEF6F2 100%
        );
    }


    .dashboard-container {

      position: relative;

      z-index: 5;

      width: 100%;

      max-width: 1700px;

      margin: 0 auto;
    }


    /* =========================================================
       BACKGROUND
    ========================================================= */

    .dashboard-background {

      position: absolute;

      inset: 0;

      overflow: hidden;

      pointer-events: none;

      z-index: 0;
    }


    .background-grid {

      position: absolute;

      inset: 0;

      opacity: .45;

      background-image:
        linear-gradient(
          rgba(15,110,86,.025) 1px,
          transparent 1px
        ),
        linear-gradient(
          90deg,
          rgba(15,110,86,.025) 1px,
          transparent 1px
        );

      background-size: 45px 45px;

      mask-image:
        linear-gradient(
          to bottom,
          black,
          transparent 75%
        );
    }


    .bg-circle {

      position: absolute;

      border-radius: 50%;

      filter: blur(2px);

      opacity: .75;

      animation:
        floatCircle
        12s
        ease-in-out
        infinite;
    }


    .circle-one {

      width: 500px;
      height: 500px;

      top: -340px;
      right: -100px;

      background:
        radial-gradient(
          circle,
          rgba(129,199,188,.22),
          transparent 70%
        );
    }


    .circle-two {

      width: 430px;
      height: 430px;

      bottom: -310px;
      left: -180px;

      background:
        radial-gradient(
          circle,
          rgba(210,213,82,.15),
          transparent 70%
        );

      animation-delay: -4s;
    }


    .circle-three {

      width: 300px;
      height: 300px;

      top: 42%;
      right: -220px;

      background:
        radial-gradient(
          circle,
          rgba(129,199,188,.10),
          transparent 70%
        );

      animation-delay: -8s;
    }


    .background-glow {

      position: absolute;

      width: 280px;
      height: 280px;

      border-radius: 50%;

      filter: blur(80px);

      opacity: .14;
    }


    .glow-one {

      top: 20%;
      left: 20%;

      background: var(--primary-light);
    }


    .glow-two {

      bottom: 10%;
      right: 20%;

      background: var(--lime);
    }


    @keyframes floatCircle {

      0%,
      100% {
        transform: translateY(0);
      }

      50% {
        transform: translateY(22px);
      }
    }


    /* =========================================================
       HEADER
    ========================================================= */

    .dashboard-header {

      display: flex;

      align-items: center;

      justify-content: space-between;

      gap: 30px;

      margin-bottom: 30px;

      animation:
        headerIn
        .7s
        cubic-bezier(.2,.8,.2,1)
        both;
    }


    @keyframes headerIn {

      from {
        opacity: 0;
        transform: translateY(-18px);
      }

      to {
        opacity: 1;
        transform: translateY(0);
      }
    }


    .header-main {

      min-width: 0;
    }


    .header-brand {

      display: flex;

      align-items: center;

      gap: 17px;
    }


    /* =========================================================
       BRAND ICON
    ========================================================= */

    .brand-icon-wrapper {

      position: relative;

      flex-shrink: 0;
    }


    .brand-icon {

      width: 62px;
      height: 62px;

      display: flex;

      align-items: center;
      justify-content: center;

      color: white;

      border-radius: 19px;

      background:
        linear-gradient(
          145deg,
          var(--primary),
          #21816A
        );

      box-shadow:
        0 16px 35px
        rgba(15,110,86,.20),

        inset 0 1px 0
        rgba(255,255,255,.20);

      font-size: 25px;

      transition:
        transform .3s ease,
        box-shadow .3s ease;
    }


    .brand-icon-wrapper:hover .brand-icon {

      transform:
        translateY(-4px)
        rotate(-3deg);

      box-shadow:
        0 20px 40px
        rgba(15,110,86,.27);
    }


    .brand-status {

      position: absolute;

      width: 12px;
      height: 12px;

      right: -3px;
      bottom: 2px;

      border: 2px solid var(--background);

      border-radius: 50%;

      background: var(--lime);

      box-shadow:
        0 0 0 5px
        rgba(210,213,82,.13);

      animation:
        statusPulse
        2s
        ease-in-out
        infinite;
    }


    @keyframes statusPulse {

      50% {
        box-shadow:
          0 0 0 8px
          rgba(210,213,82,0);
      }
    }


    /* =========================================================
       HEADER COPY
    ========================================================= */

    .header-copy {
      min-width: 0;
    }


    .header-eyebrow {

      display: flex;

      align-items: center;

      gap: 8px;

      margin-bottom: 7px;

      color: var(--primary);

      font-size: 9px;

      font-weight: 850;

      letter-spacing: 1.8px;
    }


    .eyebrow-bar {

      width: 20px;
      height: 2px;

      border-radius: 10px;

      background: var(--lime);
    }


    .eyebrow-dot {

      width: 5px;
      height: 5px;

      border-radius: 50%;

      background: var(--primary-light);
    }


    .header-copy h1 {

      margin: 0;

      color: var(--text);

      font-size: 30px;

      line-height: 1.1;

      font-weight: 850;

      letter-spacing: -1px;
    }


    .header-copy p {

      margin: 7px 0 0;

      color: var(--text-secondary);

      font-size: 12px;

      line-height: 1.5;
    }


    /* =========================================================
       HEADER ACTIONS
    ========================================================= */

    .header-actions {

      display: flex;

      align-items: center;

      gap: 10px;

      flex-shrink: 0;
    }


    /* =========================================================
       SYNC
    ========================================================= */

    .sync-card {

      min-height: 51px;

      display: flex;

      align-items: center;

      gap: 10px;

      padding: 7px 12px 7px 8px;

      border: 1px solid rgba(221,233,228,.95);

      border-radius: 15px;

      background:
        rgba(255,255,255,.80);

      backdrop-filter: blur(15px);

      box-shadow:
        0 7px 22px
        rgba(23,58,48,.045);
    }


    .sync-icon {

      width: 35px;
      height: 35px;

      display: flex;

      align-items: center;
      justify-content: center;

      color: var(--primary);

      border-radius: 10px;

      background: var(--primary-soft);

      font-size: 15px;
    }


    .sync-info {

      display: flex;

      flex-direction: column;

      gap: 2px;
    }


    .sync-title {

      color: var(--primary-dark);

      font-size: 9px;

      font-weight: 850;
    }


    .sync-time {

      color: var(--muted);

      font-size: 8px;
    }


    .sync-dot {

      width: 7px;
      height: 7px;

      margin-left: 2px;

      border-radius: 50%;

      background: #49A889;

      box-shadow:
        0 0 0 4px
        rgba(73,168,137,.09);

      animation:
        livePulse
        2s
        infinite;
    }


    @keyframes livePulse {

      50% {
        box-shadow:
          0 0 0 7px
          rgba(73,168,137,0);
      }
    }


    /* =========================================================
       VALIDATION BUTTON
    ========================================================= */

    .validation-button {

      min-height: 51px;

      display: flex;

      align-items: center;

      gap: 9px;

      padding: 0 13px 0 7px;

      color: white;

      text-decoration: none;

      border-radius: 15px;

      background:
        linear-gradient(
          135deg,
          var(--primary),
          #16755E
        );

      box-shadow:
        0 10px 24px
        rgba(15,110,86,.18),

        inset 0 1px 0
        rgba(255,255,255,.15);

      transition:
        transform .25s ease,
        box-shadow .25s ease;
    }


    .validation-button:hover {

      transform: translateY(-3px);

      box-shadow:
        0 16px 32px
        rgba(15,110,86,.25);
    }


    .validation-icon {

      width: 36px;
      height: 36px;

      display: flex;

      align-items: center;
      justify-content: center;

      border-radius: 10px;

      background:
        rgba(255,255,255,.13);

      font-size: 16px;
    }


    .validation-label {

      font-size: 10px;

      font-weight: 800;
    }


    .validation-count {

      min-width: 22px;
      height: 22px;

      display: flex;

      align-items: center;
      justify-content: center;

      padding: 0 6px;

      color: #55550F;

      border-radius: 7px;

      background: var(--lime);

      font-size: 9px;

      font-weight: 900;
    }


    .validation-arrow {

      margin-left: 2px;

      font-size: 13px;

      opacity: .7;
    }


    /* =========================================================
       LOADING
    ========================================================= */

    .loading-section {

      min-height: 580px;

      display: flex;

      align-items: center;

      justify-content: center;
    }


    .loading-card {

      display: flex;

      flex-direction: column;

      align-items: center;

      text-align: center;
    }


    .loader-wrapper {

      position: relative;

      width: 72px;
      height: 72px;

      display: flex;

      align-items: center;
      justify-content: center;

      margin-bottom: 18px;
    }


    .loader-ring {

      position: absolute;

      inset: 0;

      border: 2px solid var(--border);

      border-top-color: var(--primary);

      border-right-color: var(--primary-light);

      border-radius: 50%;

      animation:
        spin
        1s
        linear
        infinite;
    }


    .loader-center {

      width: 42px;
      height: 42px;

      display: flex;

      align-items: center;
      justify-content: center;

      color: var(--primary);

      border-radius: 13px;

      background: var(--primary-soft);

      font-size: 18px;
    }


    @keyframes spin {

      to {
        transform: rotate(360deg);
      }
    }


    .loading-card h2 {

      margin: 0 0 6px;

      color: var(--text);

      font-size: 14px;

      font-weight: 800;
    }


    .loading-card p {

      margin: 0;

      color: var(--muted);

      font-size: 10px;
    }


    /* =========================================================
       KPI GRID
    ========================================================= */

    .kpi-grid {

      display: grid;

      grid-template-columns:
        repeat(6, minmax(0, 1fr));

      gap: 15px;

      margin-bottom: 32px;
    }


    /* =========================================================
       KPI CARD
    ========================================================= */

    .kpi-card {

      --accent: var(--primary);
      --accent-light: var(--primary-light);
      --accent-soft: var(--primary-soft);

      position: relative;

      min-width: 0;
      min-height: 185px;

      padding: 18px;

      overflow: hidden;

      border: 1px solid var(--border);

      border-radius: 20px;

      background:
        rgba(255,255,255,.94);

      box-shadow:
        0 6px 24px
        rgba(23,58,48,.045);

      animation:
        cardIn
        .65s
        cubic-bezier(.2,.8,.2,1)
        both;

      animation-delay: var(--delay);

      transition:
        transform .28s ease,
        box-shadow .28s ease,
        border-color .28s ease;
    }


    @keyframes cardIn {

      from {
        opacity: 0;
        transform: translateY(18px);
      }

      to {
        opacity: 1;
        transform: translateY(0);
      }
    }


    .kpi-card::before {

      content: '';

      position: absolute;

      top: 0;
      left: 18px;
      right: 18px;

      height: 3px;

      border-radius:
        0 0 10px 10px;

      background: var(--accent);
    }


    .kpi-card:hover {

      transform: translateY(-5px);

      border-color:
        rgba(129,199,188,.50);

      box-shadow:
        0 17px 38px
        rgba(23,58,48,.09);
    }


    .kpi-green {

      --accent: var(--primary);
      --accent-light: var(--primary-light);
      --accent-soft: var(--primary-soft);
    }


    .kpi-lime {

      --accent: var(--yellow);
      --accent-light: var(--lime);
      --accent-soft: var(--lime-soft);
    }


    .kpi-blue {

      --accent: var(--blue);
      --accent-light: #AFC8EE;
      --accent-soft: var(--blue-soft);
    }


    .kpi-teal {

      --accent: #17816C;
      --accent-light: var(--primary-light);
      --accent-soft: var(--primary-soft);
    }


    .kpi-ai {

      --accent: var(--red);
      --accent-light: #F2AAAA;
      --accent-soft: var(--red-soft);
    }


    .kpi-purple {

      --accent: var(--purple);
      --accent-light: #C7B9EA;
      --accent-soft: var(--purple-soft);
    }


    .card-shine {

      position: absolute;

      width: 120px;
      height: 120px;

      top: -70px;
      right: -60px;

      border-radius: 50%;

      background: var(--accent-light);

      opacity: .12;

      transition:
        transform .5s ease,
        opacity .5s ease;
    }


    .kpi-card:hover .card-shine {

      transform: scale(1.35);

      opacity: .18;
    }


    .kpi-background-icon {

      position: absolute;

      right: -7px;
      bottom: -14px;

      color: var(--accent);

      opacity: .035;

      font-size: 85px;

      transform: rotate(-12deg);

      pointer-events: none;
    }


    /* =========================================================
       KPI HEADER
    ========================================================= */

    .kpi-header {

      position: relative;
      z-index: 2;

      display: flex;

      align-items: center;

      justify-content: space-between;

      margin-bottom: 24px;
    }


    .kpi-icon {

      width: 40px;
      height: 40px;

      display: flex;

      align-items: center;
      justify-content: center;

      color: var(--accent);

      border-radius: 12px;

      background:
        var(--accent-soft);

      font-size: 18px;

      transition:
        transform .25s ease;
    }


    .kpi-card:hover .kpi-icon {

      transform:
        scale(1.08)
        rotate(-4deg);
    }


    .kpi-tag {

      padding: 5px 8px;

      color: var(--accent);

      border-radius: 7px;

      background:
        var(--accent-soft);

      font-size: 7px;

      font-weight: 900;

      letter-spacing: .7px;
    }


    .kpi-tag.danger {

      color: var(--red);

      background: var(--red-soft);
    }


    .kpi-tag.success {

      color: var(--primary);

      background: var(--primary-soft);
    }


    /* =========================================================
       KPI BODY
    ========================================================= */

    .kpi-body {

      position: relative;
      z-index: 2;

      display: flex;

      flex-direction: column;

      gap: 7px;
    }


    .kpi-label {

      color: var(--text-secondary);

      font-size: 9.5px;

      font-weight: 550;
    }


    .kpi-value {

      color: var(--text);

      font-size: 31px;

      line-height: 1;

      font-weight: 900;

      letter-spacing: -1.5px;
    }


    /* =========================================================
       KPI BOTTOM
    ========================================================= */

    .kpi-bottom {

      position: relative;
      z-index: 2;

      display: flex;

      align-items: center;

      gap: 7px;

      margin-top: 17px;

      color: var(--primary);

      font-size: 8.5px;

      font-weight: 700;
    }


    .trend {

      width: 23px;
      height: 23px;

      display: flex;

      align-items: center;
      justify-content: center;

      flex-shrink: 0;

      border-radius: 7px;

      background: var(--primary-soft);

      font-size: 11px;
    }


    .trend.positive {

      color: var(--primary);

      background: var(--primary-soft);
    }


    .trend.danger {

      color: var(--red);

      background: var(--red-soft);
    }


    .warning-text {

      color: var(--yellow);
    }


    .danger-text {

      color: var(--red);
    }


    .clickable {

      cursor: pointer;
    }


    .has-warning {

      border-color:
        rgba(210,213,82,.55);

      animation:
        cardIn
        .65s
        cubic-bezier(.2,.8,.2,1)
        both,
        warningPulse
        2.8s
        ease-in-out
        1s
        infinite;
    }


    @keyframes warningPulse {

      50% {

        box-shadow:
          0 14px 35px
          rgba(210,213,82,.13);
      }
    }


    .has-danger {

      border-color:
        rgba(217,83,83,.30);
    }


    /* =========================================================
       PROGRESS
    ========================================================= */

    .progress-wrapper {

      position: relative;

      z-index: 2;

      margin-top: 17px;
    }


    .progress-track {

      height: 6px;

      overflow: hidden;

      border-radius: 20px;

      background: #EDF3F0;
    }


    .progress-bar {

      width: 0;
      height: 100%;

      border-radius: inherit;

      background:
        linear-gradient(
          90deg,
          var(--accent-light),
          var(--accent)
        );

      animation:
        progressIn
        1s
        cubic-bezier(.2,.8,.2,1)
        .45s
        both;
    }


    @keyframes progressIn {

      from {
        transform: scaleX(0);

        transform-origin: left;
      }

      to {
        transform: scaleX(1);

        transform-origin: left;
      }
    }


    .progress-label {

      display: flex;

      align-items: center;

      justify-content: space-between;

      margin-top: 7px;

      color: var(--muted);

      font-size: 7.5px;
    }


    .progress-label strong {

      color: var(--accent);

      font-size: 8px;
    }


    /* =========================================================
       SCORE
    ========================================================= */

    .score-area {

      position: relative;
      z-index: 2;
    }


    .score-top {

      display: flex;

      align-items: flex-end;

      justify-content: space-between;

      gap: 7px;
    }


    .score-number {

      display: flex;

      align-items: baseline;

      gap: 3px;
    }


    .score-number strong {

      color: var(--text);

      font-size: 30px;

      line-height: 1;

      font-weight: 900;

      letter-spacing: -1.3px;
    }


    .score-number span {

      color: var(--muted);

      font-size: 9px;

      font-weight: 650;
    }


    .score-label {

      padding: 5px 8px;

      color: var(--purple);

      border-radius: 7px;

      background: var(--purple-soft);

      font-size: 7px;

      font-weight: 850;
    }


    .score-track {

      height: 7px;

      margin-top: 17px;

      overflow: hidden;

      border-radius: 20px;

      background: #EDF3F0;
    }


    .score-bar {

      width: 0;

      height: 100%;

      border-radius: inherit;

      transition:
        width 1s
        cubic-bezier(.2,.8,.2,1);
    }


    .score-bar.high {

      background:
        linear-gradient(
          90deg,
          var(--primary-light),
          var(--primary)
        );
    }


    .score-bar.medium {

      background:
        linear-gradient(
          90deg,
          #E5DB80,
          var(--yellow)
        );
    }


    .score-bar.low {

      background:
        linear-gradient(
          90deg,
          #E99A9A,
          var(--red)
        );
    }


    .score-footer {

      display: flex;

      align-items: center;

      justify-content: space-between;

      margin-top: 7px;

      color: var(--muted);

      font-size: 7.5px;
    }


    .score-footer i {

      color: var(--purple);

      font-size: 11px;
    }


    /* =========================================================
       SECTION HEADER
    ========================================================= */

    .section-header {

      display: flex;

      align-items: flex-end;

      justify-content: space-between;

      gap: 20px;

      margin: 3px 0 16px;
    }


    .section-kicker {

      display: block;

      margin-bottom: 4px;

      color: var(--primary);

      font-size: 7px;

      font-weight: 900;

      letter-spacing: 1.5px;
    }


    .section-title h2 {

      margin: 0;

      color: var(--text);

      font-size: 17px;

      font-weight: 850;

      letter-spacing: -.4px;
    }


    .date-chip {

      display: flex;

      align-items: center;

      gap: 7px;

      padding: 8px 11px;

      color: var(--text-secondary);

      border: 1px solid var(--border);

      border-radius: 10px;

      background:
        rgba(255,255,255,.72);

      font-size: 8px;

      box-shadow:
        0 4px 14px
        rgba(23,58,48,.025);
    }


    .date-chip i {

      color: var(--primary);

      font-size: 12px;
    }


    /* =========================================================
       CONTENT GRID
    ========================================================= */

    .content-grid {

      display: grid;

      grid-template-columns:
        minmax(0,.95fr)
        minmax(0,1.05fr);

      gap: 17px;

      margin-bottom: 17px;
    }


    /* =========================================================
       DASHBOARD CARD
    ========================================================= */

    .dashboard-card {

      min-width: 0;

      overflow: hidden;

      border: 1px solid var(--border);

      border-radius: 20px;

      background:
        rgba(255,255,255,.96);

      box-shadow:
        0 6px 24px
        rgba(23,58,48,.045);

      animation:
        cardIn
        .7s
        ease
        .25s
        both;

      transition:
        box-shadow .3s ease,
        transform .3s ease;
    }


    .dashboard-card:hover {

      box-shadow:
        0 15px 35px
        rgba(23,58,48,.075);
    }


    /* =========================================================
       CARD HEADER
    ========================================================= */

    .card-header {

      min-height: 80px;

      display: flex;

      align-items: center;

      justify-content: space-between;

      gap: 15px;

      padding: 15px 20px;

      border-bottom: 1px solid var(--border-light);

      background:
        linear-gradient(
          180deg,
          #FFFFFF,
          #FAFCFB
        );
    }


    .card-heading {

      min-width: 0;

      display: flex;

      align-items: center;

      gap: 12px;
    }


    .section-icon {

      width: 40px;
      height: 40px;

      display: flex;

      align-items: center;
      justify-content: center;

      flex-shrink: 0;

      border-radius: 12px;

      font-size: 17px;
    }


    .section-icon.green {

      color: var(--primary);

      background: var(--primary-soft);
    }


    .section-icon.purple {

      color: var(--purple);

      background: var(--purple-soft);
    }


    .section-icon.blue {

      color: var(--blue);

      background: var(--blue-soft);
    }


    .section-icon.red {

      color: var(--red);

      background: var(--red-soft);
    }


    .card-kicker {

      display: block;

      margin-bottom: 3px;

      color: var(--muted);

      font-size: 6.5px;

      font-weight: 900;

      letter-spacing: 1px;
    }


    .card-heading h3 {

      margin: 0;

      overflow: hidden;

      color: var(--text);

      font-size: 12.5px;

      font-weight: 850;

      text-overflow: ellipsis;

      white-space: nowrap;
    }


    .card-heading p {

      margin: 3px 0 0;

      color: var(--muted);

      font-size: 8px;
    }


    .icon-button {

      width: 32px;
      height: 32px;

      display: flex;

      align-items: center;
      justify-content: center;

      flex-shrink: 0;

      color: var(--muted);

      border: none;

      border-radius: 9px;

      background: #F3F7F5;

      cursor: pointer;

      transition:
        transform .2s ease,
        background .2s ease,
        color .2s ease;
    }


    .icon-button:hover {

      color: var(--primary);

      background: var(--primary-soft);

      transform: rotate(90deg);
    }


    /* =========================================================
       CARD CONTENT
    ========================================================= */

    .card-content {

      padding: 21px;
    }


    /* =========================================================
       CATEGORY
    ========================================================= */

    .category-list {

      display: flex;

      flex-direction: column;

      gap: 18px;
    }


    .category-item {

      animation:
        slideLeft
        .5s
        ease
        both;
    }


    @keyframes slideLeft {

      from {
        opacity: 0;
        transform: translateX(-12px);
      }

      to {
        opacity: 1;
        transform: translateX(0);
      }
    }


    .category-top {

      display: flex;

      align-items: center;

      justify-content: space-between;

      gap: 10px;

      margin-bottom: 8px;
    }


    .category-name {

      min-width: 0;

      display: flex;

      align-items: center;

      gap: 8px;

      color: #3D534B;

      font-size: 9.5px;

      font-weight: 700;
    }


    .category-dot {

      width: 8px;
      height: 8px;

      flex-shrink: 0;

      border-radius: 50%;

      box-shadow:
        0 0 0 4px
        rgba(15,110,86,.035);
    }


    .category-count {

      display: flex;

      align-items: center;

      gap: 9px;

      flex-shrink: 0;
    }


    .category-count strong {

      color: var(--text);

      font-size: 11px;

      font-weight: 850;
    }


    .category-count span {

      min-width: 32px;

      color: var(--muted);

      font-size: 8px;

      text-align: right;
    }


    .category-progress {

      height: 7px;

      overflow: hidden;

      border-radius: 20px;

      background: #EDF3F0;
    }


    .category-progress-bar {

      width: 0;

      height: 100%;

      border-radius: inherit;

      animation:
        barIn
        1s
        cubic-bezier(.2,.8,.2,1)
        .3s
        both;
    }


    @keyframes barIn {

      from {

        transform: scaleX(0);

        transform-origin: left;
      }

      to {

        transform: scaleX(1);

        transform-origin: left;
      }
    }


    /* =========================================================
       TIMELINE
    ========================================================= */

    .timeline-container {

      max-height: 355px;

      overflow-y: auto;

      scrollbar-width: thin;

      scrollbar-color:
        #C9D9D3
        transparent;
    }


    .timeline-container::-webkit-scrollbar {

      width: 4px;
    }


    .timeline-container::-webkit-scrollbar-track {

      background: transparent;
    }


    .timeline-container::-webkit-scrollbar-thumb {

      border-radius: 10px;

      background: #C9D9D3;
    }


    .timeline {

      display: flex;

      flex-direction: column;
    }


    .timeline-item {

      position: relative;

      display: grid;

      grid-template-columns:
        38px
        minmax(0,1fr);

      gap: 11px;

      padding-bottom: 18px;

      animation:
        slideLeft
        .5s
        ease
        both;
    }


    .timeline-item:not(:last-child)::before {

      content: '';

      position: absolute;

      top: 38px;
      left: 18px;

      width: 1px;

      height: calc(100% - 18px);

      background:
        linear-gradient(
          to bottom,
          #D9E6E1,
          #EDF3F1
        );
    }


    .timeline-icon {

      position: relative;

      z-index: 2;

      width: 38px;
      height: 38px;

      display: flex;

      align-items: center;
      justify-content: center;

      border: 3px solid white;

      border-radius: 12px;

      font-size: 14px;

      box-shadow:
        0 4px 10px
        rgba(20,55,45,.07);
    }


    .timeline-icon.modification {

      color: #8E7316;

      background: var(--lime-soft);
    }


    .timeline-icon.soumission {

      color: var(--blue);

      background: var(--blue-soft);
    }


    .timeline-icon.validation {

      color: var(--primary);

      background: var(--primary-soft);
    }


    .timeline-icon.rejet {

      color: var(--red);

      background: var(--red-soft);
    }


    .timeline-icon.publication {

      color: var(--purple);

      background: var(--purple-soft);
    }


    .timeline-icon.default {

      color: var(--muted);

      background: #F1F5F3;
    }


    .timeline-content {

      min-width: 0;

      padding-top: 2px;
    }


    .timeline-top {

      display: flex;

      align-items: center;

      justify-content: space-between;

      gap: 10px;

      margin-bottom: 6px;
    }


    .timeline-top strong {

      min-width: 0;

      overflow: hidden;

      color: #294139;

      font-size: 10px;

      font-weight: 750;

      text-overflow: ellipsis;

      white-space: nowrap;
    }


    .timeline-top time {

      flex-shrink: 0;

      color: var(--muted);

      font-size: 7.5px;
    }


    .timeline-meta {

      display: flex;

      align-items: center;

      flex-wrap: wrap;

      gap: 7px;
    }


    .status-badge {

      padding: 4px 7px;

      border-radius: 6px;

      font-size: 6.5px;

      font-weight: 850;

      letter-spacing: .15px;
    }


    .status-brouillon {

      color: #687871;

      background: #F0F3F2;
    }


    .status-attente {

      color: #806715;

      background: var(--yellow-soft);
    }


    .status-valide {

      color: var(--primary);

      background: var(--primary-soft);
    }


    .status-publie {

      color: var(--blue);

      background: var(--blue-soft);
    }


    .status-rejete {

      color: var(--red);

      background: var(--red-soft);
    }


    .user-info {

      display: flex;

      align-items: center;

      gap: 4px;

      color: var(--muted);

      font-size: 7.5px;
    }


    .user-info i {

      font-size: 9px;
    }


    .change-values {

      display: flex;

      align-items: center;

      gap: 6px;

      margin-top: 8px;

      font-size: 8px;
    }


    .old-value {

      color: var(--red);

      text-decoration: line-through;
    }


    .change-arrow {

      width: 18px;
      height: 18px;

      display: flex;

      align-items: center;
      justify-content: center;

      color: var(--muted);

      border-radius: 5px;

      background: #F2F6F4;

      font-size: 9px;
    }


    .new-value {

      color: var(--primary);

      font-weight: 850;
    }


    /* =========================================================
       LIVE
    ========================================================= */

    .live-indicator {

      display: flex;

      align-items: center;

      gap: 6px;

      padding: 6px 9px;

      color: var(--primary);

      border: 1px solid rgba(129,199,188,.28);

      border-radius: 8px;

      background: var(--primary-soft);

      font-size: 6.5px;

      font-weight: 900;

      letter-spacing: .8px;
    }


    .live-indicator span {

      width: 5px;
      height: 5px;

      border-radius: 50%;

      background: var(--primary);

      animation:
        livePulse
        1.5s
        infinite;
    }


    /* =========================================================
       STATUS
    ========================================================= */

    .status-list {

      display: flex;

      flex-direction: column;

      gap: 17px;

      margin-bottom: 24px;
    }


    .status-item {

      display: grid;

      grid-template-columns:
        100px
        minmax(0,1fr)
        32px;

      align-items: center;

      gap: 11px;

      animation:
        slideLeft
        .5s
        ease
        both;
    }


    .status-label {

      display: flex;

      align-items: center;

      gap: 7px;

      color: #43564E;

      font-size: 9px;

      font-weight: 700;
    }


    .status-dot {

      width: 8px;
      height: 8px;

      flex-shrink: 0;

      border-radius: 50%;

      box-shadow:
        0 0 0 4px
        rgba(15,110,86,.025);
    }


    .status-progress {

      height: 7px;

      overflow: hidden;

      border-radius: 20px;

      background: #EDF3F0;
    }


    .status-progress-bar {

      width: 0;

      min-width: 3px;

      height: 100%;

      border-radius: inherit;

      animation:
        barIn
        1s
        ease
        .3s
        both;
    }


    .status-item > strong {

      color: var(--text);

      font-size: 10px;

      font-weight: 850;

      text-align: right;
    }


    /* =========================================================
       TODAY
    ========================================================= */

    .today-card {

      padding: 15px;

      border: 1px solid var(--border-light);

      border-radius: 14px;

      background:
        linear-gradient(
          135deg,
          #F8FBF9,
          #F2F8F5
        );
    }


    .today-header {

      padding-bottom: 11px;

      border-bottom: 1px solid #E2ECE8;
    }


    .today-title {

      display: flex;

      align-items: center;

      gap: 8px;
    }


    .today-icon {

      width: 28px;
      height: 28px;

      display: flex;

      align-items: center;
      justify-content: center;

      color: var(--primary);

      border-radius: 8px;

      background: var(--primary-soft);

      font-size: 12px;
    }


    .today-title > div {

      display: flex;

      flex-direction: column;

      gap: 3px;
    }


    .today-title strong {

      color: #50635B;

      font-size: 8.5px;

      font-weight: 800;
    }


    .today-title span {

      color: var(--muted);

      font-size: 7px;
    }


    .today-stats {

      display: grid;

      grid-template-columns:
        1fr
        1px
        1fr;

      align-items: center;

      padding-top: 13px;
    }


    .today-stat {

      display: flex;

      align-items: center;

      gap: 9px;
    }


    .today-stat:last-child {

      justify-content: flex-end;
    }


    .today-stat-icon {

      width: 31px;
      height: 31px;

      display: flex;

      align-items: center;
      justify-content: center;

      border-radius: 9px;

      font-size: 13px;
    }


    .today-stat.success .today-stat-icon {

      color: var(--primary);

      background: var(--primary-soft);
    }


    .today-stat.danger .today-stat-icon {

      color: var(--red);

      background: var(--red-soft);
    }


    .today-stat > div:last-child {

      display: flex;

      flex-direction: column;

      gap: 3px;
    }


    .today-stat strong {

      font-size: 17px;

      line-height: 1;

      font-weight: 900;
    }


    .today-stat.success strong {

      color: var(--primary);
    }


    .today-stat.danger strong {

      color: var(--red);
    }


    .today-stat span {

      color: var(--muted);

      font-size: 7.5px;
    }


    .today-divider {

      width: 1px;
      height: 34px;

      background: #DCE6E2;
    }


    /* =========================================================
       AI
    ========================================================= */

    .ai-card-alert {

      border-color:
        rgba(217,83,83,.28);
    }


    .ai-count {

      min-width: 30px;
      height: 30px;

      display: flex;

      align-items: center;
      justify-content: center;

      padding: 0 8px;

      color: white;

      border-radius: 9px;

      background:
        linear-gradient(
          135deg,
          var(--red),
          #C94141
        );

      font-size: 9px;

      font-weight: 900;

      box-shadow:
        0 7px 16px
        rgba(217,83,83,.18);

      animation:
        alertPulse
        2s
        ease-in-out
        infinite;
    }


    @keyframes alertPulse {

      50% {

        box-shadow:
          0 0 0 6px
          rgba(217,83,83,.07);
      }
    }


    .ai-secure {

      display: flex;

      align-items: center;

      gap: 5px;

      padding: 6px 9px;

      color: var(--primary);

      border-radius: 8px;

      background: var(--primary-soft);

      font-size: 6.5px;

      font-weight: 900;
    }


    .ai-content {

      max-height: 355px;

      overflow-y: auto;

      scrollbar-width: thin;

      scrollbar-color:
        #C9D9D3
        transparent;
    }


    .ai-content::-webkit-scrollbar {

      width: 4px;
    }


    .ai-content::-webkit-scrollbar-thumb {

      border-radius: 10px;

      background: #C9D9D3;
    }


    .alert-list {

      display: flex;

      flex-direction: column;
    }


    .alert-item {

      display: grid;

      grid-template-columns:
        47px
        minmax(0,1fr)
        auto
        32px;

      align-items: center;

      gap: 11px;

      padding: 10px 0;

      border-bottom: 1px solid #EDF2EF;

      animation:
        slideLeft
        .5s
        ease
        both;
    }


    .alert-item:last-child {

      border-bottom: none;
    }


    .alert-score {

      width: 45px;
      height: 45px;

      display: flex;

      flex-direction: column;

      align-items: center;
      justify-content: center;

      border-radius: 12px;

      line-height: 1;
    }


    .alert-score strong {

      font-size: 12px;

      font-weight: 900;
    }


    .alert-score span {

      margin-top: 3px;

      font-size: 6.5px;

      opacity: .65;
    }


    .score-high {

      color: var(--primary);

      background: var(--primary-soft);
    }


    .score-medium {

      color: #806815;

      background: var(--yellow-soft);
    }


    .score-low {

      color: var(--red);

      background: var(--red-soft);
    }


    .alert-details {

      min-width: 0;

      display: flex;

      flex-direction: column;

      gap: 5px;
    }


    .alert-details strong {

      overflow: hidden;

      color: #2D423A;

      font-size: 9.5px;

      font-weight: 750;

      text-overflow: ellipsis;

      white-space: nowrap;
    }


    .alert-details span {

      display: flex;

      align-items: center;

      gap: 4px;

      overflow: hidden;

      color: var(--muted);

      font-size: 7.5px;

      text-overflow: ellipsis;

      white-space: nowrap;
    }


    .alert-details span i {

      font-size: 9px;
    }


    .alert-price {

      max-width: 115px;

      display: flex;

      flex-direction: column;

      align-items: flex-end;

      gap: 3px;

      overflow: hidden;
    }


    .alert-price span {

      color: var(--muted);

      font-size: 6.5px;
    }


    .alert-price strong {

      overflow: hidden;

      color: #344940;

      font-size: 8.5px;

      font-weight: 800;

      text-overflow: ellipsis;

      white-space: nowrap;
    }


    .alert-view {

      width: 32px;
      height: 32px;

      display: flex;

      align-items: center;
      justify-content: center;

      color: var(--primary);

      border: 1px solid rgba(129,199,188,.28);

      border-radius: 9px;

      background: var(--primary-soft);

      text-decoration: none;

      transition:
        transform .2s ease,
        background .2s ease,
        color .2s ease;
    }


    .alert-view:hover {

      color: white;

      background: var(--primary);

      transform: scale(1.07);
    }


    /* =========================================================
       SECURE STATE
    ========================================================= */

    .secure-state {

      min-height: 245px;

      display: flex;

      flex-direction: column;

      align-items: center;

      justify-content: center;

      text-align: center;
    }


    .secure-animation {

      position: relative;

      width: 72px;
      height: 72px;

      display: flex;

      align-items: center;
      justify-content: center;

      margin-bottom: 11px;
    }


    .secure-ring {

      position: absolute;

      border: 1px dashed rgba(129,199,188,.45);

      border-radius: 50%;
    }


    .ring-one {

      inset: 0;

      animation:
        rotateRing
        8s
        linear
        infinite;
    }


    .ring-two {

      inset: 8px;

      border-style: solid;

      border-color:
        rgba(129,199,188,.12);

      animation:
        rotateRingReverse
        6s
        linear
        infinite;
    }


    @keyframes rotateRing {

      to {
        transform: rotate(360deg);
      }
    }


    @keyframes rotateRingReverse {

      to {
        transform: rotate(-360deg);
      }
    }


    .secure-icon {

      position: relative;
      z-index: 3;

      width: 49px;
      height: 49px;

      display: flex;

      align-items: center;
      justify-content: center;

      color: var(--primary);

      border: 1px solid rgba(129,199,188,.35);

      border-radius: 50%;

      background: var(--primary-soft);

      box-shadow:
        0 0 0 7px
        rgba(129,199,188,.05);

      font-size: 21px;

      animation:
        secureFloat
        3s
        ease-in-out
        infinite;
    }


    @keyframes secureFloat {

      50% {
        transform: translateY(-4px);
      }
    }


    .secure-kicker {

      color: var(--primary);

      font-size: 6.5px;

      font-weight: 900;

      letter-spacing: 1.2px;
    }


    .secure-state h3 {

      margin: 7px 0 5px;

      color: var(--text);

      font-size: 14px;

      font-weight: 850;
    }


    .secure-state p {

      max-width: 300px;

      margin: 0;

      color: var(--muted);

      font-size: 8.5px;

      line-height: 1.65;
    }


    /* =========================================================
       EMPTY STATE
    ========================================================= */

    .empty-state {

      min-height: 210px;

      display: flex;

      flex-direction: column;

      align-items: center;
      justify-content: center;

      text-align: center;
    }


    .empty-icon {

      width: 50px;
      height: 50px;

      display: flex;

      align-items: center;
      justify-content: center;

      margin-bottom: 8px;

      color: var(--muted);

      border-radius: 15px;

      background: #F1F5F3;

      font-size: 21px;
    }


    .empty-state h4 {

      margin: 0 0 5px;

      color: var(--text-secondary);

      font-size: 10px;

      font-weight: 800;
    }


    .empty-state p {

      max-width: 240px;

      margin: 0;

      color: var(--muted);

      font-size: 8px;

      line-height: 1.5;
    }


    /* =========================================================
       FOOTER
    ========================================================= */

    .dashboard-footer {

      display: flex;

      align-items: center;

      justify-content: space-between;

      gap: 15px;

      padding: 8px 2px 2px;

      color: var(--muted);

      font-size: 7.5px;
    }


    .footer-left,
    .footer-right {

      display: flex;

      align-items: center;

      gap: 7px;
    }


    .footer-status-dot {

      width: 7px;
      height: 7px;

      border-radius: 50%;

      background: var(--primary);

      box-shadow:
        0 0 0 4px
        rgba(15,110,86,.06);
    }


    .footer-right i {

      color: var(--primary);

      font-size: 10px;
    }


    /* =========================================================
       RESPONSIVE 1400
    ========================================================= */

    @media (max-width: 1400px) {

      .dashboard-page {

        padding: 27px 28px 24px;
      }


      .kpi-grid {

        gap: 13px;
      }


      .kpi-card {

        padding: 16px;
      }


      .kpi-value {

        font-size: 28px;
      }
    }


    /* =========================================================
       RESPONSIVE 1200
    ========================================================= */

    @media (max-width: 1200px) {

      .dashboard-page {

        padding: 24px;
      }


      .kpi-grid {

        grid-template-columns:
          repeat(3, minmax(0,1fr));
      }


      .dashboard-header {

        align-items: flex-start;
      }


      .header-actions {

        flex-direction: column;

        align-items: stretch;
      }


      .sync-card,
      .validation-button {

        width: 210px;
      }
    }


    /* =========================================================
       RESPONSIVE 1050
    ========================================================= */

    @media (max-width: 1050px) {

      .dashboard-header {

        flex-direction: column;

        align-items: stretch;
      }


      .header-actions {

        width: 100%;

        flex-direction: row;

        justify-content: flex-end;
      }


      .sync-card,
      .validation-button {

        width: auto;
      }


      .content-grid {

        grid-template-columns: 1fr;
      }
    }


    /* =========================================================
       RESPONSIVE 760
    ========================================================= */

    @media (max-width: 760px) {

      .dashboard-page {

        padding: 20px 15px;
      }


      .dashboard-header {

        margin-bottom: 24px;
      }


      .header-brand {

        align-items: flex-start;
      }


      .brand-icon {

        width: 55px;
        height: 55px;

        border-radius: 17px;

        font-size: 22px;
      }


      .header-copy h1 {

        font-size: 25px;
      }


      .header-copy p {

        font-size: 10px;
      }


      .header-actions {

        justify-content: stretch;
      }


      .sync-card {

        flex: 1;
      }


      .validation-button {

        flex: 1;

        justify-content: center;
      }


      .section-header {

        align-items: flex-start;

        flex-direction: column;
      }


      .date-chip {

        align-self: flex-start;
      }


      .kpi-grid {

        grid-template-columns:
          repeat(2, minmax(0,1fr));

        gap: 12px;
      }


      .kpi-card {

        min-height: 170px;
      }
    }


    /* =========================================================
       RESPONSIVE 560
    ========================================================= */

    @media (max-width: 560px) {

      .dashboard-page {

        padding: 17px 11px;
      }


      .header-brand {

        gap: 12px;
      }


      .brand-icon {

        width: 48px;
        height: 48px;

        border-radius: 14px;

        font-size: 20px;
      }


      .brand-status {

        width: 10px;
        height: 10px;
      }


      .header-eyebrow {

        font-size: 7px;

        letter-spacing: 1.3px;
      }


      .header-copy h1 {

        font-size: 22px;
      }


      .header-copy p {

        max-width: 310px;

        font-size: 9px;
      }


      .header-actions {

        width: 100%;
      }


      .sync-card {

        display: none;
      }


      .validation-button {

        width: 100%;
      }


      .kpi-grid {

        grid-template-columns: 1fr;
      }


      .kpi-card {

        min-height: 155px;
      }


      .kpi-value {

        font-size: 29px;
      }


      .card-header {

        min-height: 72px;

        padding: 13px 14px;
      }


      .card-content {

        padding: 16px 14px;
      }


      .section-icon {

        width: 36px;
        height: 36px;

        border-radius: 10px;

        font-size: 15px;
      }


      .card-heading h3 {

        font-size: 11px;
      }


      .card-heading p {

        font-size: 7.5px;
      }


      .status-item {

        grid-template-columns:
          85px
          minmax(0,1fr)
          27px;

        gap: 8px;
      }


      .status-label {

        font-size: 8px;
      }


      .alert-item {

        grid-template-columns:
          44px
          minmax(0,1fr)
          32px;
      }


      .alert-price {

        display: none;
      }


      .dashboard-footer {

        align-items: flex-start;

        flex-direction: column;

        gap: 8px;
      }
    }


    /* =========================================================
       RESPONSIVE 400
    ========================================================= */

    @media (max-width: 400px) {

      .dashboard-page {

        padding: 14px 9px;
      }


      .header-copy h1 {

        font-size: 20px;
      }


      .header-copy p {

        font-size: 8.5px;
      }


      .header-eyebrow {

        font-size: 6.5px;
      }


      .kpi-card {

        padding: 15px;
      }


      .kpi-value,
      .score-number strong {

        font-size: 27px;
      }


      .today-stats {

        grid-template-columns: 1fr;

        gap: 12px;
      }


      .today-stat:last-child {

        justify-content: flex-start;
      }


      .today-divider {

        display: none;
      }


      .timeline-item {

        grid-template-columns:
          34px
          minmax(0,1fr);

        gap: 9px;
      }


      .timeline-icon {

        width: 34px;
        height: 34px;
      }


      .timeline-item:not(:last-child)::before {

        left: 16px;

        top: 34px;
      }
    }


    /* =========================================================
       ACCESSIBILITY
    ========================================================= */

    @media (prefers-reduced-motion: reduce) {

      *,
      *::before,
      *::after {

        animation-duration: .01ms !important;

        animation-iteration-count: 1 !important;

        transition-duration: .01ms !important;

        scroll-behavior: auto !important;
      }
    }

  `]
})
export class DashboardDirecteurComponent
  implements OnInit, OnDestroy {


  /* =========================================================
     DATA
  ========================================================= */

  stats: DashboardStats | null = null;

  loading = true;

  lastUpdate: Date | null = null;

  today = new Date();

  private sub?: Subscription;


  /* =========================================================
     STATUS
  ========================================================= */

  statutItems: {
    label: string;
    value: number;
    color: string;
  }[] = [];


  /* =========================================================
     CONSTRUCTOR
  ========================================================= */

  constructor(
    private svc: DashboardDirecteurService,
    private cdr: ChangeDetectorRef
  ) {}


  /* =========================================================
     INIT
  ========================================================= */

  ngOnInit(): void {

    this.sub = interval(30000)
      .pipe(
        startWith(0),
        switchMap(() =>
          this.svc.getDashboardStats()
        )
      )
      .subscribe({

        next: (data: DashboardStats) => {

          this.stats = data;

          this.loading = false;

          this.lastUpdate = new Date();

          this.buildStatutItems(data);

          this.cdr.markForCheck();
        },

        error: (error) => {

          console.error(
            'Erreur chargement dashboard :',
            error
          );

          this.loading = false;

          this.cdr.markForCheck();
        }

      });
  }


  /* =========================================================
     DESTROY
  ========================================================= */

  ngOnDestroy(): void {

    this.sub?.unsubscribe();
  }


  /* =========================================================
     BUILD STATUS
  ========================================================= */

  private buildStatutItems(
    stats: DashboardStats
  ): void {

    this.statutItems = [

      {
        label: 'Brouillon',
        value: stats.brouillon,
        color: '#94a3b8'
      },

      {
        label: 'En attente',
        value: stats.en_attente,
        color: '#d2b52d'
      },

      {
        label: 'Validé',
        value: stats.valides,
        color: '#3b73c9'
      },

      {
        label: 'Publié',
        value: stats.publies,
        color: '#0F6E56'
      },

      {
        label: 'Rejeté',
        value: stats.rejetes,
        color: '#d95353'
      }

    ];
  }


  /* =========================================================
     STATUS PERCENTAGE
  ========================================================= */

  getStatutPct(
    value: number
  ): number {

    const total =
      this.stats?.total_tarifs || 1;

    if (value <= 0) {
      return 0;
    }

    return Math.min(
      100,
      (value / total) * 100
    );
  }


  /* =========================================================
     SCORE CLASS
  ========================================================= */

  getScoreClass(
    score: number
  ): string {

    if (score >= 75) {
      return 'score-high';
    }

    if (score >= 50) {
      return 'score-medium';
    }

    return 'score-low';
  }


  /* =========================================================
     SCORE LABEL
  ========================================================= */

  getScoreLabel(
    score: number
  ): string {

    if (score >= 85) {
      return 'Excellent';
    }

    if (score >= 75) {
      return 'Très bon';
    }

    if (score >= 60) {
      return 'Correct';
    }

    if (score >= 50) {
      return 'À surveiller';
    }

    return 'Critique';
  }

}