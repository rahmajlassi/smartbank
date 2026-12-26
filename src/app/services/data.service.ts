// src/app/services/data.service.ts
// ─────────────────────────────────────────────────────────────────
// Service unifié — fusionne DataService + TarifService
// Utilisé par : DashboardComponent, TarifListComponent, etc.
// ─────────────────────────────────────────────────────────────────

import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { Tarif } from '../models/tarif.model';

// ── Interfaces exportées (utilisées par le Dashboard) ────────────

export interface Statistiques {
  total:     number;
  brouillon: number;
  valide:    number;
  publie:    number;
  enAttente: number;
  rejete:    number;
  alertesIA: number;
  effets:    number;
  cheques:   number;
  virements: number;
  aval:      number;
}

export interface AlerteIA {
  id:              string;
  natureOperation: string;
  tarif:           string;
  categorie:       string;
  scoreIA:         number;
  statut:          string;
  statutIA?:       string;
  anomaliesIA?:    string[];
}

export interface DerniereModification {
  id:               string;
  natureOperation:  string;
  tarif:            string;
  modifiePar:       string;
  dateModification: string;
  statut:           string;
  version:          number;
}

// ─────────────────────────────────────────────────────────────────

@Injectable({ providedIn: 'root' })
export class DataService {

  private apiUrl = 'http://localhost:8000/api/tarifs';
  private iaUrl  = 'http://localhost:8000';
  private utilisateur = 'Responsable Tarifaire';
  private headers = new HttpHeaders({ 'X-Utilisateur': this.utilisateur });

  constructor(private http: HttpClient) {}

  // ── STATISTIQUES ─────────────────────────────────────────────

  /**
   * Appelle GET /api/tarifs/statistiques
   * Retourne les compteurs utilisés par les KPI cards du dashboard.
   * Le backend expose déjà "alertesIA" dans la réponse.
   */
  getStatistiques(): Observable<Statistiques> {
    return this.http.get<Statistiques>(`${this.apiUrl}/statistiques`);
  }

  // ── ALERTES IA ───────────────────────────────────────────────

  /**
   * Filtre côté client les tarifs dont scoreIA < 60.
   * Triés du plus faible au plus élevé.
   *
   * Alternative : utiliser le paramètre ?scoreIA=low exposé par le backend
   *   return this.http.get<Tarif[]>(`${this.apiUrl}?scoreIA=low`).pipe(...)
   * mais on garde le filtre client pour rester cohérent avec le dashboard existant.
   */
  getAlertesIA(): Observable<AlerteIA[]> {
    return this.http.get<Tarif[]>(this.apiUrl).pipe(
      map(tarifs =>
        tarifs
          .filter(t => t.scoreIA !== null && t.scoreIA !== undefined && t.scoreIA < 60)
          .sort((a, b) => (a.scoreIA ?? 100) - (b.scoreIA ?? 100))
          .map(t => ({
            id:              t.id ?? '',
            natureOperation: t.natureOperation,
            tarif:           t.tarif,
            categorie:       t.categorie,
            scoreIA:         t.scoreIA!,
            statut:          t.statut,
            statutIA:        t.statutIA,
            anomaliesIA:     t.anomaliesIA,
          }))
      )
    );
  }

  // ── DERNIÈRES MODIFICATIONS ───────────────────────────────────

  /**
   * Retourne les 10 tarifs les plus récemment modifiés,
   * triés par dateModification décroissante.
   */
  getDernieresModifications(): Observable<DerniereModification[]> {
    return this.http.get<Tarif[]>(this.apiUrl).pipe(
      map(tarifs =>
        [...tarifs]
          .filter(t => !!t.dateModification)
          .sort((a, b) =>
            new Date(b.dateModification).getTime() -
            new Date(a.dateModification).getTime()
          )
          .slice(0, 10)
          .map(t => ({
            id:               t.id ?? '',
            natureOperation:  t.natureOperation,
            tarif:            t.tarif,
            modifiePar:       t.modifiePar,
            dateModification: t.dateModification,
            statut:           t.statut,
            version:          t.version,
          }))
      )
    );
  }

  // ── CRUD TARIFS ───────────────────────────────────────────────

  /** Alias dashboard */
  getOperations(): Observable<Tarif[]> {
    return this.http.get<Tarif[]>(this.apiUrl);
  }

  /** Alias TarifService.getAll() */
  getTousLesTarifs(statut?: string, categorie?: string): Observable<Tarif[]> {
    const params: string[] = [];
    if (statut)    params.push(`statut=${statut}`);
    if (categorie) params.push(`categorie=${encodeURIComponent(categorie)}`);
    const url = params.length ? `${this.apiUrl}?${params.join('&')}` : this.apiUrl;
    return this.http.get<Tarif[]>(url);
  }

  /** Alias TarifService.getAll() — même méthode, nom court */
  getAll(statut?: string, categorie?: string): Observable<Tarif[]> {
    return this.getTousLesTarifs(statut, categorie);
  }

  getTarifById(id: string): Observable<Tarif> {
    return this.http.get<Tarif>(`${this.apiUrl}/${id}`);
  }

  /** Alias court */
  getById(id: string): Observable<Tarif> {
    return this.getTarifById(id);
  }

  creerTarif(tarif: Tarif): Observable<Tarif> {
    return this.http.post<Tarif>(this.apiUrl, tarif, { headers: this.headers });
  }

  /** Alias court */
  create(tarif: Tarif): Observable<Tarif> {
    return this.creerTarif(tarif);
  }

  modifierTarif(id: string, tarif: Tarif, motif: string): Observable<Tarif> {
    return this.http.put<Tarif>(
      `${this.apiUrl}/${id}?motif=${encodeURIComponent(motif)}`,
      tarif,
      { headers: this.headers }
    );
  }

  /** Alias court */
  update(id: string, tarif: Tarif, motif: string): Observable<Tarif> {
    return this.modifierTarif(id, tarif, motif);
  }

  soumettreRarif(id: string): Observable<Tarif> {
    return this.http.put<Tarif>(
      `${this.apiUrl}/${id}/soumettre`,
      {},
      { headers: this.headers }
    );
  }

  /** Alias court (note : corrige la faute de frappe "Rarif" → "Tarif") */
  soumettre(id: string): Observable<Tarif> {
    return this.soumettreRarif(id);
  }

  validerTarif(id: string): Observable<Tarif> {
    return this.http.put<Tarif>(
      `${this.apiUrl}/${id}/valider`,
      {},
      { headers: this.headers }
    );
  }

  valider(id: string): Observable<Tarif> {
    return this.validerTarif(id);
  }

  publierTarif(id: string): Observable<Tarif> {
    return this.http.put<Tarif>(
      `${this.apiUrl}/${id}/publier`,
      {},
      { headers: this.headers }
    );
  }

  publier(id: string): Observable<Tarif> {
    return this.publierTarif(id);
  }

  rejeterTarif(id: string, motif: string): Observable<Tarif> {
    return this.http.put<Tarif>(
      `${this.apiUrl}/${id}/rejeter?motif=${encodeURIComponent(motif)}`,
      {},
      { headers: this.headers }
    );
  }

  rejeter(id: string, motif: string): Observable<Tarif> {
    return this.rejeterTarif(id, motif);
  }

  supprimerTarif(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

  delete(id: string): Observable<void> {
    return this.supprimerTarif(id);
  }

  rechercherTarifs(keyword: string): Observable<Tarif[]> {
    return this.http.get<Tarif[]>(
      `${this.apiUrl}/recherche?q=${encodeURIComponent(keyword)}`
    );
  }

  search(q: string): Observable<Tarif[]> {
    return this.rechercherTarifs(q);
  }

  importerDocumentBNA(lignes: any[]): Observable<Tarif[]> {
    return this.http.post<Tarif[]>(
      `${this.apiUrl}/import`,
      lignes,
      { headers: this.headers }
    );
  }

  importBNA(lignes: any[]): Observable<Tarif[]> {
    return this.importerDocumentBNA(lignes);
  }

  // ── ANALYSE IA ────────────────────────────────────────────────

  analyserTarifIA(tarif: any): Observable<any> {
    return this.http.post(`${this.iaUrl}/analyser`, tarif);
  }

  analyserLotIA(tarifs: any[]): Observable<any[]> {
    return this.http.post<any[]>(`${this.iaUrl}/analyser-lot`, tarifs);
  }

  analyserParId(id: string): Observable<any> {
    return this.http.get(`${this.apiUrl}/${id}/analyser`);
  }

  analyserPreview(tarif: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/analyser-preview`, tarif);
  }

  recalculerScores(): Observable<any> {
    return this.http.post(`${this.apiUrl}/recalculer-scores`, {});
  }

  // ── CHATBOT ───────────────────────────────────────────────────

  poserQuestion(question: string): Observable<any> {
    return this.http.post(`${this.iaUrl}/chatbot`, { question });
  }

  getChatbotResponse(question: string): Observable<any> {
    return this.poserQuestion(question);
  }

  // ── PROFILS ───────────────────────────────────────────────────

  getProfilsTypes(): Observable<any> {
    return this.http.get(`${this.iaUrl}/profils`);
  }

  // ── NOTIFICATIONS ─────────────────────────────────────────────

  getNotifications(destinataire?: string, nonLues = false): Observable<any[]> {
    const params: string[] = [];
    if (destinataire) params.push(`destinataire=${encodeURIComponent(destinataire)}`);
    if (nonLues)      params.push('non_lues=true');
    const url = `${this.iaUrl}/api/notifications` + (params.length ? `?${params.join('&')}` : '');
    return this.http.get<any[]>(url);
  }

  countNotifications(destinataire: string): Observable<any> {
    return this.http.get(
      `${this.iaUrl}/api/notifications/count?destinataire=${encodeURIComponent(destinataire)}`
    );
  }

  marquerLue(notifId: string): Observable<any> {
    return this.http.put(`${this.iaUrl}/api/notifications/${notifId}/lire`, {});
  }

  marquerToutesLues(destinataire: string): Observable<any> {
    return this.http.put(
      `${this.iaUrl}/api/notifications/lire-toutes?destinataire=${encodeURIComponent(destinataire)}`,
      {}
    );
  }

  supprimerNotification(notifId: string): Observable<any> {
    return this.http.delete(`${this.iaUrl}/api/notifications/${notifId}`);
  }

  // ── COMPATIBILITÉ (anciens composants) ────────────────────────

  addCondition(payload: any): Observable<any> {
    return this.creerTarif(payload);
  }

  validateCondition(id: string): Observable<any> {
    return this.validerTarif(id);
  }

  rejectCondition(id: string): Observable<any> {
    return this.rejeterTarif(id, 'Rejeté');
  }

  getStats(): Observable<any> {
    return this.getStatistiques();
  }
}

// Re-export sous l'ancien nom pour les imports existants
export { DataService as TarifService };