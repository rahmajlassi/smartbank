import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AuthService } from '../services/auth.service';

@Component({
  selector: 'app-forgot-password',
  standalone: true,
  imports: [FormsModule, CommonModule, RouterLink],
  template: `
    <div class="page">
      <div class="logo">
        <h1>BNA BANK</h1>
      </div>

      <div class="login-card">
        <div class="icon">🔑</div>
        <h2>Mot de passe oublié</h2>

        <div *ngIf="message" class="info">{{ message }}</div>

        <input
          type="email"
          [(ngModel)]="email"
          name="email"
          placeholder="Votre email"
          required>

        <div class="buttons">
          <button type="button" class="reset" routerLink="/sign-in">Annuler</button>
          <button type="button" class="login" (click)="envoyer()" [disabled]="chargement || !email">
            {{ chargement ? 'Envoi...' : 'Envoyer le lien' }}
          </button>
        </div>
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
  `]
})
export class ForgotPasswordComponent {
  email = '';
  message: string | null = null;
  chargement = false;

  constructor(private authService: AuthService) {}

  envoyer() {
    if (!this.email) { return; }
    this.chargement = true;
    this.message = null;

    this.authService.forgotPassword(this.email).subscribe({
      next: (res) => {
        this.chargement = false;
        this.message = res.message;
      },
      error: () => {
        this.chargement = false;
        this.message = 'Une erreur est survenue.';
      }
    });
  }
}