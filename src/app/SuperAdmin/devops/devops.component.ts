import { Component, OnInit, OnDestroy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DevopsService } from './devops.service';
import { ServiceInfo, LogsResponse } from '../../models/devops.models';
import { interval, Subscription } from 'rxjs';

@Component({
  selector: 'app-devops',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './devops.component.html',
  styleUrls: ['./devops.component.scss']
})
export class DevopsComponent implements OnInit, OnDestroy {
  private devopsService = inject(DevopsService);

  services: ServiceInfo[] = [];
  loading = true;
  error: string | null = null;

  logsModalOpen = false;
  selectedContainer = '';
  logLines: string[] = [];
  logsLoading = false;

  restartingContainer: string | null = null;

  private pollingSub?: Subscription;

  ngOnInit(): void {
    this.loadServices();
    this.pollingSub = interval(15000).subscribe(() => this.loadServices(true));
  }

  ngOnDestroy(): void {
    this.pollingSub?.unsubscribe();
  }

  loadServices(silent: boolean = false): void {
    if (!silent) this.loading = true;
    this.devopsService.getServices().subscribe({
      next: (data) => {
        this.services = data;
        this.loading = false;
        this.error = null;
      },
      error: (err) => {
        this.loading = false;
        this.error = 'Impossible de récupérer le statut des services.';
        console.error(err);
      }
    });
  }

  openLogs(containerName: string): void {
    this.selectedContainer = containerName;
    this.logsModalOpen = true;
    this.logsLoading = true;
    this.devopsService.getLogs(containerName, 200).subscribe({
      next: (res: LogsResponse) => {
        this.logLines = res.lines;
        this.logsLoading = false;
      },
      error: () => {
        this.logLines = ['Erreur lors de la récupération des logs.'];
        this.logsLoading = false;
      }
    });
  }

  closeLogs(): void {
    this.logsModalOpen = false;
    this.logLines = [];
  }

  confirmRestart(containerName: string): void {
    if (!confirm(`Confirmer le redémarrage du service "${containerName}" ?`)) {
      return;
    }
    this.restartingContainer = containerName;
    this.devopsService.restartService(containerName).subscribe({
      next: (res) => {
        alert(res.message);
        this.restartingContainer = null;
        this.loadServices();
      },
      error: () => {
        alert('Erreur lors du redémarrage du service.');
        this.restartingContainer = null;
      }
    });
  }

  statusClass(status: string): string {
    switch (status) {
      case 'UP': return 'badge-up';
      case 'DOWN': return 'badge-down';
      default: return 'badge-unknown';
    }
  }
}