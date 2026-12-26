import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AuthService } from '../services/auth.service'; // ajuste le chemin selon où tu mets auth.service.ts

@Component({
  selector: 'app-sign-in',
  standalone: true,
  imports: [FormsModule, CommonModule, RouterLink],
  templateUrl: './sign-in.component.html',
  styleUrls: ['./sign-in.component.scss']
})
export class SignInComponent {

  email = '';
  password = '';

  erreur: string | null = null;
  chargement = false;

  constructor(private authService: AuthService) {}

  login() {
    this.erreur = null;

    if (!this.email || !this.password) {
      this.erreur = 'Remplir les champs obligatoires';
      return;
    }

    this.chargement = true;

    this.authService.login({ email: this.email, motDePasse: this.password }).subscribe({
      next: (res) => {
        this.chargement = false;
        if (res.succes) {
          this.authService.redirectSelonRole(res.role);
        } else {
          this.erreur = res.message;
        }
      },
      error: (err) => {
        this.chargement = false;
        this.erreur = err.error?.message || 'Erreur de connexion.';
        console.error(err);
      }
    });
  }
}