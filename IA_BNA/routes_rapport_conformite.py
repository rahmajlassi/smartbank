from fastapi import APIRouter, Query, HTTPException
from fastapi.responses import StreamingResponse
from datetime import datetime
import io

from app.services.ia_rapport import construire_stats, synthese_rapport_llm, texte_pdf


def create_rapport_router(tarifs_db: list):
    router = APIRouter(prefix="/api/auditeur/rapport", tags=["Auditeur - Rapport"])

    # ── Helper : filtrer les tarifs par période ──────────────────
    def _filtrer_periode(date_debut: str, date_fin: str):
        try:
            dt_debut = datetime.fromisoformat(date_debut)
            dt_fin = datetime.fromisoformat(date_fin)
        except ValueError:
            raise HTTPException(status_code=400, detail="Format de date invalide. Utiliser YYYY-MM-DD.")

        tarifs_periode = []
        for tarif in tarifs_db:
            date_modif_str = tarif.get("dateModification", "")
            if not date_modif_str:
                continue
            try:
                date_modif = datetime.fromisoformat(date_modif_str[:19])
                if dt_debut <= date_modif <= dt_fin:
                    tarifs_periode.append(tarif)
            except ValueError:
                continue
        return tarifs_periode, dt_debut, dt_fin

    # ── Endpoint preview : stats JSON avant génération PDF ───────
    @router.get("/preview")
    def preview_rapport(
        date_debut: str = Query(..., description="YYYY-MM-DD"),
        date_fin: str = Query(..., description="YYYY-MM-DD"),
    ):
        tarifs, dt_debut, dt_fin = _filtrer_periode(date_debut + "T00:00:00", date_fin + "T23:59:59")
        stats, alertes = construire_stats(tarifs)
        st = stats["par_statut"]

        compteur = {}
        for t in tarifs:
            u = t.get("modifiePar", "Inconnu")
            compteur[u] = compteur.get(u, 0) + 1
        top_responsables = sorted(compteur.items(), key=lambda x: x[1], reverse=True)[:5]

        cat_compteur = {}
        for t in tarifs:
            c = t.get("categorie", "Autre")
            cat_compteur[c] = cat_compteur.get(c, 0) + 1

        return {
            "periode": {"debut": dt_debut.strftime("%d/%m/%Y"), "fin": dt_fin.strftime("%d/%m/%Y")},
            "total_evenements": stats["total_evenements"],
            "modifications": st.get("BROUILLON", 0),
            "validations": st.get("VALIDE", 0),
            "publications": st.get("PUBLIE", 0),
            "rejets": st.get("REJETE", 0),
            "en_attente": st.get("EN_ATTENTE", 0),
            "alertes_ia": stats["nb_alertes_ia"],
            "top_responsables": [{"nom": k, "count": v} for k, v in top_responsables],
            "par_categorie": [{"categorie": k, "count": v} for k, v in cat_compteur.items()],
            "score_moyen": stats["score_ia_moyen"] or 0,
        }

    # ── Endpoint synthèse IA (appel LLM) ─────────────────────────
    @router.get("/synthese-ia")
    def synthese_ia(
        date_debut: str = Query(..., description="YYYY-MM-DD"),
        date_fin: str = Query(..., description="YYYY-MM-DD"),
    ):
        tarifs, _, _ = _filtrer_periode(date_debut + "T00:00:00", date_fin + "T23:59:59")
        stats, alertes = construire_stats(tarifs)
        return {"stats": stats, "analyse": synthese_rapport_llm(stats, alertes)}

    # ── Endpoint principal : génération PDF ──────────────────────
    @router.get("/generer")
    def generer_rapport_pdf(
        date_debut: str = Query(..., description="YYYY-MM-DD"),
        date_fin: str = Query(..., description="YYYY-MM-DD"),
        avec_ia: bool = Query(True, description="Inclure l'analyse IA"),
    ):
        try:
            from reportlab.lib.pagesizes import A4
            from reportlab.lib import colors
            from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
            from reportlab.lib.units import mm
            from reportlab.platypus import (
                SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle,
                HRFlowable, PageBreak,
            )
            from reportlab.lib.enums import TA_CENTER
        except ImportError:
            raise HTTPException(status_code=500, detail="reportlab non installe. Lancer : pip install reportlab")

        tarifs, dt_debut, dt_fin = _filtrer_periode(date_debut + "T00:00:00", date_fin + "T23:59:59")

        # ── Couleurs BNA ─────────────────────────────────────────
        VERT_BNA = colors.HexColor("#00A878")
        GRIS_TITRE = colors.HexColor("#1A2B4A")
        GRIS_LIGNE = colors.HexColor("#F5F7FA")
        ROUGE = colors.HexColor("#EF4444")
        GRIS_TEXTE = colors.HexColor("#6B7280")
        BORD = colors.HexColor("#D1D5DB")

        # ── Styles ───────────────────────────────────────────────
        styles = getSampleStyleSheet()
        s_titre_doc = ParagraphStyle("TitreDoc", parent=styles["Title"], fontSize=22, textColor=GRIS_TITRE,
                                     spaceAfter=4, alignment=TA_CENTER, fontName="Helvetica-Bold")
        s_sous_titre = ParagraphStyle("SousTitre", parent=styles["Normal"], fontSize=11, textColor=GRIS_TEXTE,
                                      spaceAfter=2, alignment=TA_CENTER)
        s_section = ParagraphStyle("Section", parent=styles["Heading1"], fontSize=13, textColor=VERT_BNA,
                                   spaceBefore=14, spaceAfter=6, fontName="Helvetica-Bold", borderPad=4)
        s_normal = ParagraphStyle("Normal2", parent=styles["Normal"], fontSize=9, textColor=GRIS_TITRE, leading=13)
        s_small = ParagraphStyle("Small", parent=styles["Normal"], fontSize=8, textColor=GRIS_TEXTE, leading=11)
        s_footer = ParagraphStyle("Footer", parent=styles["Normal"], fontSize=7, textColor=GRIS_TEXTE,
                                  alignment=TA_CENTER)

        def style_tableau(taille=9, fond_alt=GRIS_LIGNE, grille=0.4, rouge_col=None, valign=False):
            cmds = [
                ("BACKGROUND", (0, 0), (-1, 0), GRIS_TITRE),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                ("FONTSIZE", (0, 0), (-1, -1), taille),
                ("ALIGN", (1, 0), (-1, -1), "CENTER"),
                ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, fond_alt]),
                ("GRID", (0, 0), (-1, -1), grille, BORD),
            ]
            if valign:
                cmds.append(("VALIGN", (0, 0), (-1, -1), "MIDDLE"))
            if rouge_col is not None:
                cmds += [("TEXTCOLOR", (rouge_col, 1), (rouge_col, -1), ROUGE),
                         ("FONTNAME", (rouge_col, 1), (rouge_col, -1), "Helvetica-Bold")]
            return TableStyle(cmds)

        # ── Calculs ──────────────────────────────────────────────
        stats, alertes_ia = construire_stats(tarifs)
        total = stats["total_evenements"]
        st = stats["par_statut"]
        modifications = st.get("BROUILLON", 0)
        validations = st.get("VALIDE", 0)
        publications = st.get("PUBLIE", 0)
        rejets = st.get("REJETE", 0)
        en_attente = st.get("EN_ATTENTE", 0)
        score_moyen = stats["score_ia_moyen"] if stats["score_ia_moyen"] is not None else 0

        compteur_resp = {}
        for t in tarifs:
            u = t.get("modifiePar", "Inconnu")
            compteur_resp[u] = compteur_resp.get(u, 0) + 1
        top_resp = sorted(compteur_resp.items(), key=lambda x: x[1], reverse=True)[:8]

        cat_compteur = {}
        for t in tarifs:
            c = t.get("categorie", "Autre")
            cat_compteur[c] = cat_compteur.get(c, 0) + 1

        # ── Document ─────────────────────────────────────────────
        buffer = io.BytesIO()
        doc = SimpleDocTemplate(
            buffer, pagesize=A4,
            rightMargin=18 * mm, leftMargin=18 * mm, topMargin=20 * mm, bottomMargin=20 * mm,
            title=f"Rapport de Conformite BNA - {date_debut} / {date_fin}",
            author="BNA SmartBank - Auditeur",
        )
        story = []

        # ── En-tête ──────────────────────────────────────────────
        story.append(Spacer(1, 6))
        story.append(Paragraph("BANQUE NATIONALE AGRICOLE", ParagraphStyle(
            "BNA", parent=styles["Normal"], fontSize=10, textColor=GRIS_TEXTE,
            alignment=TA_CENTER, fontName="Helvetica-Bold")))
        story.append(Spacer(1, 4))
        story.append(Paragraph("Rapport de Conformité Tarifaire", s_titre_doc))
        story.append(Paragraph(
            f"Période du {dt_debut.strftime('%d/%m/%Y')} au {dt_fin.strftime('%d/%m/%Y')}", s_sous_titre))
        story.append(Spacer(1, 3))
        story.append(Paragraph(
            f"Généré le {datetime.now().strftime('%d/%m/%Y à %H:%M')} - Confidentiel", s_footer))
        story.append(HRFlowable(width="100%", thickness=2, color=VERT_BNA, spaceAfter=12))

        # ── 1. Synthèse ──────────────────────────────────────────
        story.append(Paragraph("1. Synthèse de la période", s_section))
        kpi_data = [
            ["Indicateur", "Valeur", "Indicateur", "Valeur"],
            ["Total événements", str(total), "Score IA moyen", f"{score_moyen}/100"],
            ["Modifications", str(modifications), "Alertes IA", str(len(alertes_ia))],
            ["Validations", str(validations), "En attente", str(en_attente)],
            ["Publications", str(publications), "Rejets", str(rejets)],
        ]
        kpi_table = Table(kpi_data, colWidths=[50 * mm, 30 * mm, 50 * mm, 30 * mm], rowHeights=7 * mm)
        kpi_table.setStyle(style_tableau(valign=True))
        kpi_table.setStyle(TableStyle([
            ("ALIGN", (0, 0), (-1, -1), "CENTER"),
            ("FONTNAME", (1, 1), (1, -1), "Helvetica-Bold"), ("TEXTCOLOR", (1, 1), (1, -1), VERT_BNA),
            ("FONTNAME", (3, 1), (3, -1), "Helvetica-Bold"), ("TEXTCOLOR", (3, 1), (3, -1), VERT_BNA),
        ]))
        story.append(kpi_table)
        story.append(Spacer(1, 10))

        # ── 2. Répartition par statut ────────────────────────────
        story.append(Paragraph("2. Répartition par statut", s_section))
        statuts_data = [["Statut", "Nombre", "% du total"]]
        for nom, val in [("PUBLIE", publications), ("VALIDE", validations), ("EN_ATTENTE", en_attente),
                         ("BROUILLON", modifications), ("REJETE", rejets)]:
            pct = f"{round(val / total * 100, 1)}%" if total else "0%"
            statuts_data.append([nom, str(val), pct])
        statut_table = Table(statuts_data, colWidths=[70 * mm, 40 * mm, 50 * mm], rowHeights=7 * mm)
        statut_table.setStyle(style_tableau())
        story.append(statut_table)
        story.append(Spacer(1, 10))

        # ── 3. Répartition par catégorie ─────────────────────────
        if cat_compteur:
            story.append(Paragraph("3. Répartition par catégorie tarifaire", s_section))
            cat_data = [["Catégorie", "Nombre de tarifs", "% du total"]]
            for cat, cnt in sorted(cat_compteur.items(), key=lambda x: x[1], reverse=True):
                pct = f"{round(cnt / total * 100, 1)}%" if total else "0%"
                cat_data.append([Paragraph(texte_pdf(cat), s_small), str(cnt), pct])
            cat_table = Table(cat_data, colWidths=[100 * mm, 40 * mm, 30 * mm])
            cat_table.setStyle(style_tableau(valign=True))
            story.append(cat_table)
            story.append(Spacer(1, 10))

        # ── 4. Activité par responsable ──────────────────────────
        story.append(Paragraph("4. Activité par responsable tarifaire", s_section))
        if top_resp:
            resp_data = [["Responsable", "Nb. modifications", "% activité"]]
            total_actions = sum(v for _, v in top_resp)
            for nom, cnt in top_resp:
                pct = f"{round(cnt / total_actions * 100, 1)}%" if total_actions else "0%"
                resp_data.append([Paragraph(texte_pdf(nom), s_small), str(cnt), pct])
            resp_table = Table(resp_data, colWidths=[90 * mm, 50 * mm, 30 * mm])
            resp_table.setStyle(style_tableau(valign=True))
            story.append(resp_table)
        else:
            story.append(Paragraph("Aucune donnée de responsable disponible.", s_small))
        story.append(Spacer(1, 10))

        # ── 5. Alertes IA ────────────────────────────────────────
        story.append(Paragraph("5. Alertes IA détectées", s_section))
        if alertes_ia:
            alerte_data = [["Désignation", "Score IA", "Statut", "Modifié par"]]
            for t in alertes_ia[:20]:          # déjà triées par score croissant
                alerte_data.append([
                    Paragraph(texte_pdf(str(t.get("natureOperation", "-"))[:55]), s_small),
                    str(round(t.get("scoreIA", 0), 1)),
                    t.get("statut", "-"),
                    Paragraph(texte_pdf(str(t.get("modifiePar", "-"))[:20]), s_small),
                ])
            alerte_table = Table(alerte_data, colWidths=[85 * mm, 22 * mm, 30 * mm, 35 * mm])
            alerte_table.setStyle(style_tableau(taille=8, fond_alt=colors.HexColor("#FEF2F2"),
                                                rouge_col=1, valign=True))
            story.append(alerte_table)
            if len(alertes_ia) > 20:
                story.append(Paragraph(
                    f"... et {len(alertes_ia) - 20} alertes supplémentaires non affichées.", s_small))
        else:
            story.append(Paragraph(
                "Aucune alerte IA détectée sur cette période. Tous les tarifs sont conformes.",
                ParagraphStyle("OK", parent=s_normal, textColor=VERT_BNA, fontName="Helvetica-Bold")))
        story.append(Spacer(1, 10))

        # ── 6. Analyse et recommandations IA (LLM) ───────────────
        if avec_ia:
            analyse = synthese_rapport_llm(stats, alertes_ia)
            story.append(Paragraph("6. Analyse et recommandations IA", s_section))
            story.append(Paragraph(f"<b>Niveau de risque : {analyse['niveau_risque']}</b>", s_normal))
            story.append(Spacer(1, 4))
            story.append(Paragraph(texte_pdf(analyse["resume"]), s_normal))
            for titre, cle in [("Points de risque", "risques"), ("Recommandations", "recommandations")]:
                if analyse[cle]:
                    story.append(Spacer(1, 6))
                    story.append(Paragraph(f"<b>{titre}</b>", s_normal))
                    for ligne in analyse[cle]:
                        story.append(Paragraph(f"• {texte_pdf(ligne)}", s_normal))
            origine = "modèle de langage (Groq)" if analyse["source"] == "llm" else "règles automatiques"
            story.append(Spacer(1, 6))
            story.append(Paragraph(f"Analyse générée par : {origine}. À valider par l'auditeur.", s_small))

        # ── 7. Détail des 30 derniers événements ─────────────────
        story.append(PageBreak())
        story.append(Paragraph("7. Détail des événements (30 derniers)", s_section))
        tarifs_tries = sorted(tarifs, key=lambda t: t.get("dateModification", ""), reverse=True)[:30]

        if tarifs_tries:
            detail_data = [["Date", "Désignation", "Catégorie", "Statut", "Score IA", "Responsable"]]
            for t in tarifs_tries:
                dm = t.get("dateModification", "")
                date_str = ""
                if dm:
                    try:
                        date_str = datetime.fromisoformat(dm[:19]).strftime("%d/%m/%Y")
                    except ValueError:
                        date_str = dm[:10]
                score = t.get("scoreIA")
                score_str = str(round(score)) if score is not None else "-"
                detail_data.append([
                    date_str,
                    Paragraph(texte_pdf(str(t.get("natureOperation", "-"))[:40]), s_small),
                    Paragraph(texte_pdf(str(t.get("categorie", "-"))[:25]), s_small),
                    t.get("statut", "-"),
                    score_str,
                    Paragraph(texte_pdf(str(t.get("modifiePar", "-"))[:15]), s_small),
                ])
            detail_table = Table(detail_data, colWidths=[22 * mm, 60 * mm, 38 * mm, 24 * mm, 16 * mm, 25 * mm])
            detail_table.setStyle(style_tableau(taille=7.5, grille=0.3, valign=True))
            story.append(detail_table)
        else:
            story.append(Paragraph("Aucun événement sur cette période.", s_small))

        # ── Pied de page ─────────────────────────────────────────
        story.append(Spacer(1, 16))
        story.append(HRFlowable(width="100%", thickness=1, color=VERT_BNA, spaceAfter=6))
        story.append(Paragraph(
            f"BNA SmartBank - Rapport généré automatiquement le "
            f"{datetime.now().strftime('%d/%m/%Y à %H:%M:%S')} - Document confidentiel", s_footer))

        doc.build(story)
        buffer.seek(0)

        filename = f"rapport_conformite_BNA_{date_debut.replace('-', '')}_{date_fin.replace('-', '')}.pdf"
        return StreamingResponse(
            buffer, media_type="application/pdf",
            headers={"Content-Disposition": f'attachment; filename="{filename}"'},
        )

    return router