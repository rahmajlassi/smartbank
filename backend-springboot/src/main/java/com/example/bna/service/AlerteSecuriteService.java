package com.example.bna.service;


import com.example.bna.dto.AlerteSecuriteResponseDTO;
import com.example.bna.model.AlerteSecurite;
import com.example.bna.model.SeveriteAlerte;
import com.example.bna.model.StatutAlerte;
import com.example.bna.model.Utilisateur;
import com.example.bna.repository.AlerteSecuriteRepository;
import com.example.bna.repository.UtilisateurRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
public class AlerteSecuriteService {

    @Autowired
    private AlerteSecuriteRepository alerteSecuriteRepository;

    @Autowired
    private UtilisateurRepository utilisateurRepository;

    public List<AlerteSecuriteResponseDTO> getAlertes(StatutAlerte statut, SeveriteAlerte severite) {
        List<AlerteSecurite> toutes = alerteSecuriteRepository.findAllByOrderByDateDetectionDesc();

        return toutes.stream()
                .filter(a -> statut == null || a.getStatut() == statut)
                .filter(a -> severite == null || a.getSeverite() == severite)
                .map(this::toDTO)
                .collect(Collectors.toList());
    }

    public AlerteSecuriteResponseDTO marquerTraite(String id) {
        AlerteSecurite a = alerteSecuriteRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Alerte introuvable avec id : " + id));
        a.setStatut(StatutAlerte.TRAITE);
        return toDTO(alerteSecuriteRepository.save(a));
    }

    public AlerteSecuriteResponseDTO ignorer(String id) {
        AlerteSecurite a = alerteSecuriteRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Alerte introuvable avec id : " + id));
        a.setStatut(StatutAlerte.IGNORE);
        return toDTO(alerteSecuriteRepository.save(a));
    }

    public AlerteSecuriteResponseDTO bloquerCompte(String id) {
        AlerteSecurite a = alerteSecuriteRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Alerte introuvable avec id : " + id));

        Optional<Utilisateur> optUser = a.getUtilisateurId() != null
                ? utilisateurRepository.findById(a.getUtilisateurId())
                : utilisateurRepository.findByEmail(a.getEmail());

        if (optUser.isEmpty()) {
            throw new RuntimeException("Impossible de trouver l'utilisateur associé à cette alerte.");
        }

        Utilisateur u = optUser.get();
        u.setActif(false);
        utilisateurRepository.save(u);

        a.setStatut(StatutAlerte.TRAITE);
        return toDTO(alerteSecuriteRepository.save(a));
    }

    private AlerteSecuriteResponseDTO toDTO(AlerteSecurite a) {
        return new AlerteSecuriteResponseDTO(
                a.getId(), a.getUtilisateurId(), a.getEmail(), a.getIpAddress(),
                a.getTypeAnomalie().toString(), a.getDescription(), a.getSeverite().toString(),
                a.getStatut().toString(), a.getDateDetection()
        );
    }
}
