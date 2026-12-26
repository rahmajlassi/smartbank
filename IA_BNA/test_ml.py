import json
import numpy as np
from app.services.ia_anomalie import score_anomalie, _MODELE, _charger, _vecteur, _JSON

# 1. Le modèle a-t-il bien appris ?
X = np.array(_charger(), dtype=float)
pred = _MODELE.predict(X)
print(f"Tarifs d'entrainement : {len(X)}")
print(f"Anomalies dans le bareme : {(pred == -1).sum()} ({(pred == -1).mean() * 100:.1f} %)")

# 2. Quels tarifs du vrai bareme sont juges atypiques ?
with open(_JSON, encoding="utf-8") as f:
    raw = json.load(f)
lignes = [r for rows in raw.values() for r in rows if r.get("TARIF")]
print("\nTarifs du bareme juges atypiques :")
for r, p in zip(lignes, pred):
    if p == -1:
        print(f"  - {r['NATURE D\'OPERATION'][:50]} | {r['TARIF']}")

# 3. Cas de test
cas = [
    ("Normal : montant fixe",  "Virement permanent",  "2D"),
    ("Normal : pourcentage",   "Escompte effet",      "0,5%"),
    ("Normal : franco",        "Operation courante",  "FRANCO"),
    ("Normal : avec RFJ",      "Encaissement effet",  "2D+RFJ"),
    ("Montant eleve",          "Frais de dossier",    "5000D"),
    ("Taux aberrant",          "Commission test",     "80%"),
    ("Montant aberrant",       "bbbbbbb",             "15000000000000"),
]
print("\nCas de test :")
for libelle, nature, tarif in cas:
    r = score_anomalie({"natureOperation": nature, "tarif": tarif})
    etat = "ANOMALIE" if r["anomalie_ml"] else "normal"
    print(f"  {libelle:<24} {tarif:<16} score_ml={r['score_ml']:>7}  -> {etat}")