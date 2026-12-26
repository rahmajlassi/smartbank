package com.example.bna.model;


import lombok.Builder;
import lombok.Data;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDateTime;

@Data
@Builder
@Document(collection = "notifications")
public class Notification {

    @Id
    private String id;

    private String type;           // ex: "TARIF_APPROUVE", "TARIF_REJETE"
    private String titre;
    private String message;
    private String destinataireRole;
    private String tarifId;
    private boolean lue;
    private LocalDateTime dateCreation;
}
