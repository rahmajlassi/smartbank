package com.example.bna.config;

import com.example.bna.model.Role;
import com.example.bna.model.Utilisateur;
import com.example.bna.repository.UtilisateurRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

import java.time.LocalDateTime;

@Configuration
public class AdminSeeder implements CommandLineRunner {

    @Autowired
    private UtilisateurRepository utilisateurRepository;

    private final BCryptPasswordEncoder encoder = new BCryptPasswordEncoder();

    @Override
    public void run(String... args) {
        try {
            String emailAdmin = "admin@bna.tn";

            System.out.println("🔍 SEEDER: démarrage...");

            if (utilisateurRepository.existsByEmail(emailAdmin)) {
                System.out.println("⚠️ SEEDER: admin déjà existant, skip");
                return;
            }

            Utilisateur admin = new Utilisateur();
            admin.setNom("Admin");
            admin.setPrenom("Super");
            admin.setEmail(emailAdmin);
            admin.setMotDePasse(encoder.encode("Admin@2026"));
            admin.setRole(Role.SUPER_ADMIN);
            admin.setAgence(null);
            admin.setActif(true);
            admin.setDateCreation(LocalDateTime.now());

            utilisateurRepository.save(admin);
            System.out.println("✅ SEEDER: Compte SUPER_ADMIN créé : " + emailAdmin + " / Admin@2026");

        } catch (Exception e) {
            System.out.println("❌ SEEDER ERREUR : " + e.getClass().getName() + " - " + e.getMessage());
            e.printStackTrace();
        }
    }
}