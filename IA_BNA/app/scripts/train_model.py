# train_model.py
# Lance ce script une seule fois pour créer models/xgboost.pkl
# python app\scripts\train_model.py

import pandas as pd
import numpy as np
from datetime import datetime, timedelta
import random
import os
import sys
import joblib
import json
import warnings
warnings.filterwarnings("ignore")

from sklearn.model_selection import train_test_split, StratifiedKFold, cross_val_score
from sklearn.metrics import roc_auc_score, classification_report
import xgboost as xgb

# ── Import des fonctions partagées ──────────────────────────────────────────
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from utils.ia_doublon import extract_features, PRODUITS

SEED = 42
np.random.seed(SEED)
random.seed(SEED)

# ── Données synthétiques ────────────────────────────────────────────────────

OPERATIONS = ["Taux fixe", "Taux variable", "Franchise",
              "Restructuration", "Refinancement", "Consolidation"]
CLIENTS = [f"CLI-{str(i).zfill(4)}" for i in range(1, 201)]

def random_date(start_year=2022, end_year=2024):
    start = datetime(start_year, 1, 1)
    end   = datetime(end_year, 12, 31)
    return start + timedelta(days=random.randint(0, (end - start).days))

def generate_conditions(n=600):
    rows = []
    for i in range(n):
        d_debut = random_date()
        d_fin   = d_debut + timedelta(days=random.randint(90, 730))
        rows.append({
            "id":        i,
            "client":    random.choice(CLIENTS),
            "produit":   random.choice(PRODUITS),
            "operation": random.choice(OPERATIONS),
            "montant":   random.randint(500_000, 50_000_000),
            "date_debut": d_debut,
            "date_fin":   d_fin,
            "taux":      round(random.uniform(2.5, 12.0), 2),
        })
    return pd.DataFrame(rows)

def generate_pairs(df, n_pairs=4000):
    pairs = []

    # Paires positives (doublons)
    for _ in range(n_pairs // 2):
        base = df.sample(1).iloc[0].copy()
        dup  = base.copy()

        # Légère variation client
        if random.random() < 0.15:
            chars = list(dup["client"])
            chars[random.randint(0, len(chars)-1)] = random.choice("0123456789")
            dup["client"] = "".join(chars)

        # Synonyme produit
        if random.random() < 0.4:
            groupes = [PRODUITS[:3], PRODUITS[3:6], PRODUITS[6:9],
                       PRODUITS[9:12], PRODUITS[12:]]
            for grp in groupes:
                if base["produit"] in grp:
                    dup["produit"] = random.choice(grp)
                    break

        # Période décalée légèrement
        offset = timedelta(days=random.randint(-60, 60))
        dup["date_debut"] = base["date_debut"] + offset
        dup["date_fin"]   = base["date_fin"]   + offset

        # Montant ±5%
        dup["montant"] = int(base["montant"] * random.uniform(0.95, 1.05))

        pairs.append((base, dup, 1))

    # Paires négatives (non-doublons)
    for _ in range(n_pairs // 2):
        a = df.sample(1).iloc[0]
        b = df.sample(1).iloc[0]
        while a["id"] == b["id"]:
            b = df.sample(1).iloc[0]
        pairs.append((a, b, 0))

    random.shuffle(pairs)
    return pairs

def build_dataset(pairs):
    rows = []
    for a, b, label in pairs:
        feats = extract_features(dict(a), dict(b))
        feats["label"] = label
        rows.append(feats)
    return pd.DataFrame(rows)

# ── Entraînement ─────────────────────────────────────────────────────────────

def main():
    print("="*55)
    print("  ENTRAÎNEMENT MODÈLE IA — Détection Doublons")
    print("="*55)

    print("\n[1/4] Génération du dataset synthétique...")
    df = generate_conditions(n=600)
    pairs = generate_pairs(df, n_pairs=4000)
    print(f"  {len(pairs)} paires | "
          f"{sum(1 for _,_,l in pairs if l==1)} doublons | "
          f"{sum(1 for _,_,l in pairs if l==0)} non-doublons")

    print("\n[2/4] Extraction des features...")
    df_ml = build_dataset(pairs)
    X = df_ml.drop("label", axis=1)
    y = df_ml["label"]
    print(f"  {X.shape[0]} lignes × {X.shape[1]} features")

    print("\n[3/4] Entraînement XGBoost...")
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.20, stratify=y, random_state=SEED
    )

    neg = (y_train == 0).sum()
    pos = (y_train == 1).sum()

    model = xgb.XGBClassifier(
        n_estimators=500,
        max_depth=6,
        learning_rate=0.05,
        subsample=0.8,
        colsample_bytree=0.8,
        min_child_weight=3,
        gamma=0.1,
        reg_alpha=0.1,
        reg_lambda=1.0,
        scale_pos_weight=neg / pos,
        eval_metric="auc",
        early_stopping_rounds=30,
        random_state=SEED,
        n_jobs=-1,
    )

    X_tr, X_val, y_tr, y_val = train_test_split(
        X_train, y_train, test_size=0.15, stratify=y_train, random_state=SEED
    )
    model.fit(X_tr, y_tr,
              eval_set=[(X_val, y_val)],
              verbose=False)

    # Évaluation
    y_proba = model.predict_proba(X_test)[:, 1]
    y_pred  = model.predict(X_test)
    auc = roc_auc_score(y_test, y_proba)

    print(f"\n  ✅ AUC sur test : {auc:.4f}")
    print("\n  Rapport :")
    print(classification_report(y_test, y_pred,
                                target_names=["Non-doublon", "Doublon"]))

    # Cross-validation
    cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=SEED)
    cv_model = xgb.XGBClassifier(
        n_estimators=model.best_iteration,
        max_depth=6, learning_rate=0.05,
        subsample=0.8, colsample_bytree=0.8,
        scale_pos_weight=neg/pos,
        eval_metric="auc", random_state=SEED, n_jobs=-1
    )
    cv_scores = cross_val_score(cv_model, X_train, y_train,
                                cv=cv, scoring="roc_auc", n_jobs=-1)
    print(f"  Cross-val AUC : {cv_scores.mean():.4f} ± {cv_scores.std():.4f}")

    print("\n[4/4] Sauvegarde du modèle...")

    # ── Chemin absolu vers app/models ──────────────────────────────
    models_dir = os.path.join(os.path.dirname(__file__), '..', 'models')
    os.makedirs(models_dir, exist_ok=True)

    joblib.dump(model, os.path.join(models_dir, "xgboost.pkl"))

    meta = {
        "model_name":     "xgboost",
        "auc_score":      round(auc, 4),
        "best_iteration": int(model.best_iteration),
        "features":       list(X.columns),
        "threshold":      0.65,
        "trained_at":     datetime.now().isoformat(),
        "version":        "1.0.0"
    }
    with open(os.path.join(models_dir, "xgboost_meta.json"), "w") as f:
        json.dump(meta, f, indent=2, ensure_ascii=False)

    print(f"  ✅ {models_dir}/xgboost.pkl       → modèle")
    print(f"  ✅ {models_dir}/xgboost_meta.json  → métadonnées")
    print("\n" + "="*55)
    print("  Modèle prêt ! Lance maintenant : python main.py")
    print("="*55)

if __name__ == "__main__":
    main()