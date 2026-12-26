package com.example.bna.dto;


import java.time.LocalDateTime;

public class AlerteSecuriteResponseDTO {
    private String id;
    private String utilisateurId;
    private String email;
    private String ipAddress;
    private String typeAnomalie;
    private String description;
    private String severite;
    private String statut;
    private LocalDateTime dateDetection;

    public AlerteSecuriteResponseDTO() {}

    public AlerteSecuriteResponseDTO(String id, String utilisateurId, String email, String ipAddress,
                                     String typeAnomalie, String description, String severite,
                                     String statut, LocalDateTime dateDetection) {
        this.id = id;
        this.utilisateurId = utilisateurId;
        this.email = email;
        this.ipAddress = ipAddress;
        this.typeAnomalie = typeAnomalie;
        this.description = description;
        this.severite = severite;
        this.statut = statut;
        this.dateDetection = dateDetection;
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getUtilisateurId() { return utilisateurId; }
    public void setUtilisateurId(String utilisateurId) { this.utilisateurId = utilisateurId; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public String getIpAddress() { return ipAddress; }
    public void setIpAddress(String ipAddress) { this.ipAddress = ipAddress; }
    public String getTypeAnomalie() { return typeAnomalie; }
    public void setTypeAnomalie(String typeAnomalie) { this.typeAnomalie = typeAnomalie; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public String getSeverite() { return severite; }
    public void setSeverite(String severite) { this.severite = severite; }
    public String getStatut() { return statut; }
    public void setStatut(String statut) { this.statut = statut; }
    public LocalDateTime getDateDetection() { return dateDetection; }
    public void setDateDetection(LocalDateTime dateDetection) { this.dateDetection = dateDetection; }
}
