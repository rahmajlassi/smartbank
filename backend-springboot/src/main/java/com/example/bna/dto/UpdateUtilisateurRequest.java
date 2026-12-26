package com.example.bna.dto;



import com.example.bna.model.Role;

public class UpdateUtilisateurRequest {
    private String nom;
    private String prenom;
    private String email;
    private Role role;
    private String agence;
    private Boolean actif;

    public UpdateUtilisateurRequest() {}

    public String getNom() { return nom; }
    public void setNom(String nom) { this.nom = nom; }
    public String getPrenom() { return prenom; }
    public void setPrenom(String prenom) { this.prenom = prenom; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public Role getRole() { return role; }
    public void setRole(Role role) { this.role = role; }
    public String getAgence() { return agence; }
    public void setAgence(String agence) { this.agence = agence; }
    public Boolean getActif() { return actif; }
    public void setActif(Boolean actif) { this.actif = actif; }
}
