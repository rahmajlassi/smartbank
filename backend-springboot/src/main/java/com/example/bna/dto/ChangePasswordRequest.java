package com.example.bna.dto;


public class ChangePasswordRequest {
    private String nouveauMotDePasse;

    public ChangePasswordRequest() {}

    public String getNouveauMotDePasse() { return nouveauMotDePasse; }
    public void setNouveauMotDePasse(String nouveauMotDePasse) { this.nouveauMotDePasse = nouveauMotDePasse; }
}
