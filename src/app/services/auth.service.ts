import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';

export interface LoginRequest {
  email: string;
  motDePasse: string;
  ipAddress?: string;
  userAgent?: string;
}

export interface LoginResponse {
  succes: boolean;
  message: string;
  utilisateurId: string;
  nom: string;
  prenom: string;
  role: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private apiUrl = 'http://localhost:8081/api/auth';

  constructor(private http: HttpClient, private router: Router) {}

  login(credentials: LoginRequest): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${this.apiUrl}/login`, credentials).pipe(
      tap((res) => {
        if (res.succes) {
          localStorage.setItem('role', res.role);
          localStorage.setItem('nom', res.nom);
          localStorage.setItem('prenom', res.prenom);
          localStorage.setItem('userId', res.utilisateurId);
        }
      })
    );
  }

  forgotPassword(email: string): Observable<{ succes: boolean; message: string }> {
    return this.http.post<{ succes: boolean; message: string }>(
      `${this.apiUrl}/forgot-password`, { email }
    );
  }

  resetPassword(token: string, nouveauMotDePasse: string): Observable<{ succes: boolean; message: string }> {
    return this.http.post<{ succes: boolean; message: string }>(
      `${this.apiUrl}/reset-password`, { token, nouveauMotDePasse }
    );
  }

  redirectSelonRole(role: string): void {
    switch (role) {
      case 'SUPER_ADMIN':
        this.router.navigate(['/admin/utilisateurs']);
        break;
      case 'RESPONSABLE_TARIFAIRE':
        this.router.navigate(['/dashboard']);
        break;
      case 'DIRECTEUR_AGENCE':
        this.router.navigate(['/directeur/dashboard']);
        break;
      case 'CONSEILLER_BANCAIRE':
        this.router.navigate(['/conseiller/grille-tarifaire']);
        break;
      case 'AUDITEUR':
        this.router.navigate(['/auditeur/historique']);
        break;
      default:
        this.router.navigate(['/']);
    }
  }

  getRole(): string | null {
    return localStorage.getItem('role');
  }

  isLoggedIn(): boolean {
    return !!localStorage.getItem('userId');
  }

  logout(): void {
    localStorage.clear();
    this.router.navigate(['/']);
  }
}