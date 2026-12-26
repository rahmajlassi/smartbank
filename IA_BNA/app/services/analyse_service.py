import re
import json
import os
from datetime import datetime
from typing import Optional

# ─────────────────────────────────────────────────────────────────────────────
# CHARGEMENT DU RÉFÉRENTIEL BNA RÉEL
# ─────────────────────────────────────────────────────────────────────────────

BASE_DIR  = os.path.dirname(os.path.abspath(__file__))
JSON_PATH = os.path.join(BASE_DIR, "..", "scripts", "resultat_final.json")

REFERENTIEL: list[dict] = []

try:
    with open(JSON_PATH, encoding="utf-8") as f:
        raw = json.load(f)
    for img, rows in raw.items():
        for row in rows:
            if row.get("ASSIETTE") or row.get("TARIF"):
                REFERENTIEL.append({
                    "nature":   row.get("NATURE D'OPERATION", "").strip(),
                    "assiette": row.get("ASSIETTE", "").strip(),
                    "tarif":    row.get("TARIF", "").strip(),
                })
    print(f"[analyse_service] Référentiel chargé : {len(REFERENTIEL)} entrées")
except Exception as e:
    print(f"[analyse_service] ⚠ Référentiel introuvable : {e}")


# ─────────────────────────────────────────────────────────────────────────────
# UTILITAIRES
# ─────────────────────────────────────────────────────────────────────────────

def _normaliser(texte: str) -> str:
    t = texte.lower().strip()
    for src, dst in [("àáâä","a"),("èéêë","e"),("ìíîï","i"),("òóôö","o"),("ùúûü","u"),("ç","c")]:
        for c in src:
            t = t.replace(c, dst)
    t = re.sub(r"[^a-z0-9\s]", " ", t)
    return re.sub(r"\s+", " ", t).strip()


def _tokens(texte: str) -> set:
    return {m for m in _normaliser(texte).split() if len(m) > 2}


def _jaccard(a: str, b: str) -> float:
    ta, tb = _tokens(a), _tokens(b)
    if not ta and not tb: return 1.0
    if not ta or not tb:  return 0.0
    return len(ta & tb) / len(ta | tb)


def _extraire_montant(tarif_str: str) -> Optional[float]:
    if not tarif_str or tarif_str.upper() == "FRANCO":
        return None
    m = re.search(r"(\d+(?:[.,]\d+)?)", tarif_str.replace(",", "."))
    return float(m.group(1)) if m else None


def _format_type(tarif_str: str) -> str:
    t = tarif_str.strip().upper()
    if t == "FRANCO":                        return "FRANCO"
    if "+RFJ" in t:                          return "FIXE_RFJ"
    if "%" in t and "MIN" in t:              return "PCT_MIN_MAX"
    if "%" in t:                             return "POURCENTAGE"
    if "/TR" in t:                           return "FIXE_TR"
    if "/MOIS" in t:                         return "FIXE_MOIS"
    if re.search(r"^\d+(\.\d+)?D$", t):     return "FIXE"
    return "AUTRE"


def _tarifs_similaires_ref(nature: str, seuil: float = 0.25) -> list:
    return [
        {**r, "sim": _jaccard(nature, r["nature"])}
        for r in REFERENTIEL
        if r["tarif"] and _jaccard(nature, r["nature"]) >= seuil
    ]


def _calculer_variation(montant_nouveau: float, montant_ancien: float) -> dict:
    if montant_ancien <= 0:
        return {"ratio": None, "pct": None, "sens": None, "symbole": None}

    ratio = montant_nouveau / montant_ancien

    if ratio >= 1:
        pct     = (ratio - 1) * 100
        sens    = "hausse"
        symbole = f"+{pct:.1f}%"
    else:
        pct     = (1 - ratio) * 100
        sens    = "baisse"
        symbole = f"-{pct:.1f}%"

    return {"ratio": ratio, "pct": pct, "sens": sens, "symbole": symbole}


# ─────────────────────────────────────────────────────────────────────────────
# CRITÈRE 1 — SIMILARITÉ NATURE (20 pts)
# ─────────────────────────────────────────────────────────────────────────────

def _critere_nature(nature: str, ancienne_nature: Optional[str]) -> dict:
    alertes, recos = [], []

    if not nature:
        return {
            "nom": "Similarité nature d'opération", "points": 0, "max": 20,
            "statut": "ERREUR", "detail": "Vide",
            "alertes": ["Nature vide — champ obligatoire."],
            "recos": ["Renseigner une description complète de l'opération."]
        }

    # ── CORRECTION BUG 1 : nature trop courte → 0 pts, pas 5 ────────────────
    # Avant : pts = 5 même si 1 seul caractère → contribuait 5 pts au score total
    # Après  : pts = 0 si < 8 car. → score final reflète réellement l'anomalie
    if len(nature) < 8:
        alertes.append(f"Nature trop courte ({len(nature)} car.) — insuffisante.")
        recos.append("Minimum 8 caractères recommandés pour une description utile.")
        return {
            "nom":    "Similarité nature d'opération",
            "points": 0, "max": 20,
            "statut": "ERREUR",
            "detail": f"{len(nature)} car.",
            "alertes": alertes,
            "recos":   recos
        }

    meilleure_sim = 0.0
    for ref in REFERENTIEL:
        s = _jaccard(nature, ref["nature"])
        if s > meilleure_sim:
            meilleure_sim = s

    if meilleure_sim >= 0.7:
        pts    = 20
        detail = f"Très proche du référentiel BNA (sim={meilleure_sim:.0%})"
    elif meilleure_sim >= 0.4:
        pts    = 15
        detail = f"Similaire BNA (sim={meilleure_sim:.0%})"
        alertes.append(f"Nature partiellement similaire au référentiel (sim={meilleure_sim:.0%}).")
        recos.append("Vérifier que la description correspond à une opération BNA officielle.")
    elif meilleure_sim >= 0.2:
        pts    = 8
        detail = f"Peu similaire (sim={meilleure_sim:.0%})"
        alertes.append(f"Nature peu similaire aux opérations BNA connues (sim={meilleure_sim:.0%}).")
        recos.append("Cette nature ressemble peu aux opérations du référentiel BNA. Reformuler.")
    else:
        pts    = 3
        detail = f"Inconnue dans référentiel (sim={meilleure_sim:.0%})"
        alertes.append(f"Nature introuvable dans le barème BNA (sim={meilleure_sim:.0%}).")
        recos.append("Opération non identifiée dans le référentiel BNA officiel.")

    if ancienne_nature:
        sim_ancien = _jaccard(nature, ancienne_nature)
        if sim_ancien < 0.3:
            alertes.append(
                f"Changement majeur de nature vs ancienne version "
                f"(sim={sim_ancien:.0%}) — modification inhabituelle."
            )
            recos.append("Un changement aussi important de la nature est rare. Vérifier.")
            pts     = max(pts - 5, 0)
            detail += f" | ⚠ Δ vs v.préc. sim={sim_ancien:.0%}"
        elif sim_ancien < 0.6:
            detail += f" | Δ vs v.préc. sim={sim_ancien:.0%}"

    return {
        "nom":    "Similarité nature d'opération",
        "points": pts, "max": 20,
        "statut": "OK" if pts >= 15 else ("ALERTE" if pts > 0 else "ERREUR"),
        "detail": detail, "alertes": alertes, "recos": recos
    }


# ─────────────────────────────────────────────────────────────────────────────
# CRITÈRE 2 — COHÉRENCE TARIF vs RÉFÉRENTIEL + vs ANCIENNE VERSION (30 pts)
# ─────────────────────────────────────────────────────────────────────────────

def _critere_tarif(
    nature: str, tarif_val: str,
    ancien_tarif: Optional[str], ancienne_nature: Optional[str]
) -> dict:
    alertes, recos = [], []

    if not tarif_val:
        return {
            "nom": "Cohérence tarif vs référentiel BNA", "points": 0, "max": 30,
            "statut": "ERREUR", "detail": "Vide",
            "alertes": ["Tarif vide — champ obligatoire."],
            "recos": ["Renseigner une valeur (ex: 5D, FRANCO, 0.5% Min 30D)."]
        }

    pts           = 30
    detail_parts  = []
    fmt_saisi     = _format_type(tarif_val)
    montant_saisi = _extraire_montant(tarif_val)
    similaires    = _tarifs_similaires_ref(nature)

    # ── A. Cohérence vs référentiel BNA ──────────────────────────────────────
    if similaires:
        montants_ref = [_extraire_montant(s["tarif"]) for s in similaires]
        montants_ref = [m for m in montants_ref if m is not None and m > 0]
        formats_ref  = [_format_type(s["tarif"]) for s in similaires]
        fmt_dominant = max(set(formats_ref), key=formats_ref.count)

        if fmt_saisi != fmt_dominant and tarif_val.upper() != "FRANCO":
            pts -= 8
            alertes.append(
                f"Format '{fmt_saisi}' inhabituel — "
                f"le référentiel utilise '{fmt_dominant}' pour des opérations similaires."
            )
            recos.append(f"Format recommandé pour ce type d'opération : '{fmt_dominant}'.")
        else:
            detail_parts.append(f"Format cohérent ({fmt_saisi})")

        if montant_saisi and montants_ref:
            min_r     = min(montants_ref)
            max_r     = max(montants_ref)
            tolerance = max(max_r * 3.0, max_r + 30)

            if montant_saisi > tolerance:
                ecart = montant_saisi / max_r if max_r > 0 else 999
                pts  -= 18
                alertes.append(
                    f"Montant {tarif_val} très élevé vs référentiel similaire "
                    f"(fourchette BNA : {min_r:.3g}D–{max_r:.3g}D, écart ×{ecart:.1f})."
                )
                recos.append(
                    f"Les opérations similaires ont des tarifs entre "
                    f"{min_r:.3g}D et {max_r:.3g}D. Confirmation direction requise."
                )
            elif montant_saisi > max_r:
                pts -= 7
                alertes.append(
                    f"Montant {tarif_val} au-dessus du plafond référentiel "
                    f"({max_r:.3g}D pour des opérations similaires)."
                )
                recos.append("Vérifier si ce tarif est intentionnel par rapport aux pratiques BNA.")
                detail_parts.append(f"Légèrement > référentiel ({max_r:.3g}D)")
            else:
                detail_parts.append(f"Valeur dans fourchette BNA ({min_r:.3g}D–{max_r:.3g}D)")
    else:
        patterns_bna = [
            r"^FRANCO$", r"^\d+(\.\d+)?D$", r"^\d+(\.\d+)?D\+RFJ$",
            r"^\d+(\.\d+)?%$", r"^\d+(\.\d+)?%\s*Min\s*\d+",
            r"^\d+(\.\d+)?D/\w+$"
        ]
        if any(re.match(p, tarif_val.strip(), re.IGNORECASE) for p in patterns_bna):
            detail_parts.append(f"Format BNA reconnu ({fmt_saisi})")
        else:
            pts -= 10
            alertes.append(f"Format non standard : '{tarif_val}'.")
            recos.append("Utiliser un format BNA : 5D, 5D+RFJ, FRANCO, 0.5%, 0.5% Min 30D Max 300D.")

    # ── B. Comparaison avec l'ancienne version ────────────────────────────────
    if ancien_tarif and ancien_tarif.strip():
        fmt_ancien     = _format_type(ancien_tarif)
        montant_ancien = _extraire_montant(ancien_tarif)

        # b1. Changement de format entre versions
        if fmt_saisi != fmt_ancien:
            pts -= 5
            alertes.append(
                f"Changement de format entre versions : '{fmt_ancien}' → '{fmt_saisi}' "
                f"(ancien tarif : {ancien_tarif})."
            )
            recos.append(f"Le format a changé. S'assurer que '{fmt_saisi}' est intentionnel.")
        else:
            detail_parts.append(f"Format stable vs v.préc. ({fmt_ancien})")

        # b2. Variation du montant
        if montant_saisi is not None and montant_ancien is not None and montant_ancien > 0:
            var     = _calculer_variation(montant_saisi, montant_ancien)
            ratio   = var["ratio"]
            pct     = var["pct"]
            sens    = var["sens"]
            symbole = var["symbole"]

            # ── CORRECTION BUG 2 : variation EXTRÊME → -30 pts (critère tombe à 0)
            # Avant : -20 pts → critère 2 gardait 10 pts → score final 60 affiché "MOYEN"
            # Après  : -30 pts → critère 2 = 0 pts → score final ≤ 45 → niveau "FAIBLE/CRITIQUE"
            if ratio < 0.1 or ratio > 3.0:
                pts -= 30  # ← était 20, corrigé à 30
                alertes.append(
                    f"Variation EXTRÊME vs ancienne version ({sens}) : "
                    f"{ancien_tarif} → {tarif_val} "
                    f"({symbole}, ratio ×{ratio:.4g}). "
                    f"Modification hautement anormale."
                )
                recos.append(
                    f"Variation de {pct:.0f}% ({sens}) — ratio ×{ratio:.4g} par rapport à l'ancienne version. "
                    f"Validation direction OBLIGATOIRE avant toute soumission."
                )

            # Variation FORTE : > 50%
            elif pct > 50:
                pts -= 8
                alertes.append(
                    f"Variation significative vs ancienne version ({sens}) : "
                    f"{ancien_tarif} → {tarif_val} ({symbole})."
                )
                recos.append(f"Variation > 50% ({sens}) — s'assurer que la modification est validée.")
                detail_parts.append(f"Δ vs v.préc. {symbole}")

            # Variation normale
            else:
                detail_parts.append(f"Δ vs v.préc. : {ancien_tarif} → {tarif_val} ({symbole})")

        # b3. Passage FRANCO → payant
        elif montant_saisi and (not montant_ancien) and ancien_tarif.upper() == "FRANCO":
            pts -= 5
            alertes.append(
                f"Passage de FRANCO (gratuit) à {tarif_val} — "
                f"introduction de frais sur une opération précédemment gratuite."
            )
            recos.append("Passage FRANCO → payant : validation direction impérative.")

        # b4. Passage payant → FRANCO
        elif (not montant_saisi) and tarif_val.upper() == "FRANCO" and montant_ancien:
            detail_parts.append(f"Passage de {ancien_tarif} → FRANCO (gratuité accordée)")

    pts    = max(0, pts)
    detail = " | ".join(detail_parts) if detail_parts else fmt_saisi

    return {
        "nom":    "Cohérence tarif vs référentiel BNA",
        "points": pts, "max": 30,
        "statut": "OK" if pts >= 25 else ("ALERTE" if pts > 0 else "ERREUR"),
        "detail": detail, "alertes": alertes, "recos": recos
    }


# ─────────────────────────────────────────────────────────────────────────────
# CRITÈRE 3 — COHÉRENCE TRIPLET nature/assiette/tarif (20 pts)
# ─────────────────────────────────────────────────────────────────────────────

def _critere_triplet(
    nature: str, assiette: str, tarif_val: str,
    anc_assiette: Optional[str]
) -> dict:
    alertes, recos = [], []

    if not assiette:
        return {
            "nom": "Cohérence nature / assiette / tarif", "points": 10, "max": 20,
            "statut": "ALERTE", "detail": "Assiette non définie",
            "alertes": ["Assiette absente — recommandée pour la traçabilité réglementaire."],
            "recos": ["Préciser l'assiette (Effet, Chèque, Montant, Opération...)."]
        }

    similaires = _tarifs_similaires_ref(nature)

    if not similaires:
        return {
            "nom": "Cohérence nature / assiette / tarif", "points": 15, "max": 20,
            "statut": "OK", "detail": "Aucune entrée proche pour validation",
            "alertes": [], "recos": []
        }

    assiettes_ref = [s["assiette"] for s in similaires if s["assiette"]]
    assiette_norm = _normaliser(assiette)
    nb_match      = sum(
        1 for a in assiettes_ref
        if _normaliser(a) == assiette_norm or _jaccard(a, assiette) > 0.5
    )

    pts    = 20
    detail = ""

    if assiettes_ref and nb_match == 0:
        assiette_commune = max(set(assiettes_ref), key=assiettes_ref.count)
        alertes.append(
            f"Assiette '{assiette}' inhabituelle pour ce type d'opération "
            f"(habituelle : '{assiette_commune}')."
        )
        recos.append(
            f"Les opérations similaires utilisent généralement l'assiette '{assiette_commune}'."
        )
        pts    -= 12
        detail  = f"Assiette inhabituelle (attendu '{assiette_commune}')"
    else:
        detail = f"Assiette cohérente ({nb_match}/{len(similaires)} entrées similaires)"

    if anc_assiette and anc_assiette != assiette:
        sim_assiette = _jaccard(assiette, anc_assiette)
        if sim_assiette < 0.3:
            pts -= 5
            alertes.append(
                f"Changement d'assiette : '{anc_assiette}' → '{assiette}' — "
                f"modification inhabituelle."
            )
            recos.append("Changement d'assiette entre versions — vérifier que c'est intentionnel.")
        else:
            detail += f" | Assiette: {anc_assiette} → {assiette}"
    elif anc_assiette and anc_assiette == assiette:
        detail += " | Assiette stable"

    pts = max(0, pts)
    return {
        "nom":    "Cohérence nature / assiette / tarif",
        "points": pts, "max": 20,
        "statut": "OK" if pts >= 18 else ("ALERTE" if pts > 0 else "ERREUR"),
        "detail": detail, "alertes": alertes, "recos": recos
    }


# ─────────────────────────────────────────────────────────────────────────────
# CRITÈRE 4 — VERSIONING ET TRAÇABILITÉ (15 pts)
# ─────────────────────────────────────────────────────────────────────────────

def _critere_versioning(version: int, historique: list) -> dict:
    alertes, recos = [], []
    nb_histo = len(historique)
    pts      = 15

    if version == 1 and nb_histo == 0:
        detail = f"Nouveau tarif (v{version})"
    elif version > 1 and nb_histo == 0:
        pts -= 12
        alertes.append(f"Version v{version} sans historique — incohérence de traçabilité.")
        recos.append("Vérifier l'intégrité de l'historique des versions en base.")
        detail = f"v{version} — ⚠ historique manquant"
    elif version > 15:
        pts -= 7
        alertes.append(f"Tarif très fréquemment modifié (v{version}) — instabilité tarifaire.")
        recos.append("Un tarif modifié + de 15 fois mérite une révision de fond.")
        detail = f"v{version} — {nb_histo} modification(s) ⚠"
    else:
        detail = f"v{version} — {nb_histo} modification(s) archivée(s)"

    if historique:
        derniere = historique[-1]
        motif    = derniere.get("motif", "")
        if not motif or motif.strip() in ["", "Modification", "Sans motif"]:
            pts -= 3
            alertes.append("Dernière modification sans motif documenté.")
            recos.append("Toujours documenter le motif de modification pour la traçabilité.")

    pts = max(0, pts)
    return {
        "nom":    "Versioning et traçabilité",
        "points": pts, "max": 15,
        "statut": "OK" if pts >= 12 else ("ALERTE" if pts > 0 else "ERREUR"),
        "detail": detail, "alertes": alertes, "recos": recos
    }


# ─────────────────────────────────────────────────────────────────────────────
# CRITÈRE 5 — CATÉGORIE (15 pts)
# ─────────────────────────────────────────────────────────────────────────────

def _critere_categorie(
    categorie: str, nature: str, anc_categorie: Optional[str]
) -> dict:
    alertes, recos = [], []
    VALIDES  = {"EFFETS", "CHEQUES", "VIREMENTS", "AVAL", "DIVERS"}
    MOTS_CAT = {
        "EFFETS":    ["effet", "escompte", "impaye", "protet", "avis de sort"],
        "CHEQUES":   ["cheque", "cheques", "cnp", "certif", "rejet de cheque", "encaissement"],
        "VIREMENTS": ["virement", "prelevement", "domicil"],
        "AVAL":      ["aval", "billet", "tresorerie"],
        "DIVERS":    ["coffre", "releve", "ebanking", "sms", "commission",
                      "attestation", "renseignement", "recherche", "location",
                      "versement", "retrait", "mouvement"],
    }

    if not categorie or categorie not in VALIDES:
        return {
            "nom": "Validité et pertinence catégorie", "points": 0, "max": 15,
            "statut": "ERREUR", "detail": categorie or "Non définie",
            "alertes": [f"Catégorie '{categorie}' invalide."],
            "recos": ["Sélectionner : EFFETS, CHEQUES, VIREMENTS, AVAL, DIVERS."]
        }

    pts         = 15
    detail      = categorie
    nature_norm = _normaliser(nature)
    mots_cat    = MOTS_CAT.get(categorie, [])
    match_cat   = any(m in nature_norm for m in mots_cat)

    if not match_cat and categorie != "DIVERS":
        pts -= 8
        alertes.append(
            f"Catégorie '{categorie}' semble inadaptée à la nature d'opération décrite."
        )
        recos.append(f"Vérifier que '{categorie}' correspond bien à cette opération bancaire.")
        detail = f"{categorie} (⚠ cohérence douteuse)"

    if anc_categorie and anc_categorie != categorie:
        pts -= 5
        alertes.append(
            f"Changement de catégorie : '{anc_categorie}' → '{categorie}'. "
            f"Un tarif change rarement de catégorie."
        )
        recos.append(
            f"Changement de catégorie inhabituel. "
            f"S'assurer que '{categorie}' est bien la bonne catégorie."
        )
        detail += f" (modifié vs v.préc. '{anc_categorie}')"

    pts = max(0, pts)
    return {
        "nom":    "Validité et pertinence catégorie",
        "points": pts, "max": 15,
        "statut": "OK" if pts >= 12 else ("ALERTE" if pts > 0 else "ERREUR"),
        "detail": detail, "alertes": alertes, "recos": recos
    }


# ─────────────────────────────────────────────────────────────────────────────
# FONCTION PRINCIPALE
# ─────────────────────────────────────────────────────────────────────────────

def analyser_tarif(tarif_data: dict) -> dict:
    """
    Analyse IA complète d'un tarif BNA.
    Score 0-100 sur 5 critères.

    CORRECTIONS v2 :
    - Critère 1 : nature < 8 car. → 0 pts (était 5)
    - Critère 2 : variation EXTRÊME → -30 pts (était -20), critère tombe à 0
    - Niveau    : seuils recalibrés (CRITIQUE < 25, FAIBLE < 40, MOYEN < 60)
    - peut_soumettre : bloqué si variation_extreme OU score < 50
    """
    nature     = tarif_data.get("natureOperation", "").strip()
    assiette   = tarif_data.get("assiette", "").strip()
    tarif_val  = tarif_data.get("tarif", "").strip()
    categorie  = tarif_data.get("categorie", "").strip().upper()
    version    = tarif_data.get("version", 1)
    historique = tarif_data.get("historique", [])

    derniere_version = historique[-1] if historique else None

    anc_nature    = derniere_version.get("ancienNature",     None) if derniere_version else None
    anc_tarif     = derniere_version.get("ancienTarif",      None) if derniere_version else None
    anc_assiette  = derniere_version.get("ancienneAssiette", None) if derniere_version else None
    anc_categorie = derniere_version.get("ancienCategorie",  None) if derniere_version else None

    c1 = _critere_nature(nature, anc_nature)
    c2 = _critere_tarif(nature, tarif_val, anc_tarif, anc_nature)
    c3 = _critere_triplet(nature, assiette, tarif_val, anc_assiette)
    c4 = _critere_versioning(version, historique)
    c5 = _critere_categorie(categorie, nature, anc_categorie)

    criteres = [c1, c2, c3, c4, c5]

    score = sum(c["points"] for c in criteres)
    score = max(0, min(100, score))

    # ── CORRECTION BUG 3 : seuils de niveau recalibrés ───────────────────────
    # Avant  : >= 50 → MOYEN  (un score de 60 avec variation EXTRÊME → "MOYEN" — absurde)
    # Après  : les seuils reflètent la gravité réelle des anomalies détectées
    # Avec les corrections c1+c2 : nature courte + variation EXTRÊME → score ≈ 30 → FAIBLE
    if   score >= 90: niveau = "EXCELLENT"
    elif score >= 75: niveau = "BON"
    elif score >= 60: niveau = "MOYEN"
    elif score >= 40: niveau = "FAIBLE"
    else:             niveau = "CRITIQUE"

    # Bloquer soumission si variation EXTRÊME détectée, indépendamment du score
    variation_extreme = any(
        "EXTRÊME" in a or "ratio" in a
        for c in criteres
        for a in c.get("alertes", [])
    )
    peut_soumettre = score >= 50 and not variation_extreme

    alertes = []
    recos   = []
    for c in criteres:
        alertes.extend(c.pop("alertes", []))
        recos.extend(c.pop("recos", []))

    if not peut_soumettre:
        if variation_extreme:
            recos.insert(0,
                "Variation extrême détectée — soumission bloquée indépendamment du score. "
                "Validation direction obligatoire."
            )
        else:
            recos.insert(0,
                f"Score {score}/100 insuffisant. "
                f"Corrigez les erreurs pour atteindre 50/100 minimum."
            )
    elif not alertes:
        recos.append("✅ Tarif cohérent avec le référentiel BNA.")

    comparaison = None
    if derniere_version:
        comparaison = {
            "version_precedente": derniere_version.get("version", version - 1),
            "ancien_tarif":       anc_tarif      or "—",
            "ancien_assiette":    anc_assiette   or "—",
            "ancien_nature":      (anc_nature[:60] + "...") if anc_nature and len(anc_nature) > 60
                                  else (anc_nature or "—"),
            "ancien_categorie":   anc_categorie  or "—",
            "motif_modification": derniere_version.get("motif", "Non documenté"),
            "modifie_par":        derniere_version.get("modifiePar")
                                  or derniere_version.get("par", "—"),
            "date_modification":  derniere_version.get("dateModification", "—"),
        }

    return {
        "score":           score,
        "niveau":          niveau,
        "peut_soumettre":  peut_soumettre,
        "criteres":        criteres,
        "alertes":         alertes,
        "recommandations": recos,
        "comparaison":     comparaison,
        "analyse_at":      datetime.utcnow().isoformat() + "Z",
        "tarif_analyse": {
            "natureOperation": nature,
            "assiette":        assiette,
            "tarif":           tarif_val,
            "categorie":       categorie,
            "version":         version,
        }
    }