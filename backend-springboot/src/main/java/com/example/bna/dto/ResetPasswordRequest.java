package com.example.bna.dto;


public class ResetPasswordRequest {
    private String token;
    private String nouveauMotDePasse;
    public String getToken() { return token; }
    public void setToken(String token) { this.token = token; }
    public String getNouveauMotDePasse() { return nouveauMotDePasse; }
    public void setNouveauMotDePasse(String nouveauMotDePasse) { this.nouveauMotDePasse = nouveauMotDePasse; }
}
