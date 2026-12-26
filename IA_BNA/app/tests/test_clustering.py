# app/tests/test_clustering.py
import pytest
from app.utils.helpers import load_raw_data, flatten
from app.services.clustering_service import (
    kmeans_clustering,
    encoder_condition,
    extraire_valeur_tarif,
    nommer_cluster,
    calculer_stats_cluster,
)

raw_data = load_raw_data()
ALL_OPS  = flatten(raw_data)


def test_extraire_valeur_tarif():
    assert extraire_valeur_tarif("5D")       == 5.0
    assert extraire_valeur_tarif("FRANCO")   == 0.0
    assert extraire_valeur_tarif("0.5%")     == 0.5
    assert extraire_valeur_tarif("")         == 0.0
    assert extraire_valeur_tarif("2.500D")   == 2.5


def test_encoder_condition():
    op = {
        "nature":   "ADHESION eBANKING PRO",
        "assiette": "Abonnement",
        "tarif":    "10D",
        "source":   "img5.jpg"
    }
    vecteur = encoder_condition(op)
    assert len(vecteur) == 10
    assert vecteur[3] == 1.0   # digital = True
    assert vecteur[4] == 0.0   # effet   = False


def test_kmeans_clustering():
    clusters, inertie = kmeans_clustering(ALL_OPS, n_clusters=4)
    assert len(clusters) == 4
    assert inertie > 0
    total = sum(c["stats"]["total"] for c in clusters)
    assert total == len([o for o in ALL_OPS if o.get("nature", "").strip()])


def test_nommer_cluster():
    ops_digital = [{"nature": "ADHESION eBANKING PRO"}]
    ops_effet   = [{"nature": "EFFET A L ENCAISSEMENT"}]
    assert nommer_cluster(ops_digital) == "Opérations Digitales"
    assert nommer_cluster(ops_effet)   == "Opérations sur Effets"


def test_stats_cluster():
    ops = [
        {"nature": "Test 1", "tarif": "5D",    "source": "img1.jpg"},
        {"nature": "Test 2", "tarif": "10D",   "source": "img1.jpg"},
        {"nature": "Test 3", "tarif": "FRANCO","source": "img2.jpg"},
    ]
    stats = calculer_stats_cluster(ops)
    assert stats["total"]        == 3
    assert stats["franco_count"] == 1
    assert stats["tarif_moyen"]  == 7.5