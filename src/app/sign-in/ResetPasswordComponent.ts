import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../services/auth.service';

@Component({
  selector: 'app-reset-password',
  standalone: true,
  imports: [FormsModule, CommonModule, RouterLink],
  template: `
    <div class="page">
      <div class="logo">
        <h1>BNA BANK</h1>
      </div>

      <div class="login-card">
        <div class="icon">🔒</div>
        <h2>Réinitialiser le mot de passe</h2>

        <div *ngIf="message" [class]="succesFinal ? 'info' : 'erreur'">{{ message }}</div>

        <ng-container *ngIf="!succesFinal">
          <input
            type="password"
            [(ngModel)]="motDePasse"
            name="motDePasse"
            placeholder="Nouveau mot de passe"
            required>

          <input
            type="password"
            [(ngModel)]="confirmation"
            name="confirmation"
            placeholder="Confirmer le mot de passe"
            required>

          <div class="buttons">
            <button type="button" class="reset" routerLink="/sign-in">Annuler</button>
            <button type="button" class="login" (click)="valider()" [disabled]="chargement || !motDePasse || !confirmation">
              {{ chargement ? 'Validation...' : 'Valider' }}
            </button>
          </div>
        </ng-container>
      </div>
    </div>
  `,
  styles: [`
    .page {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      min-height: 100vh;
      background: #F0F4F8;
    }
    .login-card {
      background: white;
      padding: 2rem;
      border-radius: 12px;
      box-shadow: 0 4px 12px rgba(0,0,0,0.08);
      width: 100%;
      max-width: 380px;
      text-align: center;
    }
    .icon { font-size: 2rem; margin-bottom: 0.5rem; }
    input {
      width: 100%;
      padding: 0.75rem;
      margin: 0.75rem 0;
      border: 1px solid #ddd;
      border-radius: 8px;
      box-sizing: border-box;
    }
    .buttons {
      display: flex;
      gap: 0.5rem;
      margin-top: 1rem;
    }
    .buttons button {
      flex: 1;
      padding: 0.75rem;
      border-radius: 8px;
      border: none;
      cursor: pointer;
    }
    .login { background: #00A878; color: white; }
    .reset { background: #eee; color: #333; }
    .info { background: #e6f7f0; color: #00694a; padding: 0.5rem; border-radius: 6px; margin-bottom: 0.5rem; }
    .erreur { background: #fdeceb; color: #b3261e; padding: 0.5rem; border-radius: 6px; margin-bottom: 0.5rem; }
  `]
})
export class ResetPasswordComponent implements OnInit {
  token = '';
  motDePasse = '';
  confirmation = '';
  message: string | null = null;
  succesFinal = false;
  chargement = false;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private authService: AuthService
  ) {}

  ngOnInit() {
    this.token = this.route.snapshot.queryParamMap.get('token') || '';
  }

  valider() {
    if (this.motDePasse !== this.confirmation) {
      this.message = 'Les mots de passe ne correspondent pas.';
      return;
    }
    this.chargement = true;
    this.message = null;

    this.authService.resetPassword(this.token, this.motDePasse).subscribe({
      next: (res) => {
        this.chargement = false;
        this.message = res.message;
        this.succesFinal = res.succes;
        if (res.succes) {
          setTimeout(() => this.router.navigate(['/sign-in']), 2000);
        }
      },
      error: () => {
        this.chargement = false;
        this.message = 'Une erreur est survenue.';
      }
    });
  }
}