package com.example.bna.model;

import java.time.LocalDateTime;

public class TarifHistorique {
    private int version;
    private String ancienTarif;
    private String ancienneAssiette;
    private String ancienneCategorie;
    private String ancienStatut;
    private String modifiePar;
    private LocalDateTime dateModification;
    private String motif;

    public TarifHistorique() {}

    public TarifHistorique(int version, String ancienTarif, String ancienneAssiette,
                           String ancienneCategorie, String ancienStatut,
                           String modifiePar, LocalDateTime dateModification, String motif) {
        this.version = version;
        this.ancienTarif = ancienTarif;
        this.ancienneAssiette = ancienneAssiette;
        this.ancienneCategorie = ancienneCategorie;
        this.ancienStatut = ancienStatut;
        this.modifiePar = modifiePar;
        this.dateModification = dateModification;
        this.motif = motif;
    }

    public int getVersion() { return version; }
    public void setVersion(int v) { this.version = v; }
    public String getAncienTarif() { return ancienTarif; }
    public void setAncienTarif(String v) { this.ancienTarif = v; }
    public String getAncienneAssiette() { return ancienneAssiette; }
    public void setAncienneAssiette(String v) { this.ancienneAssiette = v; }
    public String getAncienneCategorie() { return ancienneCategorie; }
    public void setAncienneCategorie(String v) { this.ancienneCategorie = v; }
    public String getAncienStatut() { return ancienStatut; }
    public void setAncienStatut(String v) { this.ancienStatut = v; }
    public String getModifiePar() { return modifiePar; }
    public void setModifiePar(String v) { this.modifiePar = v; }
    public LocalDateTime getDateModification() { return dateModification; }
    public void setDateModification(LocalDateTime v) { this.dateModification = v; }
    public String getMotif() { return motif; }
    public void setMotif(String v) { this.motif = v; }
}