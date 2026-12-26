package com.example.bna.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@Document(collection = "tarifs")
public class Tarif {

    @Id
    private String id;

    // Champs existants
    private String natureOperation;
    private String assiette;
    private String tarif;
    private String categorie;
    private String statut;           // reste String
    private int version;
    private String modifiePar;
    private LocalDateTime dateModification;
    private LocalDateTime datePublication;
    private boolean actif;
    private Double scoreIA;
    private String statutIA;
    private List<String> anomaliesIA;
    private List<TarifHistorique> historique = new ArrayList<>();

    // ── Champs ajoutés pour le workflow de validation ──────────────
    private String commentaireDirecteur;
    private String directeurId;
    private LocalDateTime dateDecision;
    private Map<String, Object> detailScores;

    // ══════════════════════════════════════════════════════════════
    // Getters/Setters existants
    // ══════════════════════════════════════════════════════════════
    public Tarif() {}
    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getNatureOperation() { return natureOperation; }
    public void setNatureOperation(String v) { this.natureOperation = v; }
    public String getAssiette() { return assiette; }
    public void setAssiette(String v) { this.assiette = v; }
    public String getTarif() { return tarif; }
    public void setTarif(String v) { this.tarif = v; }
    public String getCategorie() { return categorie; }
    public void setCategorie(String v) { this.categorie = v; }
    public String getStatut() { return statut; }
    public void setStatut(String v) { this.statut = v; }
    public int getVersion() { return version; }
    public void setVersion(int v) { this.version = v; }
    public String getModifiePar() { return modifiePar; }
    public void setModifiePar(String v) { this.modifiePar = v; }
    public LocalDateTime getDateModification() { return dateModification; }
    public void setDateModification(LocalDateTime v) { this.dateModification = v; }
    public LocalDateTime getDatePublication() { return datePublication; }
    public void setDatePublication(LocalDateTime v) { this.datePublication = v; }
    public boolean isActif() { return actif; }
    public void setActif(boolean v) { this.actif = v; }
    public Double getScoreIA() { return scoreIA; }
    public void setScoreIA(Double v) { this.scoreIA = v; }
    public String getStatutIA() { return statutIA; }
    public void setStatutIA(String v) { this.statutIA = v; }
    public List<String> getAnomaliesIA() { return anomaliesIA; }
    public void setAnomaliesIA(List<String> v) { this.anomaliesIA = v; }
    public List<TarifHistorique> getHistorique() { return historique; }
    public void setHistorique(List<TarifHistorique> v) { this.historique = v; }

    // ── Getters/Setters des nouveaux champs ────────────────────────
    public String getCommentaireDirecteur() { return commentaireDirecteur; }
    public void setCommentaireDirecteur(String v) { this.commentaireDirecteur = v; }
    public String getDirecteurId() { return directeurId; }
    public void setDirecteurId(String v) { this.directeurId = v; }
    public LocalDateTime getDateDecision() { return dateDecision; }
    public void setDateDecision(LocalDateTime v) { this.dateDecision = v; }
    public Map<String, Object> getDetailScores() { return detailScores; }
    public void setDetailScores(Map<String, Object> v) { this.detailScores = v; }
}