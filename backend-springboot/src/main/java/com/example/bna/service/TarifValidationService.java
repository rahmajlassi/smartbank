package com.example.bna.service;

import com.example.bna.dto.DecisionRequest;
import com.example.bna.dto.TarifResponse;
import com.example.bna.model.Notification;
import com.example.bna.model.Tarif;
import com.example.bna.repository.NotificationRepository;
import com.example.bna.repository.TarifRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class TarifValidationService {

    private final TarifRepository tarifRepository;
    private final NotificationRepository notificationRepository;

    public List<TarifResponse> getTarifsByStatut(String statut) {
        List<Tarif> tarifs = (statut != null)
                // statut est String dans Tarif → findByStatut attend String
                ? tarifRepository.findByStatut(statut.toUpperCase())
                : tarifRepository.findAll();

        return tarifs.stream()
                .map(TarifResponse::fromEntity)
                .collect(Collectors.toList());
    }

    public TarifResponse getTarifById(String id) {
        Tarif tarif = tarifRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Tarif introuvable : " + id));
        return TarifResponse.fromEntity(tarif);
    }

    public TarifResponse traiterDecision(String id, DecisionRequest request) {
        Tarif tarif = tarifRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Tarif introuvable : " + id));

        // statut est String → comparaison String
        if (!"SOUMIS".equals(tarif.getStatut())) {
            throw new IllegalStateException("Ce tarif n'est plus en attente de validation.");
        }

        // Validation rejet sans commentaire
        boolean approuve = "approuver".equalsIgnoreCase(request.getDecision());
        if (!approuve && (request.getCommentaire() == null || request.getCommentaire().isBlank())) {
            throw new IllegalArgumentException("Un commentaire est obligatoire en cas de rejet.");
        }

        // setStatut attend String
        tarif.setStatut(approuve ? "APPROUVE" : "REJETE");
        tarif.setCommentaireDirecteur(request.getCommentaire());
        tarif.setDirecteurId(request.getDirecteurId());
        tarif.setDateDecision(LocalDateTime.now());

        tarifRepository.save(tarif);

        Notification notif = Notification.builder()
                .type(approuve ? "TARIF_APPROUVE" : "TARIF_REJETE")
                .titre(approuve
                        ? "✅ Tarif approuvé par le Directeur"
                        : "❌ Tarif rejeté par le Directeur")
                // designation = natureOperation
                .message(approuve
                        ? "Le tarif « " + tarif.getNatureOperation() + " » a été approuvé."
                        : "Le tarif « " + tarif.getNatureOperation() + " » a été rejeté. Motif : "
                        + request.getCommentaire())
                .destinataireRole("RESPONSABLE_TARIFAIRE")
                .tarifId(id)
                .lue(false)
                .dateCreation(LocalDateTime.now())
                .build();

        notificationRepository.save(notif);

        return TarifResponse.fromEntity(tarif);
    }
}