package com.example.bna.dto;



public class LoginResponse {
    private boolean succes;
    private String message;
    private String utilisateurId;
    private String nom;
    private String prenom;
    private String role;

    public LoginResponse() {}

    public LoginResponse(boolean succes, String message, String utilisateurId, String nom, String prenom, String role) {
        this.succes = succes;
        this.message = message;
        this.utilisateurId = utilisateurId;
        this.nom = nom;
        this.prenom = prenom;
        this.role = role;
    }

    public boolean isSucces() { return succes; }
    public void setSucces(boolean succes) { this.succes = succes; }
    public String getMessage() { return message; }
    public void setMessage(String message) { this.message = message; }
    public String getUtilisateurId() { return utilisateurId; }
    public void setUtilisateurId(String utilisateurId) { this.utilisateurId = utilisateurId; }
    public String getNom() { return nom; }
    public void setNom(String nom) { this.nom = nom; }
    public String getPrenom() { return prenom; }
    public void setPrenom(String prenom) { this.prenom = prenom; }
    public String getRole() { return role; }
    public void setRole(String role) { this.role = role; }
}
