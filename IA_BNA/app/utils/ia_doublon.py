# ia_doublon.py
# Fonctions partagées pour la détection de doublons

from datetime import datetime
from rapidfuzz import fuzz

# ── Liste des produits bancaires ─────────────────────────────────────────────
PRODUITS = [
    # Crédits
    "Crédit immobilier", "Crédit à la consommation", "Crédit auto",
    # Épargne
    "Livret A", "PEL", "CEL",
    # Placements
    "Assurance vie", "PEA", "Compte titres",
    # Professionnels
    "Crédit professionnel", "Leasing", "Affacturage",
    # Autres
    "Carte bancaire", "Découvert autorisé", "Prêt étudiant",
]

# ── Extraction de features pour une paire (a, b) ─────────────────────────────
def extract_features(a: dict, b: dict) -> dict:
    feats = {}

    # 1. Similarité client (fuzzy string)
    feats["client_sim"] = fuzz.ratio(
        str(a.get("client", "")),
        str(b.get("client", ""))
    ) / 100.0

    # 2. Produit identique
    feats["produit_exact"] = int(a.get("produit") == b.get("produit"))

    # 3. Similarité produit (fuzzy)
    feats["produit_sim"] = fuzz.ratio(
        str(a.get("produit", "")),
        str(b.get("produit", ""))
    ) / 100.0

    # 4. Opération identique
    feats["operation_exact"] = int(a.get("operation") == b.get("operation"))

    # 5. Différence de montant relative
    ma = a.get("montant", 0) or 0
    mb = b.get("montant", 0) or 0
    if max(ma, mb) > 0:
        feats["montant_diff_rel"] = abs(ma - mb) / max(ma, mb)
    else:
        feats["montant_diff_rel"] = 0.0

    # 6. Différence de taux
    feats["taux_diff"] = abs(
        float(a.get("taux", 0) or 0) - float(b.get("taux", 0) or 0)
    )

    # 7. Chevauchement des périodes
    feats["date_debut_diff"] = _date_diff_days(
        a.get("date_debut"), b.get("date_debut")
    )
    feats["date_fin_diff"] = _date_diff_days(
        a.get("date_fin"), b.get("date_fin")
    )

    # 8. Durée de chaque condition
    dur_a = _duration_days(a.get("date_debut"), a.get("date_fin"))
    dur_b = _duration_days(b.get("date_debut"), b.get("date_fin"))
    feats["duree_a"] = dur_a
    feats["duree_b"] = dur_b
    feats["duree_diff"] = abs(dur_a - dur_b)

    # 9. Même client exact
    feats["same_client"] = int(a.get("client") == b.get("client"))

    return feats


# ── Helpers ──────────────────────────────────────────────────────────────────
def _to_date(d):
    if isinstance(d, datetime):
        return d
    if isinstance(d, str):
        for fmt in ("%Y-%m-%d", "%d/%m/%Y"):
            try:
                return datetime.strptime(d, fmt)
            except ValueError:
                continue
    return None

def _date_diff_days(d1, d2) -> float:
    a, b = _to_date(d1), _to_date(d2)
    if a and b:
        return abs((a - b).days)
    return 0.0

def _duration_days(d_start, d_end) -> float:
    a, b = _to_date(d_start), _to_date(d_end)
    if a and b:
        return max((b - a).days, 0)
    return 0.0