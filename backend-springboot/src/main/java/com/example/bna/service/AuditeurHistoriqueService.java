package com.example.bna.service;


import com.example.bna.dto.EvenementAuditDTO;
import com.example.bna.model.Tarif;
import com.example.bna.model.TarifHistorique;
import com.example.bna.repository.TarifRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class AuditeurHistoriqueService {

    private final TarifRepository tarifRepository;

    public List<EvenementAuditDTO> getHistoriqueComplet(
            LocalDateTime dateDebut, LocalDateTime dateFin,
            String utilisateur, String typeOperation) {

        List<Tarif> tousLesTarifs = tarifRepository.findAll(); // lecture seule

        List<EvenementAuditDTO> evenements = new ArrayList<>();
        for (Tarif tarif : tousLesTarifs) {
            evenements.addAll(construireEvenements(tarif));
        }

        return evenements.stream()
                .filter(e -> dateDebut == null || !e.getDateEvenement().isBefore(dateDebut))
                .filter(e -> dateFin == null || !e.getDateEvenement().isAfter(dateFin))
                .filter(e -> utilisateur == null || utilisateur.isBlank()
                        || (e.getUtilisateur() != null && e.getUtilisateur().toLowerCase().contains(utilisateur.toLowerCase())))
                .filter(e -> typeOperation == null || typeOperation.isBlank()
                        || typeOperation.equalsIgnoreCase(e.getTypeOperation()))
                .sorted(Comparator.comparing(EvenementAuditDTO::getDateEvenement).reversed())
                .collect(Collectors.toList());
    }

    private List<EvenementAuditDTO> construireEvenements(Tarif tarif) {
        List<EvenementAuditDTO> events = new ArrayList<>();
        List<TarifHistorique> historique = tarif.getHistorique();

        // Evénements passés archivés dans l'historique embarqué
        if (historique != null) {
            for (TarifHistorique h : historique) {
                Map<String, Object> ancienneValeur = new HashMap<>();
                ancienneValeur.put("tarif", h.getAncienTarif());
                ancienneValeur.put("assiette", h.getAncienneAssiette());
                ancienneValeur.put("categorie", h.getAncienneCategorie());
                ancienneValeur.put("statut", h.getAncienStatut());

                events.add(EvenementAuditDTO.builder()
                        .tarifId(tarif.getId())
                        .designation(tarif.getNatureOperation())
                        .typeOperation(h.getVersion() == 1 ? "CREATION" : "MODIFICATION")
                        .utilisateur(h.getModifiePar())
                        .dateEvenement(h.getDateModification())
                        .statutApres(h.getAncienStatut())
                        .ancienneValeur(ancienneValeur)
                        .motif(h.getMotif())
                        .build());
            }
        }

        // Dernier événement = état courant du tarif
        String typeDernier = determinerTypeDernierEvenement(tarif, historique);
        LocalDateTime dateDernier = determinerDateDernierEvenement(tarif);
        String utilisateurDernier = determinerUtilisateurDernierEvenement(tarif, typeDernier);

        if (dateDernier != null) {
            events.add(EvenementAuditDTO.builder()
                    .tarifId(tarif.getId())
                    .designation(tarif.getNatureOperation())
                    .typeOperation(typeDernier)
                    .utilisateur(utilisateurDernier)
                    .dateEvenement(dateDernier)
                    .statutApres(tarif.getStatut())
                    .motif(tarif.getCommentaireDirecteur())
                    .build());
        }

        return events;
    }

    private String determinerTypeDernierEvenement(Tarif tarif, List<TarifHistorique> historique) {
        if (tarif.getDatePublication() != null) return "PUBLICATION";
        if (tarif.getDateDecision() != null) {
            boolean approuve = tarif.getStatut() != null &&
                    (tarif.getStatut().equalsIgnoreCase("VALIDE") || tarif.getStatut().equalsIgnoreCase("APPROUVE"));
            return approuve ? "VALIDATION" : "REJET";
        }
        boolean jamaisModifie = historique == null || historique.isEmpty();
        return (jamaisModifie && tarif.getVersion() == 1) ? "CREATION" : "MODIFICATION";
    }

    private LocalDateTime determinerDateDernierEvenement(Tarif tarif) {
        if (tarif.getDatePublication() != null) return tarif.getDatePublication();
        if (tarif.getDateDecision() != null) return tarif.getDateDecision();
        return tarif.getDateModification();
    }

    private String determinerUtilisateurDernierEvenement(Tarif tarif, String typeOperation) {
        if ("VALIDATION".equals(typeOperation) || "REJET".equals(typeOperation)) {
            return tarif.getDirecteurId();
        }
        return tarif.getModifiePar();
    }

    public List<String> listerUtilisateursDistincts() {
        return tarifRepository.findAll().stream()
                .map(Tarif::getModifiePar)
                .filter(Objects::nonNull)
                .distinct()
                .collect(Collectors.toList());
    }

    public List<String> listerTypesOperation() {
        return List.of("CREATION", "MODIFICATION", "VALIDATION", "REJET", "PUBLICATION");
    }
}
