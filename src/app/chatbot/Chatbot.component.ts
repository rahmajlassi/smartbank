import {
  Component,
  ChangeDetectorRef
} from '@angular/core';

import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DataService } from '../services/data.service';

interface HistEntry {
  q: string;
  r: string;
}

@Component({
  selector: 'app-chatbot',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './Chatbot.component.html',
  styleUrls: ['./Chatbot.component.scss']
})
export class ChatbotComponent {

  question = '';
  reponseIA = '';
  loadingIA = false;

  historiqueIA: HistEntry[] = [];

  constructor(
    private svc: DataService,
    private cdr: ChangeDetectorRef
  ) {}

  poserQuestion(): void {

    if (!this.question.trim() || this.loadingIA) {
      return;
    }

    const q = this.question.trim();

    this.question = '';
    this.reponseIA = '';
    this.loadingIA = true;

    this.cdr.detectChanges();

    this.svc.poserQuestion(q).subscribe({

      next: (data) => {

        this.reponseIA = data.reponse;

        this.historiqueIA.unshift({
          q,
          r: data.reponse
        });

        this.loadingIA = false;

        this.cdr.detectChanges();
      },

      error: () => {

        this.reponseIA =
          "Erreur de connexion à l'assistant IA.";

        this.loadingIA = false;

        this.cdr.detectChanges();
      }
    });
  }
}