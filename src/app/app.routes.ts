import { Routes } from '@angular/router';
import { SignInComponent } from './sign-in/sign-in.component';
import { DashboardComponent } from './dashboard/dashboard.component';

import { LayoutResponsableComponent } from './layout/layout-responsable.component';

import { LayoutDirecteurComponent } from './Directeur d\'Agence/layout-directeur/layout-directeur.component';

import { LayoutConseillerComponent } from './conseiller/layout-conseiller/layout-conseiller.component';

import { LayoutAuditeurComponent } from './auditeur/layout-auditeur/layout-auditeur.component';

import { LayoutSuperAdminComponent } from './SuperAdmin/layout-super-admin/layout-super-admin.component';

import { TarifListComponent } from './Tarif/tarif-list.component';
import { TarifEditComponent } from './Tarif/tarif-edit.component';
import { ChatbotComponent } from './chatbot/Chatbot.component';
import { TarifHistoriqueComponent } from './Tarif/tarif-historique.component';
import { NotificationsPageComponent } from './Tarif/notifications-page.component';
import { SimulateurComponent } from './conseiller/simulateur/simulateur.component';

import { ValidationListComponent } from "./Directeur d'Agence/Validation/validation-list.component";
import { ValidationDetailComponent } from "./Directeur d'Agence/Validation/validation-detail.component";
import { DashboardDirecteurComponent } from "./Directeur d'Agence/dashboard/dashboard-directeur.component";
import { DirecteurAlertesComponent } from "./Directeur d'Agence/directeur-alertes/directeur-alertes.component";
import { PrevisionRevenusComponent } from "./Directeur d'Agence/prevision-revenus/prevision-revenus.component";

import { ChatbotConseillerComponent } from './conseiller/chatbot-conseiller.component';
import { GrilleTarifaireComponent } from './conseiller/grille-tarifaire.component';

import { AuditeurHistoriqueComponent } from './auditeur/auditeur-historique.component';
import { RapportConformiteComponent } from './auditeur/rapport-conformite.component';
import { AnalyseIAComponent } from './auditeur/analyse-ia.component';

import { UtilisateursListComponent } from './SuperAdmin/utilisateur/utilisateurs-list.component';
import { UtilisateurFormComponent } from './SuperAdmin/utilisateur/utilisateur-form.component';
import { AlertesSecuriteListComponent } from './SuperAdmin/utilisateur/alertes-securite-list.component';
import { DevopsComponent } from './SuperAdmin/devops/devops.component';
import { GrafanaMonitoringComponent } from './SuperAdmin/monitoring/grafana/grafana-monitoring.component';
import { ForgotPasswordComponent } from './sign-in/ForgotPasswordComponent';
import { ResetPasswordComponent } from './sign-in/ResetPasswordComponent';

// ... dans ton tableau de routes existant, ajoute :


export const routes: Routes = [
  { path: '', component: SignInComponent },
{ path: 'forgot-password', component: ForgotPasswordComponent },
{ path: 'reset-password', component: ResetPasswordComponent },
  // ── Responsable Tarifaire ──
  {
    path: '',
    component: LayoutResponsableComponent,
    children: [
      { path: 'dashboard', component: DashboardComponent },
      { path: 'tarifs', component: TarifListComponent },
      { path: 'tarifs/nouveau', component: TarifEditComponent },
      { path: 'tarifs/:id/modifier', component: TarifEditComponent },
      { path: 'tarifs/:id/historique', component: TarifHistoriqueComponent },
      { path: 'chatbot', component: ChatbotComponent },
      { path: 'notifications', component: NotificationsPageComponent },
      { path: 'simulateur', component: SimulateurComponent },
    ],
  },

  // ── Directeur d'Agence ──
  {
    path: 'directeur',
    component: LayoutDirecteurComponent,
    children: [
      { path: 'validation', component: ValidationListComponent },
      { path: 'validation/:id', component: ValidationDetailComponent },
      { path: 'dashboard', component: DashboardDirecteurComponent },
      { path: 'alertes', component: DirecteurAlertesComponent },
      { path:'previsions', component: PrevisionRevenusComponent },
      { path: 'previsions/:agenceId', component: PrevisionRevenusComponent },
    ],
  },

  // ── Conseiller Bancaire ──
  {
    path: 'conseiller',
    component: LayoutConseillerComponent,
    children: [
      { path: 'chatbot', component: ChatbotConseillerComponent },
      { path: 'grille-tarifaire', component: GrilleTarifaireComponent },
      { path: 'simulateur', component: SimulateurComponent },
    ],
  },

  // ── Auditeur ──
  {
    path: 'auditeur',
    component: LayoutAuditeurComponent,
    children: [
      { path: 'historique', component: AuditeurHistoriqueComponent },
      { path: 'rapport', component: RapportConformiteComponent },
      { path: 'analyse-ia', component: AnalyseIAComponent },
    ],
  },

  // ── Super Admin ──
  {
    path: 'admin',
    component: LayoutSuperAdminComponent,
    children: [
      { path: 'utilisateurs', component: UtilisateursListComponent },
      { path: 'utilisateurs/nouveau', component: UtilisateurFormComponent },
      { path: 'utilisateurs/modifier/:id', component: UtilisateurFormComponent },
      { path: 'alertes-securite', component: AlertesSecuriteListComponent },
      { path: 'devops', component: DevopsComponent },
      { path: 'monitoring', component: GrafanaMonitoringComponent },
      // { path: 'journal', component: JournalActionsComponent }, // à ajouter pour la Tâche 5
    ],
  },

  { path: '**', redirectTo: '' },
];