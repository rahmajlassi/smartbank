package com.example.bna.service;



import org.springframework.stereotype.Service;

@Service
public class EmailService {

    // TODO: remplacer par un vrai envoi via JavaMailSender (spring-boot-starter-mail)
    // quand un serveur SMTP sera configuré (application.properties : spring.mail.*)
    public void envoyerLienReinitialisation(String email, String token) {
        String lien = "http://localhost:4200/reset-password?token=" + token;
        System.out.println("=== EMAIL RESET PASSWORD ===");
        System.out.println("À : " + email);
        System.out.println("Lien : " + lien);
        System.out.println("=============================");
    }
}