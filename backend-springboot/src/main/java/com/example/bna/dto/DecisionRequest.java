package com.example.bna.dto;


import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import lombok.Data;

@Data
public class DecisionRequest {

    @NotBlank(message = "La décision est obligatoire")
    @Pattern(regexp = "approuver|rejeter", message = "La décision doit être 'approuver' ou 'rejeter'")
    private String decision;

    // Obligatoire si rejet — validation métier dans le service
    private String commentaire;

    @NotBlank(message = "L'identifiant du directeur est obligatoire")
    private String directeurId;
}
