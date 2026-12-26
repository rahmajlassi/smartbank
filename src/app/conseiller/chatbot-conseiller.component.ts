import {
  Component,
  ChangeDetectorRef
} from '@angular/core';

import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DataService } from '../services/data.service';

interface HistEntry {
  id: number;
  q: string;
  r: string;
  bloque?: boolean;
}

@Component({
  selector: 'app-chatbot-conseiller',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './chatbot-conseiller.component.html',
  styleUrls: ['./chatbot-conseiller.component.scss']
})
export class ChatbotConseillerComponent {

  question = '';
  reponseIA = '';
  loadingIA = false;

  historiqueIA: HistEntry[] = [];

  // Compteur pour garantir un identifiant unique à chaque entrée d'historique
  private compteurId = 0;

  // Mots-clés réservés aux fonctions admin (Responsable Tarifaire / Directeur)
  // Le Conseiller Bancaire ne doit poser que des questions sur les tarifs.
  private motsClesInterdits: string[] = [
    'statistique', 'stats', 'tableau de bord global', 'rapport global',
    'version', 'historique des modifications', 'qui a modifié',
    'publier', 'publication', 'valider le tarif', 'validation du tarif',
    'rejeter', 'importer', 'import document', 'audit', 'journal des actions'
  ];

  constructor(
    private svc: DataService,
    private cdr: ChangeDetectorRef
  ) {}

  private estQuestionAutorisee(q: string): boolean {
    const texte = q.toLowerCase();
    return !this.motsClesInterdits.some(mot => texte.includes(mot));
  }

  private ajouterHistorique(q: string, r: string, bloque = false): void {
    this.historiqueIA.unshift({
      id: ++this.compteurId,
      q,
      r,
      bloque
    });
  }

  // Clic sur une chip : renseigne la question et l'envoie directement
  poserQuestionRapide(texte: string): void {
    if (this.loadingIA) {
      return;
    }
    this.question = texte;
    this.poserQuestion();
  }

  poserQuestion(): void {

    if (!this.question.trim() || this.loadingIA) {
      return;
    }

    const q = this.question.trim();
    this.question = '';
    this.reponseIA = '';

    if (!this.estQuestionAutorisee(q)) {
      const message =
        "Cette question relève des fonctions du Responsable Tarifaire " +
        "(statistiques, versioning, publication). En tant que Conseiller Bancaire, " +
        "je peux uniquement répondre à tes questions sur les tarifs. " +
        "Essaie par exemple : \"combien coûte un virement international ?\"";

      this.reponseIA = message;
      this.ajouterHistorique(q, message, true);
      this.cdr.detectChanges();
      return;
    }

    this.loadingIA = true;
    this.cdr.detectChanges();

    this.svc.poserQuestion(q).subscribe({

      next: (data) => {
        this.reponseIA = data.reponse;
        this.ajouterHistorique(q, data.reponse);
        this.loadingIA = false;
        this.cdr.detectChanges();
      },

      error: () => {
        this.reponseIA = "Erreur de connexion à l'assistant IA.";
        this.loadingIA = false;
        this.cdr.detectChanges();
      }
    });
  }
}