export interface ServiceInfo {
  serviceName: string;
  containerName: string;
  status: 'UP' | 'DOWN' | 'INCONNU';
  image: string;
  containerId: string;
  uptime: string;
}

export interface LogsResponse {
  containerName: string;
  lines: string[];
}

export interface RestartResponse {
  success: boolean;
  message: string;
}