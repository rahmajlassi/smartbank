package com.example.bna.service;


import com.example.bna.dto.*;
import com.example.bna.model.Role;
import com.example.bna.model.Utilisateur;
import com.example.bna.repository.UtilisateurRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class UtilisateurService {

    @Autowired
    private UtilisateurRepository utilisateurRepository;

    private final BCryptPasswordEncoder encoder = new BCryptPasswordEncoder();

    public List<UtilisateurResponseDTO> getAllUtilisateurs() {
        return utilisateurRepository.findAll().stream().map(this::toDTO).collect(Collectors.toList());
    }

    public List<UtilisateurResponseDTO> getUtilisateursByRole(Role role) {
        return utilisateurRepository.findByRole(role).stream().map(this::toDTO).collect(Collectors.toList());
    }

    public UtilisateurResponseDTO getUtilisateurById(String id) {
        Utilisateur u = utilisateurRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Utilisateur introuvable avec id : " + id));
        return toDTO(u);
    }

    public UtilisateurResponseDTO createUtilisateur(CreateUtilisateurRequest request) {
        if (utilisateurRepository.existsByEmail(request.getEmail())) {
            throw new RuntimeException("Un utilisateur avec cet email existe déjà : " + request.getEmail());
        }
        if ((request.getRole() == Role.DIRECTEUR_AGENCE || request.getRole() == Role.CONSEILLER_BANCAIRE)
                && (request.getAgence() == null || request.getAgence().isBlank())) {
            throw new RuntimeException("L'agence est obligatoire pour ce rôle.");
        }

        Utilisateur u = new Utilisateur();
        u.setNom(request.getNom());
        u.setPrenom(request.getPrenom());
        u.setEmail(request.getEmail());
        u.setMotDePasse(encoder.encode(request.getMotDePasse()));
        u.setRole(request.getRole());
        u.setAgence(request.getAgence());
        u.setActif(true);
        u.setDateCreation(LocalDateTime.now());

        return toDTO(utilisateurRepository.save(u));
    }

    public UtilisateurResponseDTO updateUtilisateur(String id, UpdateUtilisateurRequest request) {
        Utilisateur u = utilisateurRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Utilisateur introuvable avec id : " + id));

        if (request.getNom() != null) u.setNom(request.getNom());
        if (request.getPrenom() != null) u.setPrenom(request.getPrenom());

        if (request.getEmail() != null && !request.getEmail().equals(u.getEmail())) {
            if (utilisateurRepository.existsByEmail(request.getEmail())) {
                throw new RuntimeException("Un utilisateur avec cet email existe déjà : " + request.getEmail());
            }
            u.setEmail(request.getEmail());
        }

        if (request.getRole() != null) u.setRole(request.getRole());
        if (request.getAgence() != null) u.setAgence(request.getAgence());
        if (request.getActif() != null) u.setActif(request.getActif());

        return toDTO(utilisateurRepository.save(u));
    }

    public void changerMotDePasse(String id, ChangePasswordRequest request) {
        Utilisateur u = utilisateurRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Utilisateur introuvable avec id : " + id));
        u.setMotDePasse(encoder.encode(request.getNouveauMotDePasse()));
        utilisateurRepository.save(u);
    }

    public UtilisateurResponseDTO toggleActif(String id) {
        Utilisateur u = utilisateurRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Utilisateur introuvable avec id : " + id));
        u.setActif(!u.isActif());
        return toDTO(utilisateurRepository.save(u));
    }

    public void deleteUtilisateur(String id) {
        if (!utilisateurRepository.existsById(id)) {
            throw new RuntimeException("Utilisateur introuvable avec id : " + id);
        }
        utilisateurRepository.deleteById(id);
    }

    private UtilisateurResponseDTO toDTO(Utilisateur u) {
        return new UtilisateurResponseDTO(u.getId(), u.getNom(), u.getPrenom(), u.getEmail(), u.getRole(),
                u.getAgence(), u.isActif(), u.getDateCreation(), u.getDerniereConnexion());
    }
}
