package com.example.bna.service;

import com.example.bna.dto.*;
import com.example.bna.model.*;
import com.example.bna.repository.AlerteSecuriteRepository;
import com.example.bna.repository.LogConnexionRepository;
import com.example.bna.repository.UtilisateurRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class AuthService {

    @Autowired
    private UtilisateurRepository utilisateurRepository;

    @Autowired
    private LogConnexionRepository logConnexionRepository;

    @Autowired
    private AlerteSecuriteRepository alerteSecuriteRepository;

    @Autowired
    private FastApiSecuriteClient fastApiSecuriteClient;

    @Autowired
    private EmailService emailService;

    private final BCryptPasswordEncoder encoder = new BCryptPasswordEncoder();

    public LoginResponse login(LoginRequest request) {
        Optional<Utilisateur> optUser = utilisateurRepository.findByEmail(request.getEmail());

        // Cas particulier : compte existant mais désactivé/bloqué.
        // On refuse immédiatement SANS logger de tentative ni déclencher l'analyse
        // d'anomalies, sinon un compte déjà bloqué continue de générer de nouvelles
        // alertes ECHECS_REPETES à chaque tentative de connexion.
        if (optUser.isPresent() && !optUser.get().isActif()) {
            return new LoginResponse(false, "Ce compte est désactivé. Contactez un administrateur.", null, null, null, null);
        }

        boolean succes = optUser.isPresent()
                && encoder.matches(request.getMotDePasse(), optUser.get().getMotDePasse());

        // 1. Récupérer l'historique AVANT d'enregistrer la tentative actuelle
        List<LogConnexion> historiqueBrut = logConnexionRepository.findTop20ByEmailOrderByDateHeureDesc(request.getEmail());

        LocalDateTime maintenant = LocalDateTime.now();

        // 2. Enregistrer la tentative actuelle
        LogConnexion log = new LogConnexion();
        log.setEmail(request.getEmail());
        log.setIpAddress(request.getIpAddress());
        log.setUserAgent(request.getUserAgent());
        log.setSucces(succes);
        log.setDateHeure(maintenant);
        logConnexionRepository.save(log);

        // 3. Construire la requête d'analyse pour FastAPI
        List<LogConnexionDTO> historiqueDTO = historiqueBrut.stream()
                .map(h -> new LogConnexionDTO(h.getEmail(), h.getIpAddress(), h.getDateHeure().toString(), h.isSucces()))
                .collect(Collectors.toList());

        AnalyseConnexionRequest analyseRequest = new AnalyseConnexionRequest(
                request.getEmail(), request.getIpAddress(), maintenant.toString(), succes, historiqueDTO
        );

        // 4. Appeler FastAPI pour détecter les anomalies
        List<AnomalieDetecteeDTO> anomalies = fastApiSecuriteClient.analyser(analyseRequest);

        // 5. Persister les alertes détectées
        for (AnomalieDetecteeDTO a : anomalies) {
            AlerteSecurite alerte = new AlerteSecurite();
            alerte.setEmail(request.getEmail());
            alerte.setUtilisateurId(optUser.map(Utilisateur::getId).orElse(null));
            alerte.setIpAddress(request.getIpAddress());
            alerte.setTypeAnomalie(TypeAnomalie.valueOf(a.getTypeAnomalie()));
            alerte.setDescription(a.getDescription());
            alerte.setSeverite(SeveriteAlerte.valueOf(a.getSeverite()));
            alerte.setStatut(StatutAlerte.NON_TRAITE);
            alerte.setDateDetection(maintenant);
            alerteSecuriteRepository.save(alerte);
        }

        // 6. Réponse au front
        if (!succes) {
            return new LoginResponse(false, "Email ou mot de passe incorrect.", null, null, null, null);
        }

        Utilisateur u = optUser.get();
        u.setDerniereConnexion(maintenant);
        utilisateurRepository.save(u);

        return new LoginResponse(true, "Connexion réussie.", u.getId(), u.getNom(), u.getPrenom(), u.getRole().toString());
    }

    public ApiResponse forgotPassword(String email) {
        Optional<Utilisateur> optUser = utilisateurRepository.findByEmail(email);

        // Réponse volontairement identique que le compte existe ou non,
        // pour ne pas révéler quels emails sont enregistrés (énumération de comptes)
        if (optUser.isEmpty() || !optUser.get().isActif()) {
            return new ApiResponse(true, "Si ce compte existe, un email a été envoyé.");
        }

        Utilisateur u = optUser.get();
        String token = UUID.randomUUID().toString();
        u.setResetToken(token);
        u.setResetTokenExpiration(LocalDateTime.now().plusHours(1));
        utilisateurRepository.save(u);

        emailService.envoyerLienReinitialisation(u.getEmail(), token);

        return new ApiResponse(true, "Si ce compte existe, un email a été envoyé.");
    }

    public ApiResponse resetPassword(ResetPasswordRequest request) {
        Optional<Utilisateur> optUser = utilisateurRepository.findByResetToken(request.getToken());

        if (optUser.isEmpty()) {
            return new ApiResponse(false, "Lien invalide ou expiré.");
        }

        Utilisateur u = optUser.get();

        if (u.getResetTokenExpiration() == null || u.getResetTokenExpiration().isBefore(LocalDateTime.now())) {
            return new ApiResponse(false, "Lien invalide ou expiré.");
        }

        u.setMotDePasse(encoder.encode(request.getNouveauMotDePasse()));
        u.setResetToken(null);
        u.setResetTokenExpiration(null);
        utilisateurRepository.save(u);

        return new ApiResponse(true, "Mot de passe réinitialisé avec succès.");
    }
}