import { Component, ChangeDetectionStrategy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';

@Component({
  selector: 'app-grafana-monitoring',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './grafana-monitoring.component.html',
  styleUrls: ['./grafana-monitoring.component.scss'],
})
export class GrafanaMonitoringComponent implements OnInit {
  // URL de base de Grafana (conteneur docker-compose, port mappé 3001 -> 3000)
  private readonly grafanaBaseUrl = 'http://localhost:3001';
  private readonly dashboardUid = 'bna-overview';

  // Mode "kiosk" = masque le menu Grafana, idéal pour un embed propre
  // theme=light pour matcher le thème blanc/vert de BNA SmartBank
  safeDashboardUrl!: SafeResourceUrl;

  // Panels individuels qu'on peut aussi embarquer séparément si besoin
  panels = [
    { id: 1, title: 'CPU - Utilisation' },
    { id: 2, title: 'Mémoire - Utilisation' },
    { id: 4, title: 'Requêtes API FastAPI / sec' },
    { id: 6, title: 'Requêtes Spring Boot / sec' },
  ];

  selectedView: 'full' | 'panel' = 'full';
  selectedPanelId: number = 1;

  constructor(private sanitizer: DomSanitizer) {}

  ngOnInit(): void {
    this.buildDashboardUrl();
  }

  private buildDashboardUrl(): void {
    const rawUrl = `${this.grafanaBaseUrl}/d/${this.dashboardUid}/bna-smartbank-vue-d-ensemble?orgId=1&kiosk&theme=light&refresh=10s`;
    this.safeDashboardUrl = this.sanitizer.bypassSecurityTrustResourceUrl(rawUrl);
  }

  buildPanelUrl(panelId: number): SafeResourceUrl {
    const rawUrl = `${this.grafanaBaseUrl}/d-solo/${this.dashboardUid}/bna-smartbank-vue-d-ensemble?orgId=1&panelId=${panelId}&theme=light&refresh=10s`;
    return this.sanitizer.bypassSecurityTrustResourceUrl(rawUrl);
  }

  selectPanel(panelId: number): void {
    this.selectedPanelId = panelId;
    this.selectedView = 'panel';
  }

  showFullDashboard(): void {
    this.selectedView = 'full';
  }

  openInNewTab(): void {
    window.open(`${this.grafanaBaseUrl}/d/${this.dashboardUid}`, '_blank');
  }
}