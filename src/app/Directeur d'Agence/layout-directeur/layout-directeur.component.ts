import {
  Component, OnInit, OnDestroy, ChangeDetectionStrategy, ChangeDetectorRef,
  ElementRef, HostListener
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule, RouterOutlet } from '@angular/router';
import { Subscription, interval } from 'rxjs';

@Component({
  selector: 'app-layout-directeur',
  standalone: true,
  imports: [CommonModule, RouterModule, RouterOutlet],
  templateUrl: './layout-directeur.component.html',
  styleUrls: ['./layout-directeur.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class LayoutDirecteurComponent implements OnInit, OnDestroy {
  currentTime = new Date();
  hasNotifications = false;
  alertesBadge = 0;
  menuOuvert = false;

  private subscriptions = new Subscription();

  constructor(
    private cdr: ChangeDetectorRef,
    private router: Router,
    private elementRef: ElementRef
  ) {}

  ngOnInit(): void {
    const clock$ = interval(1000).subscribe(() => {
      this.currentTime = new Date();
      this.cdr.markForCheck();
    });
    this.subscriptions.add(clock$);
  }

  ngOnDestroy(): void {
    this.subscriptions.unsubscribe();
  }

  toggleMenu(event: Event): void {
    event.stopPropagation();
    this.menuOuvert = !this.menuOuvert;
    this.cdr.markForCheck();
  }

  // Ferme le menu si on clique en dehors du bloc utilisateur
  @HostListener('document:click', ['$event'])
  onDocumentClick(event: Event): void {
    if (!this.menuOuvert) return;
    const zone = this.elementRef.nativeElement.querySelector('.user-menu');
    if (zone && !zone.contains(event.target as Node)) {
      this.menuOuvert = false;
      this.cdr.markForCheck();
    }
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.menuOuvert) {
      this.menuOuvert = false;
      this.cdr.markForCheck();
    }
  }

  deconnexion(): void {
    this.menuOuvert = false;
    localStorage.clear();
    sessionStorage.clear();
    this.router.navigate(['/'], { replaceUrl: true });
  }
}