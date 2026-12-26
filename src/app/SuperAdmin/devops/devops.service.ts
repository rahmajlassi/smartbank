import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ServiceInfo, LogsResponse, RestartResponse } from '../../models/devops.models';

@Injectable({ providedIn: 'root' })
export class DevopsService {
  private http = inject(HttpClient);
  private baseUrl = 'http://localhost:8000/api/devops';

  getServices(): Observable<ServiceInfo[]> {
    return this.http.get<ServiceInfo[]>(`${this.baseUrl}/services`);
  }

  getLogs(containerName: string, lines: number = 100): Observable<LogsResponse> {
    return this.http.get<LogsResponse>(`${this.baseUrl}/services/${containerName}/logs`, {
      params: { lines: lines.toString() }
    });
  }

  restartService(containerName: string): Observable<RestartResponse> {
    return this.http.post<RestartResponse>(`${this.baseUrl}/services/${containerName}/restart`, {});
  }
}