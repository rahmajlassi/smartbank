import os
import json
import re
from groq import Groq
from datetime import datetime, timedelta

client = Groq(api_key=os.environ.get("GROQ_API_KEY"))


# ─────────────────────────────────────────────────────────────────────────────
# DÉTECTION D'INTENTION
# ─────────────────────────────────────────────────────────────────────────────

def detecter_intention(question: str) -> str:
    q = question.lower()

    # Normalisation des accents pour la comparaison
    q_norm = (q
              .replace("é", "e").replace("è", "e").replace("ê", "e")
              .replace("à", "a").replace("â", "a")
              .replace("ù", "u").replace("û", "u")
              .replace("î", "i").replace("ï", "i")
              .replace("ô", "o").replace("œ", "oe")
              .replace("ç", "c"))

    if any(w in q_norm for w in [
        "statistique", "combien", "nombre", "repartition", "actif", "total",
        "count", "nb ", "nbre", "combien de tarifs", "quel nombre"
    ]):
        return "STATS"

    if any(w in q_norm for w in [
        "version", "historique", "modification", "modifie", "modifi",
        "ancien tarif", "avant", "evolu", "chang", "dernier", "precedent"
    ]):
        return "VERSIONING"

    if any(w in q_norm for w in [
        "score", "ia", "intelligence", "analyse", "coherence", "risque",
        "refus", "faible", "meilleur score", "inferieur", "scoring"
    ]):
        return "ANALYSE_IA"

    if any(w in q_norm for w in [
        "publi", "visible", "conseiller", "pas encore publi", "en attente",
        "valide", "brouillon", "rejete", "rejet", "attente", "workflow",
        "soumis", "approuv", "non publi", "statut"
    ]):
        return "PUBLICATION"

    return "TARIF"


# ─────────────────────────────────────────────────────────────────────────────
# FONCTIONS DE REQUÊTE SUR TARIFS_DB
# ─────────────────────────────────────────────────────────────────────────────

def _charger_tarifs_db(tarifs_db: list) -> dict:
    """Prépare un résumé structuré de la base ERP."""
    maintenant = datetime.now()
    debut_mois = maintenant.replace(day=1)

    stats = {
        "total":     len(tarifs_db),
        "brouillon": 0, "en_attente": 0, "valide": 0,
        "publie":    0, "rejete":     0,
        "par_categorie": {},
        "scores_faibles":    [],
        "derniere_modif":    None,
        "modifies_ce_mois":  [],
        "publies_aujourd_hui": [],
        "versions_totales":  0,
        "tarifs_multi_versions": [],
    }

    for t in tarifs_db:
        statut = t.get("statut", "").upper()
        if statut == "BROUILLON":    stats["brouillon"]  += 1
        elif statut == "EN_ATTENTE": stats["en_attente"] += 1
        elif statut == "VALIDE":     stats["valide"]     += 1
        elif statut == "PUBLIE":     stats["publie"]     += 1
        elif statut == "REJETE":     stats["rejete"]     += 1

        cat = t.get("categorie", "Autre")
        stats["par_categorie"][cat] = stats["par_categorie"].get(cat, 0) + 1

        score = t.get("scoreIA")
        if score is not None and score < 60:
            stats["scores_faibles"].append({
                "nature": t.get("natureOperation", "")[:50],
                "score":  round(score, 1),
                "statut": statut
            })

        version = t.get("version", 1)
        histo   = t.get("historique", [])
        stats["versions_totales"] += version

        if version > 1:
            stats["tarifs_multi_versions"].append({
                "nature":  t.get("natureOperation", "")[:50],
                "version": version,
                "nb_histo": len(histo),
                "tarif":   t.get("tarif", ""),
            })

        date_modif_str = t.get("dateModification", "")
        if date_modif_str:
            try:
                date_modif = datetime.fromisoformat(date_modif_str[:19])
                if stats["derniere_modif"] is None or date_modif > stats["derniere_modif"]:
                    stats["derniere_modif"] = date_modif

                if date_modif >= debut_mois:
                    stats["modifies_ce_mois"].append({
                        "nature":  t.get("natureOperation", "")[:50],
                        "date":    date_modif.strftime("%d/%m/%Y"),
                        "version": version,
                        "tarif":   t.get("tarif", ""),
                    })

                if date_modif.date() == maintenant.date() and statut == "PUBLIE":
                    stats["publies_aujourd_hui"].append({
                        "nature": t.get("natureOperation", "")[:50],
                        "tarif":  t.get("tarif", ""),
                    })
            except Exception:
                pass

    stats["scores_faibles"].sort(key=lambda x: x["score"])
    stats["tarifs_multi_versions"].sort(key=lambda x: x["version"], reverse=True)

    if stats["derniere_modif"]:
        stats["derniere_modif"] = stats["derniere_modif"].strftime("%d/%m/%Y à %H:%M")

    return stats


def _construire_contexte_erp(question: str, tarifs_db: list, intention: str) -> str:
    """
    Construit le contexte ERP spécifique à l'intention.
    IMPORTANT : retourne TOUJOURS un contexte non vide, même pour l'intention TARIF.
    """
    if not tarifs_db:
        return "Base ERP vide — aucun tarif enregistré."

    stats = _charger_tarifs_db(tarifs_db)
    q_norm = (question.lower()
              .replace("é", "e").replace("è", "e").replace("ê", "e")
              .replace("à", "a").replace("â", "a")
              .replace("ç", "c").replace("ù", "u"))

    # ── STATS ────────────────────────────────────────────────────────────────
    if intention == "STATS":
        lignes = [
            "=== STATISTIQUES ERP BNA ===",
            f"Total tarifs enregistrés : {stats['total']}",
            f"  • Brouillon   : {stats['brouillon']}",
            f"  • En attente  : {stats['en_attente']}",
            f"  • Validés     : {stats['valide']}",
            f"  • Publiés     : {stats['publie']}",
            f"  • Rejetés     : {stats['rejete']}",
            f"Versions totales stockées : {stats['versions_totales']}",
            f"Tarifs modifiés ce mois   : {len(stats['modifies_ce_mois'])}",
            f"Dernière modification      : {stats['derniere_modif'] or 'Aucune'}",
            "",
            "Répartition par catégorie :"
        ]
        for cat, nb in sorted(stats["par_categorie"].items(), key=lambda x: -x[1]):
            lignes.append(f"  - {cat} : {nb} tarifs")
        return "\n".join(lignes)

    # ── VERSIONING ───────────────────────────────────────────────────────────
    if intention == "VERSIONING":
        lignes = ["=== HISTORIQUE DES VERSIONS ERP ==="]

        tarif_trouve = None
        for t in tarifs_db:
            nature = t.get("natureOperation", "").lower()
            mots_question = [m for m in q_norm.split() if len(m) > 3]
            if any(m in nature for m in mots_question):
                tarif_trouve = t
                break

        if tarif_trouve:
            lignes.append(f"Tarif trouvé : {tarif_trouve.get('natureOperation', '')}")
            lignes.append(f"Version actuelle : v{tarif_trouve.get('version', 1)}")
            lignes.append(f"Tarif actuel : {tarif_trouve.get('tarif', '')}")
            lignes.append(f"Statut : {tarif_trouve.get('statut', '')}")
            lignes.append(f"Dernière modification : {tarif_trouve.get('dateModification', '')[:10]}")
            histo = tarif_trouve.get("historique", [])
            if histo:
                lignes.append(f"Historique ({len(histo)} version(s)) :")
                for h in reversed(histo[-5:]):
                    lignes.append(
                        f"  v{h.get('version','?')} — Ancien tarif: {h.get('ancienTarif','?')} "
                        f"| Motif: {h.get('motif','?')} "
                        f"| Date: {str(h.get('dateModification','?'))[:10]}"
                    )
            else:
                lignes.append("Aucune modification antérieure.")
        else:
            lignes.append(f"Tarifs récemment modifiés ({len(stats['modifies_ce_mois'])} ce mois) :")
            for t in stats["modifies_ce_mois"][:10]:
                lignes.append(f"  - {t['nature']} | v{t['version']} | {t['date']} | {t['tarif']}")

            lignes.append(f"\nTarifs avec le plus de versions :")
            for t in stats["tarifs_multi_versions"][:5]:
                lignes.append(
                    f"  - {t['nature']} | v{t['version']} "
                    f"| {t['nb_histo']} modification(s) | {t['tarif']}"
                )
        return "\n".join(lignes)

    # ── ANALYSE_IA ───────────────────────────────────────────────────────────
    if intention == "ANALYSE_IA":
        lignes = ["=== ANALYSE IA — SCORES ERP ==="]

        avec_score = [(t.get("scoreIA", 0) or 0, t) for t in tarifs_db if t.get("scoreIA") is not None]
        avec_score.sort(key=lambda x: -x[0])

        if "meilleur" in q_norm or "top" in q_norm:
            lignes.append("Top 10 meilleurs scores IA :")
            for score, t in avec_score[:10]:
                lignes.append(f"  {round(score,1)}/100 — {t.get('natureOperation','')[:50]} ({t.get('statut','')})")

        elif any(w in q_norm for w in ["faible", "inferieur", "risque", "incoh"]):
            lignes.append(f"Tarifs avec score < 60 ({len(stats['scores_faibles'])} tarifs) :")
            for t in stats["scores_faibles"][:15]:
                lignes.append(f"  {t['score']}/100 — {t['nature']} ({t['statut']})")

        elif "refus" in q_norm:
            rejetes = [t for t in tarifs_db if t.get("statut") == "REJETE"]
            lignes.append(f"Tarifs rejetés ({len(rejetes)}) :")
            for t in rejetes[:10]:
                lignes.append(
                    f"  Score: {round(t.get('scoreIA',0) or 0, 1)}/100 — "
                    f"{t.get('natureOperation','')[:50]}"
                )
        else:
            for t in tarifs_db:
                nature = t.get("natureOperation", "").lower()
                mots = [m for m in q_norm.split() if len(m) > 3]
                if any(m in nature for m in mots):
                    score = t.get("scoreIA")
                    lignes.append(f"Tarif : {t.get('natureOperation','')}")
                    lignes.append(f"Score IA : {round(score,1) if score else 'Non analysé'}/100")
                    lignes.append(f"Statut : {t.get('statut','')}")
                    lignes.append(f"Version : v{t.get('version',1)}")
                    break
            else:
                lignes.append("Scores moyens par catégorie :")
                par_cat: dict = {}
                for t in tarifs_db:
                    cat = t.get("categorie", "Autre")
                    s   = t.get("scoreIA", 0) or 0
                    if cat not in par_cat:
                        par_cat[cat] = []
                    par_cat[cat].append(s)
                for cat, scores in sorted(par_cat.items()):
                    moy = sum(scores) / len(scores) if scores else 0
                    lignes.append(f"  {cat} : {round(moy,1)}/100 ({len(scores)} tarifs)")

        return "\n".join(lignes)

    # ── PUBLICATION ──────────────────────────────────────────────────────────
    if intention == "PUBLICATION":
        lignes = ["=== STATUT PUBLICATION ERP ==="]
        publies    = [t for t in tarifs_db if t.get("statut") == "PUBLIE"]
        en_attente = [t for t in tarifs_db if t.get("statut") == "EN_ATTENTE"]
        brouillons = [t for t in tarifs_db if t.get("statut") == "BROUILLON"]
        valides    = [t for t in tarifs_db if t.get("statut") == "VALIDE"]
        rejetes    = [t for t in tarifs_db if t.get("statut") == "REJETE"]

        # Résumé global toujours présent
        lignes += [
            f"Publiés (visibles conseillers) : {len(publies)}",
            f"En attente de validation       : {len(en_attente)}",
            f"Validés (prêts à publier)      : {len(valides)}",
            f"Brouillons (non soumis)        : {len(brouillons)}",
            f"Rejetés                        : {len(rejetes)}",
            f"Dernière modification          : {stats['derniere_modif'] or 'Aucune'}",
            "",
        ]

        if any(w in q_norm for w in ["aujourd", "recent"]):
            lignes.append(f"Tarifs publiés aujourd'hui ({len(stats['publies_aujourd_hui'])}) :")
            for t in stats["publies_aujourd_hui"]:
                lignes.append(f"  - {t['nature']} | {t['tarif']}")
            if not stats["publies_aujourd_hui"]:
                lignes.append("  Aucune publication aujourd'hui.")

        elif any(w in q_norm for w in ["pas encore", "attente", "en attente"]):
            lignes.append(f"Détail — Tarifs en attente de validation ({len(en_attente)}) :")
            for t in en_attente[:15]:
                lignes.append(f"  - {t.get('natureOperation','')[:60]} | Tarif: {t.get('tarif','')} | v{t.get('version',1)}")

        elif "brouillon" in q_norm:
            lignes.append(f"Détail — Tarifs en brouillon ({len(brouillons)}) :")
            for t in brouillons[:15]:
                lignes.append(f"  - {t.get('natureOperation','')[:60]} | Tarif: {t.get('tarif','')} | v{t.get('version',1)}")

        elif "rejete" in q_norm or "rejet" in q_norm:
            lignes.append(f"Détail — Tarifs rejetés ({len(rejetes)}) :")
            for t in rejetes[:15]:
                lignes.append(f"  - {t.get('natureOperation','')[:60]} | Tarif: {t.get('tarif','')}")

        elif any(w in q_norm for w in ["visible", "conseiller", "publie", "publi"]):
            lignes.append(f"Détail — Tarifs publiés visibles aux conseillers ({len(publies)}) :")
            for t in publies[:15]:
                lignes.append(
                    f"  - {t.get('natureOperation','')[:60]} | "
                    f"{t.get('tarif','')} | {t.get('categorie','')}"
                )

        elif any(w in q_norm for w in ["valide", "valide"]):
            lignes.append(f"Détail — Tarifs validés ({len(valides)}) :")
            for t in valides[:15]:
                lignes.append(f"  - {t.get('natureOperation','')[:60]} | Tarif: {t.get('tarif','')}")

        # Si aucun filtre spécifique : afficher un aperçu de chaque catégorie
        else:
            if en_attente:
                lignes.append(f"Exemples en attente ({len(en_attente)}) :")
                for t in en_attente[:5]:
                    lignes.append(f"  - {t.get('natureOperation','')[:60]} | {t.get('tarif','')}")
            if brouillons:
                lignes.append(f"Exemples brouillons ({len(brouillons)}) :")
                for t in brouillons[:5]:
                    lignes.append(f"  - {t.get('natureOperation','')[:60]} | {t.get('tarif','')}")

        return "\n".join(lignes)

    # ── TARIF (défaut) ───────────────────────────────────────────────────────
    # CORRECTION : on injecte toujours un contexte ERP même pour les questions
    # sur des tarifs spécifiques, pour que le LLM puisse comparer référentiel
    # et valeur ERP réelle (statut, version, écart éventuel).
    lignes = ["=== DONNÉES ERP — TARIFS ENREGISTRÉS ==="]

    # Résumé global
    lignes += [
        f"Total tarifs en base : {stats['total']} "
        f"(Validés: {stats['valide']} | Publiés: {stats['publie']} "
        f"| En attente: {stats['en_attente']} | Brouillon: {stats['brouillon']} "
        f"| Rejetés: {stats['rejete']})",
        "",
    ]

    # Recherche d'un tarif spécifique mentionné dans la question
    mots_question = [m for m in q_norm.split() if len(m) > 3]
    tarifs_trouves = []

    for t in tarifs_db:
        nature = (t.get("natureOperation", "") + " " + t.get("categorie", "")).lower()
        if any(m in nature for m in mots_question):
            tarifs_trouves.append(t)

    if tarifs_trouves:
        lignes.append(f"Tarifs correspondants trouvés en ERP ({len(tarifs_trouves)}) :")
        for t in tarifs_trouves[:10]:
            lignes.append(
                f"  • {t.get('natureOperation','')[:60]}"
                f" | Tarif ERP: {t.get('tarif','')}"
                f" | Assiette: {t.get('assiette','')}"
                f" | Statut: {t.get('statut','')}"
                f" | v{t.get('version',1)}"
                f" | Score IA: {t.get('scoreIA','N/A')}/100"
            )
    else:
        # Aucun tarif spécifique trouvé : lister les tarifs publiés/validés récents
        tarifs_actifs = [t for t in tarifs_db if t.get("statut") in ("VALIDE", "PUBLIE")]
        lignes.append(f"Tarifs validés/publiés disponibles ({len(tarifs_actifs)}) — aperçu :")
        for t in tarifs_actifs[:20]:
            lignes.append(
                f"  • {t.get('natureOperation','')[:60]}"
                f" | {t.get('tarif','')}"
                f" | {t.get('assiette','')}"
                f" | {t.get('statut','')}"
            )

    return "\n".join(lignes)


# ─────────────────────────────────────────────────────────────────────────────
# FILTRAGE DU RÉFÉRENTIEL
# ─────────────────────────────────────────────────────────────────────────────

def _construire_contexte_referentiel(context_referentiel: str, question: str) -> str:
    """Filtre le référentiel BNA pour ne garder que les lignes pertinentes."""
    q_norm = (question.lower()
              .replace("é","e").replace("è","e").replace("ê","e")
              .replace("à","a").replace("â","a").replace("ç","c"))

    q_mots = set(re.sub(r"[^a-z0-9\s]", " ", q_norm).split())
    mots_cles = {m for m in q_mots if len(m) > 3 and m not in {
        "quel", "quels", "quel", "est", "les", "des", "une", "veux", "savoir",
        "sont", "pour", "dans", "avec", "tarif", "tarifs", "quel", "quell",
        "quell", "combien", "nombre", "liste", "donne", "montr", "affich"
    }}

    if not mots_cles:
        lignes = context_referentiel.split("\n")
        return "\n".join(lignes[:40])

    lignes_pertinentes = []
    for ligne in context_referentiel.split("\n"):
        ligne_lower = ligne.lower()
        if any(m in ligne_lower for m in mots_cles):
            lignes_pertinentes.append(ligne)

    if not lignes_pertinentes:
        return context_referentiel[:2000]

    return "\n".join(lignes_pertinentes[:60])


# ─────────────────────────────────────────────────────────────────────────────
# FONCTION PRINCIPALE
# ─────────────────────────────────────────────────────────────────────────────

def poser_question_ia(
    question: str,
    context_referentiel: str,
    tarifs_db: list = None
) -> str:
    """
    Chatbot BNA intelligent.
    - context_referentiel : texte du barème officiel (resultat_final.json)
    - tarifs_db           : liste des tarifs ERP (tarifs_db.json en mémoire)
    """
    if tarifs_db is None:
        tarifs_db = []

    intention    = detecter_intention(question)
    contexte_erp = _construire_contexte_erp(question, tarifs_db, intention)
    contexte_ref = _construire_contexte_referentiel(context_referentiel, question)

    system_prompt = f"""Tu es BANKI, l'assistant IA officiel de la BNA (Banque Nationale Agricole de Tunisie).
Tu as accès à deux sources de données complémentaires :

1. LE BARÈME TARIFAIRE OFFICIEL BNA — le document de référence approuvé
2. LA BASE ERP EN TEMPS RÉEL — les données live de la plateforme de gestion

RÈGLES IMPORTANTES :
- Tu réponds TOUJOURS en français, de façon professionnelle et précise.
- Pour les questions sur des STATUTS (en attente, brouillon, validé, publié, rejeté),
  tu te bases EXCLUSIVEMENT sur la SOURCE 2 (ERP) car ces informations ne figurent
  pas dans le barème officiel.
- Pour les questions sur des TARIFS PRÉCIS, tu croises les deux sources.
- Tu mentionnes toujours le statut ERP quand tu cites un tarif.
- Si une information n'est dans aucune source, tu le dis clairement.
- Tu ne dois JAMAIS dire "le barème ne mentionne pas les tarifs en attente" pour une
  question sur les statuts ERP — ces données viennent de la SOURCE 2, pas du barème.

=== SOURCE 1 : BARÈME OFFICIEL BNA (Référentiel) ===
{contexte_ref}

=== SOURCE 2 : BASE ERP TEMPS RÉEL ===
{contexte_erp}
"""

    try:
        chat = client.chat.completions.create(
            model="llama-3.3-70b-versatile",
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user",   "content": question}
            ],
            temperature=0.1,
            max_tokens=1024,
        )
        return chat.choices[0].message.content

    except Exception as e:
        return f"Erreur lors de la génération de la réponse : {str(e)}"