package com.example.bna.service;

import com.example.bna.model.Tarif;
import com.example.bna.model.TarifHistorique;
import com.example.bna.repository.TarifRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import java.time.LocalDateTime;
import java.util.*;

@Service
public class TarifService {

    @Autowired
    private TarifRepository tarifRepository;

    // ============================================================
    // COEUR DE L'ERP : MODIFICATION AVEC VERSIONING COMPLET
    // ============================================================
    public Tarif modifierTarif(String id, Tarif tarifModifie, String utilisateur, String motif) {

        // ETAPE 1 : Lire le tarif existant depuis MongoDB
        Tarif tarif = tarifRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Tarif introuvable : " + id));

        // ETAPE 2 : Archiver l'ancienne version dans historique
        TarifHistorique hist = new TarifHistorique(
                tarif.getVersion(),
                tarif.getTarif(),
                tarif.getAssiette(),
                tarif.getCategorie(),
                tarif.getStatut(),
                tarif.getModifiePar(),
                tarif.getDateModification(),
                motif
        );
        if (tarif.getHistorique() == null) tarif.setHistorique(new ArrayList<>());
        tarif.getHistorique().add(hist);

        // ETAPE 3 : Appliquer les nouvelles valeurs
        tarif.setNatureOperation(tarifModifie.getNatureOperation());
        tarif.setAssiette(tarifModifie.getAssiette());
        tarif.setTarif(tarifModifie.getTarif());
        tarif.setCategorie(
                tarifModifie.getCategorie() != null && !tarifModifie.getCategorie().isEmpty()
                        ? tarifModifie.getCategorie()
                        : detecterCategorie(tarifModifie.getNatureOperation())
        );

        // ETAPE 4 : Incrémenter version, repasser en BROUILLON
        tarif.setVersion(tarif.getVersion() + 1);
        tarif.setStatut("BROUILLON");
        tarif.setModifiePar(utilisateur);
        tarif.setDateModification(LocalDateTime.now());

        // ETAPE 5 : Sauvegarder dans MongoDB
        return tarifRepository.save(tarif);
    }

    public List<Tarif> getTousLesTarifs() {
        return tarifRepository.findAll();
    }

    public Optional<Tarif> getTarifById(String id) {
        return tarifRepository.findById(id);
    }

    public List<Tarif> getTarifsByStatut(String statut) {
        return tarifRepository.findByStatut(statut);
    }

    public List<Tarif> getTarifsByCategorie(String categorie) {
        return tarifRepository.findByCategorie(categorie);
    }

    public List<Tarif> rechercherTarifs(String keyword) {
        return tarifRepository.searchByNatureOperation(keyword);
    }

    public Tarif creerTarif(Tarif tarif, String utilisateur) {
        tarif.setStatut("BROUILLON");
        tarif.setVersion(1);
        tarif.setModifiePar(utilisateur);
        tarif.setDateModification(LocalDateTime.now());
        tarif.setActif(true);
        tarif.setHistorique(new ArrayList<>());
        if (tarif.getCategorie() == null || tarif.getCategorie().isEmpty())
            tarif.setCategorie(detecterCategorie(tarif.getNatureOperation()));
        return tarifRepository.save(tarif);
    }

    public Tarif soumettrePourValidation(String id, String utilisateur) {
        Tarif t = tarifRepository.findById(id).orElseThrow(() -> new RuntimeException("Tarif introuvable"));
        t.setStatut("EN_ATTENTE");
        t.setModifiePar(utilisateur);
        t.setDateModification(LocalDateTime.now());
        return tarifRepository.save(t);
    }

    public Tarif validerTarif(String id, String utilisateur) {
        Tarif t = tarifRepository.findById(id).orElseThrow(() -> new RuntimeException("Tarif introuvable"));
        t.setStatut("VALIDE");
        t.setModifiePar(utilisateur);
        t.setDateModification(LocalDateTime.now());
        return tarifRepository.save(t);
    }

    public Tarif publierTarif(String id, String utilisateur) {
        Tarif t = tarifRepository.findById(id).orElseThrow(() -> new RuntimeException("Tarif introuvable"));
        t.setStatut("PUBLIE");
        t.setDatePublication(LocalDateTime.now());
        t.setModifiePar(utilisateur);
        return tarifRepository.save(t);
    }

    public Tarif rejeterTarif(String id, String utilisateur, String motif) {
        Tarif t = tarifRepository.findById(id).orElseThrow(() -> new RuntimeException("Tarif introuvable"));
        t.setStatut("REJETE");
        t.setModifiePar(utilisateur);
        t.setDateModification(LocalDateTime.now());
        return tarifRepository.save(t);
    }

    public void supprimerTarif(String id) {
        tarifRepository.deleteById(id);
    }

    public Map<String, Long> getStatistiques() {
        Map<String, Long> stats = new HashMap<>();
        stats.put("total", tarifRepository.count());
        stats.put("brouillon", (long) tarifRepository.findByStatut("BROUILLON").size());
        stats.put("valide", (long) tarifRepository.findByStatut("VALIDE").size());
        stats.put("publie", (long) tarifRepository.findByStatut("PUBLIE").size());
        stats.put("enAttente", (long) tarifRepository.findByStatut("EN_ATTENTE").size());
        stats.put("effets", (long) tarifRepository.findByCategorie("EFFETS").size());
        stats.put("cheques", (long) tarifRepository.findByCategorie("CHEQUES").size());
        stats.put("virements", (long) tarifRepository.findByCategorie("VIREMENTS").size());
        stats.put("aval", (long) tarifRepository.findByCategorie("AVAL").size());
        return stats;
    }

    public List<Tarif> importerDocumentBNA(List<Map<String, String>> lignes, String utilisateur) {
        List<Tarif> result = new ArrayList<>();
        for (Map<String, String> ligne : lignes) {
            String nature = ligne.getOrDefault("NATURE D'OPERATION", "").trim();
            String assiette = ligne.getOrDefault("ASSIETTE", "").trim();
            String tarifVal = ligne.getOrDefault("TARIF", "").trim();
            if (!nature.isEmpty()) {
                Tarif t = new Tarif();
                t.setNatureOperation(nature);
                t.setAssiette(assiette);
                t.setTarif(tarifVal);
                t.setCategorie(detecterCategorie(nature));
                t.setStatut("PUBLIE");
                t.setVersion(1);
                t.setModifiePar(utilisateur);
                t.setDateModification(LocalDateTime.now());
                t.setDatePublication(LocalDateTime.now());
                t.setActif(true);
                t.setHistorique(new ArrayList<>());
                result.add(tarifRepository.save(t));
            }
        }
        return result;
    }

    private String detecterCategorie(String nature) {
        if (nature == null) return "DIVERS";
        String u = nature.toUpperCase();
        if (u.contains("EFFET") || u.contains("ESCOMPTE") || u.contains("PROT")) return "EFFETS";
        if (u.contains("CHEQUE") || u.contains("CHÈQUE") || u.contains("CNP")) return "CHEQUES";
        if (u.contains("VIREMENT") || u.contains("PRÉLÈVEMENT") || u.contains("PRELEVEMENT")) return "VIREMENTS";
        if (u.contains("AVAL") || u.contains("BILLET DE TRESORERIE")) return "AVAL";
        return "DIVERS";
    }
}