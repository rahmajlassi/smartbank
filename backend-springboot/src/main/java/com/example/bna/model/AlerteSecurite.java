package com.example.bna.model;


import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDateTime;

@Document(collection = "alertes_securite")
public class AlerteSecurite {

    @Id
    private String id;

    private String utilisateurId; // nullable si email inconnu
    private String email;
    private String ipAddress;
    private TypeAnomalie typeAnomalie;
    private String description;
    private SeveriteAlerte severite;
    private StatutAlerte statut = StatutAlerte.NON_TRAITE;
    private LocalDateTime dateDetection = LocalDateTime.now();

    public AlerteSecurite() {}

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getUtilisateurId() { return utilisateurId; }
    public void setUtilisateurId(String utilisateurId) { this.utilisateurId = utilisateurId; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public String getIpAddress() { return ipAddress; }
    public void setIpAddress(String ipAddress) { this.ipAddress = ipAddress; }
    public TypeAnomalie getTypeAnomalie() { return typeAnomalie; }
    public void setTypeAnomalie(TypeAnomalie typeAnomalie) { this.typeAnomalie = typeAnomalie; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public SeveriteAlerte getSeverite() { return severite; }
    public void setSeverite(SeveriteAlerte severite) { this.severite = severite; }
    public StatutAlerte getStatut() { return statut; }
    public void setStatut(StatutAlerte statut) { this.statut = statut; }
    public LocalDateTime getDateDetection() { return dateDetection; }
    public void setDateDetection(LocalDateTime dateDetection) { this.dateDetection = dateDetection; }
}
