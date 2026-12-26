package com.example.bna.dto;


import lombok.Builder;
import lombok.Data;
import java.time.LocalDateTime;
import java.util.Map;

@Data
@Builder
public class EvenementAuditDTO {
    private String tarifId;
    private String designation;        // natureOperation
    private String typeOperation;      // CREATION, MODIFICATION, VALIDATION, REJET, PUBLICATION
    private String utilisateur;
    private LocalDateTime dateEvenement;
    private String statutApres;
    private Map<String, Object> ancienneValeur;
    private String motif;
}
