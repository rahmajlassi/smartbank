package com.example.bna.dto;

import com.example.bna.model.Tarif;
import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;
import java.util.Map;

@Data
@Builder
public class TarifResponse {

    private String id;
    private String designation;        // mapped depuis natureOperation
    private String assiette;
    private String tarif;
    private String categorie;
    private String statut;             // String, pas enum
    private int version;
    private Double scoreIa;            // mapped depuis scoreIA
    private String statutIA;
    private String commentaireDirecteur;
    private String directeurId;
    private LocalDateTime dateDecision;
    private Map<String, Object> detailScores;
    private LocalDateTime dateModification;
    private LocalDateTime datePublication;

    public static TarifResponse fromEntity(Tarif tarif) {
        return TarifResponse.builder()
                .id(tarif.getId())
                // natureOperation → designation
                .designation(tarif.getNatureOperation())
                .assiette(tarif.getAssiette())
                .tarif(tarif.getTarif())
                .categorie(tarif.getCategorie())
                // statut est String → pas de conversion enum
                .statut(tarif.getStatut())
                .version(tarif.getVersion())
                // scoreIA → scoreIa
                .scoreIa(tarif.getScoreIA())
                .statutIA(tarif.getStatutIA())
                .commentaireDirecteur(tarif.getCommentaireDirecteur())
                .directeurId(tarif.getDirecteurId())
                .dateDecision(tarif.getDateDecision())
                .detailScores(tarif.getDetailScores())
                .dateModification(tarif.getDateModification())
                .datePublication(tarif.getDatePublication())
                .build();
    }
}