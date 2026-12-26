// src/app/directeur/dashboard-directeur.service.ts
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, forkJoin, map } from 'rxjs';

export interface CategorieStats {
  nom: string;
  count: number;
  pourcentage: number;
  couleur: string;
}

export interface ModificationRecente {
  id: string;
  natureOperation: string;
  tarif: string;
  ancienTarif?: string;
  statut: string;
  modifiePar: string;
  dateModification: string;
  type: string;   // 'modification' | 'soumission' | 'validation' | 'rejet' | 'publication'
}

export interface TarifAlerte {
  id: string;
  natureOperation: string;
  categorie: string;
  tarif: string;
  scoreIA: number;
  statut: string;
}

export interface DashboardStats {
  // KPIs
  total_tarifs: number;
  en_attente: number;
  valides: number;
  publies: number;
  brouillon: number;
  rejetes: number;
  alertes_ia: number;
  score_moyen: number;
  nouveaux_ce_mois: number;

  // Aujourd'hui (depuis le router Directeur)
  approuves_aujourd_hui: number;
  rejetes_aujourd_hui: number;

  // Répartition catégories
  par_categorie: CategorieStats[];

  // Modifications récentes
  modifications_recentes: ModificationRecente[];

  // Alertes IA
  tarifs_alertes: TarifAlerte[];
}

const COULEURS_CAT: Record<string, string> = {
  'opérations sur effets':    '#0F6E56',
  'opérations par chèques':   '#2563eb',
  'virements & prélèvements': '#7c3aed',
  'opérations diverses':      '#f59e0b',
};

function getCouleur(cat: string): string {
  const key = cat.toLowerCase().trim();
  for (const k of Object.keys(COULEURS_CAT)) {
    if (key.includes(k.split(' ')[0])) return COULEURS_CAT[k];
  }
  return '#94a3b8';
}

function detecterType(tarif: any): string {
  const statut = (tarif.statut || '').toLowerCase();
  if (statut === 'publie')     return 'publication';
  if (statut === 'valide')     return 'validation';
  if (statut === 'en_attente') return 'soumission';
  if (statut === 'rejete')     return 'rejet';
  return 'modification';
}

@Injectable({ providedIn: 'root' })
export class DashboardDirecteurService {

  // FastAPI (port 8000) — source unique de vérité pour les tarifs
  private readonly api = 'http://localhost:8000';

  constructor(private http: HttpClient) {}

  getDashboardStats(): Observable<DashboardStats> {
    return forkJoin({
      tous:       this.http.get<any[]>(`${this.api}/api/tarifs`),
      stats:      this.http.get<any>(`${this.api}/api/tarifs/statistiques`),
      stats_dir:  this.http.get<any>(`${this.api}/api/directeur/stats`),
      alertes:    this.http.get<any[]>(`${this.api}/api/tarifs?scoreIA=low&limit=10`),
    }).pipe(
      map(({ tous, stats, stats_dir, alertes }) => {

        // ── Score moyen ─────────────────────────────────────────
        const scores = tous
          .map((t: any) => t.scoreIA)
          .filter((s: any) => s != null && !isNaN(s));
        const score_moyen = scores.length
          ? scores.reduce((a: number, b: number) => a + b, 0) / scores.length
          : 0;

        // ── Nouveaux ce mois ────────────────────────────────────
        const debutMois = new Date();
        debutMois.setDate(1); debutMois.setHours(0, 0, 0, 0);
        const nouveaux_ce_mois = tous.filter((t: any) => {
          const d = new Date(t.dateModification || '');
          return d >= debutMois;
        }).length;

        // ── Répartition par catégorie ───────────────────────────
        const catMap: Record<string, number> = {};
        tous.forEach((t: any) => {
          const c = (t.categorie || 'Autres').toLowerCase().trim();
          catMap[c] = (catMap[c] || 0) + 1;
        });
        const total = tous.length || 1;
        const par_categorie: CategorieStats[] = Object.entries(catMap)
          .sort(([, a], [, b]) => b - a)
          .map(([nom, count]) => ({
            nom: nom.charAt(0).toUpperCase() + nom.slice(1),
            count,
            pourcentage: Math.round((count / total) * 100),
            couleur: getCouleur(nom),
          }));

        // ── Modifications récentes (20 dernières) ───────────────
        const triees = [...tous]
          .filter((t: any) => t.dateModification)
          .sort((a: any, b: any) =>
            new Date(b.dateModification).getTime() - new Date(a.dateModification).getTime()
          )
          .slice(0, 20);

        const modifications_recentes: ModificationRecente[] = triees.map((t: any) => {
          const hist = (t.historique || []);
          const dernierHist = hist.length > 0 ? hist[hist.length - 1] : null;
          return {
            id:               t.id,
            natureOperation:  t.natureOperation,
            tarif:            t.tarif,
            ancienTarif:      dernierHist?.ancienTarif || null,
            statut:           t.statut || 'BROUILLON',
            modifiePar:       t.modifiePar || 'Système',
            dateModification: t.dateModification,
            type:             detecterType(t),
          };
        });

        // ── Alertes IA ──────────────────────────────────────────
        const tarifs_alertes: TarifAlerte[] = (alertes || [])
          .filter((t: any) => (t.scoreIA ?? 100) < 60)
          .slice(0, 8)
          .map((t: any) => ({
            id:             t.id,
            natureOperation:t.natureOperation,
            categorie:      t.categorie,
            tarif:          t.tarif,
            scoreIA:        t.scoreIA ?? 0,
            statut:         t.statut,
          }));

        return {
          total_tarifs:         tous.length,
          en_attente:           stats.enAttente   ?? 0,
          valides:              stats.valide       ?? 0,
          publies:              stats.publie       ?? 0,
          brouillon:            stats.brouillon    ?? 0,
          rejetes:              stats.rejete       ?? 0,
          alertes_ia:           stats.alertesIA    ?? 0,
          score_moyen:          Math.round(score_moyen * 10) / 10,
          nouveaux_ce_mois,
          approuves_aujourd_hui: stats_dir.approuves_aujourd_hui ?? 0,
          rejetes_aujourd_hui:   stats_dir.rejetes_aujourd_hui   ?? 0,
          par_categorie,
          modifications_recentes,
          tarifs_alertes,
        } as DashboardStats;
      })
    );
  }
}