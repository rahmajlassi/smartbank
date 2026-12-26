package com.example.bna.dto;


import com.example.bna.model.Role;
import java.time.LocalDateTime;

public class UtilisateurResponseDTO {
    private String id;
    private String nom;
    private String prenom;
    private String email;
    private Role role;
    private String agence;
    private boolean actif;
    private LocalDateTime dateCreation;
    private LocalDateTime derniereConnexion;

    public UtilisateurResponseDTO() {}

    public UtilisateurResponseDTO(String id, String nom, String prenom, String email, Role role,
                                  String agence, boolean actif, LocalDateTime dateCreation,
                                  LocalDateTime derniereConnexion) {
        this.id = id;
        this.nom = nom;
        this.prenom = prenom;
        this.email = email;
        this.role = role;
        this.agence = agence;
        this.actif = actif;
        this.dateCreation = dateCreation;
        this.derniereConnexion = derniereConnexion;
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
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
    public boolean isActif() { return actif; }
    public void setActif(boolean actif) { this.actif = actif; }
    public LocalDateTime getDateCreation() { return dateCreation; }
    public void setDateCreation(LocalDateTime dateCreation) { this.dateCreation = dateCreation; }
    public LocalDateTime getDerniereConnexion() { return derniereConnexion; }
    public void setDerniereConnexion(LocalDateTime derniereConnexion) { this.derniereConnexion = derniereConnexion; }
}
