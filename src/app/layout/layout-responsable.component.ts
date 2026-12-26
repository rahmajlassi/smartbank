import {
  Component,
  OnInit,
  OnDestroy,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  ElementRef,
  HostListener
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { Subscription, interval } from 'rxjs';

@Component({
  selector: 'app-layout-responsable',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './layout-responsable.component.html',
  styleUrls: ['./layout-responsable.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class LayoutResponsableComponent implements OnInit, OnDestroy {
  currentTime = new Date();
  hasNotifications = false;
  tarifsBadge = 0;
  menuOuvert = false;

  private readonly subscriptions = new Subscription();

  constructor(
    private readonly cdr: ChangeDetectorRef,
    private readonly router: Router,
    private readonly host: ElementRef<HTMLElement>
  ) {}

  ngOnInit(): void {
    this.subscriptions.add(
      interval(1000).subscribe(() => {
        this.currentTime = new Date();
        this.cdr.markForCheck();
      })
    );
  }

  ngOnDestroy(): void {
    this.subscriptions.unsubscribe();
  }

  toggleMenu(event?: Event): void {
    event?.stopPropagation();
    this.menuOuvert = !this.menuOuvert;
    this.cdr.markForCheck();
  }

  fermerMenu(): void {
    if (this.menuOuvert) {
      this.menuOuvert = false;
      this.cdr.markForCheck();
    }
  }

  /** Ferme le menu au clic en dehors du composant utilisateur */
  @HostListener('document:click', ['$event'])
  onDocumentClick(event: Event): void {
    const target = event.target as HTMLElement;
    if (!target.closest('.user-menu')) {
      this.fermerMenu();
    }
  }

  /** Ferme le menu avec la touche Échap */
  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.fermerMenu();
  }

  deconnexion(): void {
    this.fermerMenu();
    // TODO : remplacer par votre AuthService (ex: this.authService.logout())
    localStorage.clear();
    sessionStorage.clear();
    this.router.navigate(['/login']);
  }
}