// notification.service.ts
// C:\Users\HP\bna-project\src\app\services\notification.service.ts

import { Injectable, OnDestroy } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { BehaviorSubject, Observable, interval, Subscription, of } from 'rxjs';
import { catchError, switchMap, tap } from 'rxjs/operators';

// ─── Modèles ─────────────────────────────────────────────────────────────────

export interface Notification {
  id: string;
  type: string;
  titre: string;
  message: string;
  destinataire: string;
  tarif_id?: string;
  tarif_nature?: string;
  score_ia?: number;
  urgence: 'NORMALE' | 'HAUTE' | 'CRITIQUE';
  emetteur: string;
  lue: boolean;
  date_creation: string;
  date_lecture?: string;
  meta?: any;
}

export interface CompteurNotifications {
  total: number;
  critique: number;
  haute: number;
  normale: number;
}

// ─── Mapping des rôles ────────────────────────────────────────────────────────

export const ROLE_MAP: Record<string, string> = {
  'Super Admin':            'SUPER_ADMIN',
  'Responsable Tarifaire':  'RESPONSABLE_TARIFAIRE',
  'Directeur d\'Agence':    'DIRECTEUR',
  'Conseiller Bancaire':    'CONSEILLER_BANCAIRE',
};

@Injectable({ providedIn: 'root' })
export class NotificationService implements OnDestroy {

  private readonly API = 'http://localhost:8000/api/notifications';
  private readonly POLL_INTERVAL = 15000; // 15 secondes

  // ── Subjects publics ───────────────────────────────────────────────────────
  private notifications$ = new BehaviorSubject<Notification[]>([]);
  private compteur$       = new BehaviorSubject<CompteurNotifications>({ total: 0, critique: 0, haute: 0, normale: 0 });
  private polling$!: Subscription;

  constructor(private http: HttpClient) {}

  // ─────────────────────────────────────────────────────────────────────────
  // INITIALISATION (à appeler depuis AppComponent ou layout)
  // ─────────────────────────────────────────────────────────────────────────

  /** Démarre le polling pour le rôle donné */
  initialiser(roleUtilisateur: string): void {
    const roleApi = ROLE_MAP[roleUtilisateur] || roleUtilisateur;
    this.chargerNotifications(roleApi);
    this.chargerCompteur(roleApi);

    // Polling toutes les 15s
    this.polling$ = interval(this.POLL_INTERVAL).pipe(
      switchMap(() => {
        this.chargerNotifications(roleApi);
        this.chargerCompteur(roleApi);
        return of(null);
      })
    ).subscribe();
  }

  stopper(): void {
    if (this.polling$) this.polling$.unsubscribe();
  }

  ngOnDestroy(): void {
    this.stopper();
  }

  // ─────────────────────────────────────────────────────────────────────────
  // CHARGEMENT
  // ─────────────────────────────────────────────────────────────────────────

  chargerNotifications(destinataire: string, nonLuesSeulement = false): void {
    let params = new HttpParams().set('destinataire', destinataire);
    if (nonLuesSeulement) params = params.set('non_lues', 'true');

    this.http.get<Notification[]>(this.API, { params }).pipe(
      catchError(() => of([]))
    ).subscribe(notifs => this.notifications$.next(notifs));
  }

  chargerCompteur(destinataire: string): void {
    this.http.get<CompteurNotifications>(`${this.API}/count`, {
      params: new HttpParams().set('destinataire', destinataire)
    }).pipe(
      catchError(() => of({ total: 0, critique: 0, haute: 0, normale: 0 }))
    ).subscribe(c => this.compteur$.next(c));
  }

  // ─────────────────────────────────────────────────────────────────────────
  // OBSERVABLES PUBLICS
  // ─────────────────────────────────────────────────────────────────────────

  get notifications(): Observable<Notification[]> {
    return this.notifications$.asObservable();
  }

  get compteur(): Observable<CompteurNotifications> {
    return this.compteur$.asObservable();
  }

  get nonLuesCount(): number {
    return this.compteur$.value.total;
  }

  // ─────────────────────────────────────────────────────────────────────────
  // ACTIONS
  // ─────────────────────────────────────────────────────────────────────────

  marquerLue(notifId: string, roleUtilisateur: string): Observable<Notification> {
    const roleApi = ROLE_MAP[roleUtilisateur] || roleUtilisateur;
    return this.http.put<Notification>(`${this.API}/${notifId}/lire`, {}).pipe(
      tap(() => {
        this.chargerNotifications(roleApi);
        this.chargerCompteur(roleApi);
      })
    );
  }

  marquerToutesLues(roleUtilisateur: string): Observable<any> {
    const roleApi = ROLE_MAP[roleUtilisateur] || roleUtilisateur;
    return this.http.put(`${this.API}/lire-toutes`, null, {
      params: new HttpParams().set('destinataire', roleApi)
    }).pipe(
      tap(() => {
        this.chargerNotifications(roleApi);
        this.chargerCompteur(roleApi);
      })
    );
  }

  supprimer(notifId: string, roleUtilisateur: string): Observable<any> {
    const roleApi = ROLE_MAP[roleUtilisateur] || roleUtilisateur;
    return this.http.delete(`${this.API}/${notifId}`).pipe(
      tap(() => {
        this.chargerNotifications(roleApi);
        this.chargerCompteur(roleApi);
      })
    );
  }

  // ─────────────────────────────────────────────────────────────────────────
  // HELPERS UI
  // ─────────────────────────────────────────────────────────────────────────

  getIconeType(type: string): string {
    const icones: Record<string, string> = {
      'SOUMISSION':     '📋',
      'PUBLICATION':    '🌐',
      'ANOMALIE_IA':    '⚠️',
      'SCORE_CRITIQUE': '🚨',
      'VALIDATION':     '✅',
      'REJET':          '❌',
      'IMPORT':         '📥',
    };
    return icones[type] || '🔔';
  }

  getCouleurUrgence(urgence: string): string {
    const couleurs: Record<string, string> = {
      'CRITIQUE': '#dc2626',
      'HAUTE':    '#d97706',
      'NORMALE':  '#2563eb',
    };
    return couleurs[urgence] || '#6b7280';
  }

  getBadgeClass(urgence: string): string {
    const classes: Record<string, string> = {
      'CRITIQUE': 'badge-critique',
      'HAUTE':    'badge-haute',
      'NORMALE':  'badge-normale',
    };
    return classes[urgence] || 'badge-normale';
  }

  formaterDate(dateStr: string): string {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    const maintenant = new Date();
    const diffMs = maintenant.getTime() - date.getTime();
    const diffMin = Math.floor(diffMs / 60000);
    const diffH   = Math.floor(diffMin / 60);
    const diffJ   = Math.floor(diffH / 24);

    if (diffMin < 1)  return 'À l\'instant';
    if (diffMin < 60) return `Il y a ${diffMin} min`;
    if (diffH   < 24) return `Il y a ${diffH}h`;
    if (diffJ   === 1) return 'Hier';
    return date.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' });
  }
}