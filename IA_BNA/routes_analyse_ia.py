from fastapi import APIRouter, Query, HTTPException
from typing import Optional
from datetime import datetime, timedelta
from collections import defaultdict
import re

def create_analyse_ia_router(tarifs_db: list):
    router = APIRouter(prefix="/api/auditeur/analyse-ia", tags=["Auditeur - Analyse IA"])

    # ── Helper : parser une valeur tarifaire numérique ───────────
    def _extraire_valeur(tarif_str: str) -> Optional[float]:
        if not tarif_str:
            return None
        t = tarif_str.strip().upper()
        if t == "FRANCO":
            return 0.0
        m = re.search(r'(\d+[,.]?\d*)', t.replace(',', '.'))
        return float(m.group(1)) if m else None

    # ── Helper : filtrer par période ─────────────────────────────
    def _tarifs_periode(date_debut: str, date_fin: str) -> list:
        try:
            dt_debut = datetime.fromisoformat(date_debut + "T00:00:00")
            dt_fin   = datetime.fromisoformat(date_fin   + "T23:59:59")
        except ValueError:
            raise HTTPException(status_code=400, detail="Format date invalide (YYYY-MM-DD).")

        result = []
        for t in tarifs_db:
            dm = t.get("dateModification", "")
            if not dm:
                continue
            try:
                if dt_debut <= datetime.fromisoformat(dm[:19]) <= dt_fin:
                    result.append(t)
            except ValueError:
                continue
        return result

    # ════════════════════════════════════════════════════════════
    # ENDPOINT PRINCIPAL : analyse complète
    # ════════════════════════════════════════════════════════════
    @router.get("")
    def analyser_periode(
        date_debut: str = Query(..., description="YYYY-MM-DD"),
        date_fin:   str = Query(..., description="YYYY-MM-DD"),
    ):
        tarifs = _tarifs_periode(date_debut, date_fin)
        total  = len(tarifs)

        if total == 0:
            return {
                "periode":        {"debut": date_debut, "fin": date_fin},
                "total_analyses": 0,
                "score_risque_global": 0,
                "niveau_risque": "FAIBLE",
                "anomalies":     [],
                "comportements": [],
                "ecarts":        [],
                "validations_rapides": [],
                "resume":        "Aucun tarif trouvé sur cette période."
            }

        anomalies        = []
        comportements    = []
        ecarts           = []
        validations_rap  = []
        score_risque     = 0

        # ── ANALYSE 1 : Responsables trop actifs ─────────────────
        compteur_resp = defaultdict(list)
        for t in tarifs:
            u = t.get("modifiePar", "Inconnu")
            compteur_resp[u].append(t)

        total_moy = total / max(len(compteur_resp), 1)
        for user, liste in compteur_resp.items():
            cnt  = len(liste)
            ratio = cnt / total_moy if total_moy > 0 else 0
            if cnt >= 10 and ratio >= 2.5:
                niveau = "CRITIQUE" if ratio >= 4.0 else "ELEVE"
                score_risque += 30 if niveau == "CRITIQUE" else 15
                comportements.append({
                    "type":        "CONCENTRATION_MODIFICATIONS",
                    "niveau":      niveau,
                    "responsable": user,
                    "nb_modifications": cnt,
                    "ratio_vs_moyenne": round(ratio, 2),
                    "detail": (
                        f"{user} a effectue {cnt} modifications "
                        f"({round(ratio, 1)}x la moyenne de "
                        f"{round(total_moy, 1)}). "
                        f"Concentration anormale d'activite."
                    ),
                    "tarifs_concernes": [
                        t.get("natureOperation", "")[:50]
                        for t in liste[:5]
                    ]
                })

        # ── ANALYSE 2 : Écarts tarifaires extrêmes ───────────────
        for t in tarifs:
            historique = t.get("historique", [])
            if not historique:
                continue

            valeur_actuelle = _extraire_valeur(t.get("tarif", ""))
            if valeur_actuelle is None:
                continue

            for h in historique:
                ancien_str = h.get("ancienTarif", "")
                if not ancien_str:
                    continue
                valeur_ancienne = _extraire_valeur(ancien_str)
                if valeur_ancienne is None or valeur_ancienne == 0:
                    continue

                ratio = valeur_actuelle / valeur_ancienne
                if ratio > 3.0 or ratio < 0.1:
                    pct    = abs(ratio - 1) * 100
                    sens   = "hausse" if ratio > 1 else "baisse"
                    niveau = "CRITIQUE" if (ratio > 5.0 or ratio < 0.05) else "ELEVE"
                    score_risque += 25 if niveau == "CRITIQUE" else 12

                    ecarts.append({
                        "type":             "ECART_TARIFAIRE_EXTREME",
                        "niveau":           niveau,
                        "tarif_id":         t.get("id", ""),
                        "designation":      t.get("natureOperation", "")[:60],
                        "categorie":        t.get("categorie", ""),
                        "valeur_ancienne":  ancien_str,
                        "valeur_nouvelle":  t.get("tarif", ""),
                        "ratio":            round(ratio, 3),
                        "variation_pct":    round(pct, 1),
                        "sens":             sens,
                        "modifie_par":      h.get("modifiePar", t.get("modifiePar", "Inconnu")),
                        "detail": (
                            f"Variation extreme en {sens} de {round(pct, 0)}% : "
                            f"{ancien_str} -> {t.get('tarif', '')} "
                            f"(ratio x{round(ratio, 2)})"
                        )
                    })

        # ── ANALYSE 3 : Score IA critique ────────────────────────
        for t in tarifs:
            score = t.get("scoreIA")
            if score is not None and score < 40:
                niveau = "CRITIQUE" if score < 20 else "ELEVE"
                score_risque += 20 if niveau == "CRITIQUE" else 8
                anomalies.append({
                    "type":        "SCORE_IA_CRITIQUE",
                    "niveau":      niveau,
                    "tarif_id":    t.get("id", ""),
                    "designation": t.get("natureOperation", "")[:60],
                    "categorie":   t.get("categorie", ""),
                    "score_ia":    round(score, 1),
                    "statut":      t.get("statut", ""),
                    "modifie_par": t.get("modifiePar", "Inconnu"),
                    "detail": (
                        f"Score IA de {round(score, 1)}/100 — "
                        f"tarif {t.get('statut', '')} avec coherence insuffisante. "
                        f"Revision obligatoire."
                    )
                })

        # ── ANALYSE 4 : Tarifs publiés avec score faible ─────────
        for t in tarifs:
            score  = t.get("scoreIA")
            statut = t.get("statut", "")
            if statut == "PUBLIE" and score is not None and score < 60:
                score_risque += 20
                anomalies.append({
                    "type":        "PUBLICATION_SCORE_INSUFFISANT",
                    "niveau":      "CRITIQUE",
                    "tarif_id":    t.get("id", ""),
                    "designation": t.get("natureOperation", "")[:60],
                    "categorie":   t.get("categorie", ""),
                    "score_ia":    round(score, 1),
                    "statut":      statut,
                    "modifie_par": t.get("modifiePar", "Inconnu"),
                    "detail": (
                        f"Tarif PUBLIE avec score IA de {round(score, 1)}/100 "
                        f"(seuil minimum : 60). Publication non conforme."
                    )
                })

        # ── ANALYSE 5 : Modifications en dehors heures ouvrables ─
        for t in tarifs:
            dm = t.get("dateModification", "")
            if not dm:
                continue
            try:
                dt = datetime.fromisoformat(dm[:19])
                heure = dt.hour
                jour  = dt.weekday()   # 5=sam, 6=dim
                if jour >= 5 or heure < 7 or heure >= 20:
                    type_anomalie = (
                        "MODIFICATION_WEEK_END" if jour >= 5
                        else "MODIFICATION_HORS_HEURES"
                    )
                    anomalies.append({
                        "type":        type_anomalie,
                        "niveau":      "MOYEN",
                        "tarif_id":    t.get("id", ""),
                        "designation": t.get("natureOperation", "")[:60],
                        "date_modification": dm[:16],
                        "heure":       f"{heure:02d}h{dt.minute:02d}",
                        "jour":        ["Lun","Mar","Mer","Jeu","Ven","Sam","Dim"][jour],
                        "modifie_par": t.get("modifiePar", "Inconnu"),
                        "detail": (
                            f"Modification effectuee le "
                            f"{['Lundi','Mardi','Mercredi','Jeudi','Vendredi','Samedi','Dimanche'][jour]} "
                            f"a {heure:02d}h{dt.minute:02d} par {t.get('modifiePar','Inconnu')}."
                        )
                    })
                    score_risque += 5
            except ValueError:
                continue

        # ── ANALYSE 6 : Validations trop rapides (< 10 min) ──────
        for t in tarifs:
            historique = t.get("historique", [])
            dm_str     = t.get("dateModification", "")
            if not dm_str or not historique:
                continue
            try:
                dt_modif = datetime.fromisoformat(dm_str[:19])
                for h in historique:
                    date_h_str = h.get("dateModification", h.get("date", ""))
                    if not date_h_str:
                        continue
                    dt_h = datetime.fromisoformat(date_h_str[:19])
                    delta_min = abs((dt_modif - dt_h).total_seconds()) / 60
                    if delta_min < 10 and t.get("statut") in ("VALIDE", "PUBLIE"):
                        score_risque += 15
                        validations_rap.append({
                            "type":        "VALIDATION_TROP_RAPIDE",
                            "niveau":      "ELEVE",
                            "tarif_id":    t.get("id", ""),
                            "designation": t.get("natureOperation", "")[:60],
                            "statut":      t.get("statut", ""),
                            "delai_minutes": round(delta_min, 1),
                            "modifie_par": t.get("modifiePar", "Inconnu"),
                            "detail": (
                                f"Validation en {round(delta_min, 1)} minute(s) apres modification. "
                                f"Delai anormalement court — verifier l'independance du validateur."
                            )
                        })
                        break
            except ValueError:
                continue

        # ── Score global et niveau de risque ─────────────────────
        score_risque = min(score_risque, 100)
        if score_risque >= 70:
            niveau_risque = "CRITIQUE"
        elif score_risque >= 40:
            niveau_risque = "ELEVE"
        elif score_risque >= 15:
            niveau_risque = "MOYEN"
        else:
            niveau_risque = "FAIBLE"

        # ── Résumé textuel ────────────────────────────────────────
        total_alertes = len(anomalies) + len(comportements) + len(ecarts) + len(validations_rap)
        if total_alertes == 0:
            resume = f"Aucune anomalie detectee sur {total} tarifs analyses. Periode conforme."
        else:
            resume = (
                f"{total_alertes} signal(aux) detecte(s) sur {total} tarifs : "
                f"{len(anomalies)} anomalie(s), "
                f"{len(comportements)} comportement(s) suspect(s), "
                f"{len(ecarts)} ecart(s) extreme(s), "
                f"{len(validations_rap)} validation(s) rapide(s)."
            )

        return {
            "periode":             {"debut": date_debut, "fin": date_fin},
            "total_analyses":      total,
            "score_risque_global": score_risque,
            "niveau_risque":       niveau_risque,
            "anomalies":           anomalies,
            "comportements":       comportements,
            "ecarts":              ecarts,
            "validations_rapides": validations_rap,
            "resume":              resume,
            "stats": {
                "nb_anomalies":          len(anomalies),
                "nb_comportements":      len(comportements),
                "nb_ecarts":             len(ecarts),
                "nb_validations_rap":    len(validations_rap),
                "total_signaux":         total_alertes,
                "critiques": sum(
                    1 for x in (anomalies + comportements + ecarts + validations_rap)
                    if x.get("niveau") == "CRITIQUE"
                ),
                "eleves": sum(
                    1 for x in (anomalies + comportements + ecarts + validations_rap)
                    if x.get("niveau") == "ELEVE"
                ),
            }
        }

    return router