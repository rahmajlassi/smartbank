package com.example.bna.controller;


import com.example.bna.dto.EvenementAuditDTO;
import com.example.bna.service.AuditeurHistoriqueService;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/auditeur/historique")
@RequiredArgsConstructor
@CrossOrigin(origins = "http://localhost:4200")
public class AuditeurHistoriqueController {

    private final AuditeurHistoriqueService auditeurHistoriqueService;

    @GetMapping
    public ResponseEntity<Map<String, Object>> getHistorique(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime dateDebut,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime dateFin,
            @RequestParam(required = false) String utilisateur,
            @RequestParam(required = false) String typeOperation,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {

        List<EvenementAuditDTO> tous = auditeurHistoriqueService.getHistoriqueComplet(
                dateDebut, dateFin, utilisateur, typeOperation);

        int total = tous.size();
        int from = Math.min(page * size, total);
        int to = Math.min(from + size, total);
        List<EvenementAuditDTO> resultatPage = tous.subList(from, to);

        Map<String, Object> reponse = new HashMap<>();
        reponse.put("data", resultatPage);
        reponse.put("total", total);
        reponse.put("page", page);
        reponse.put("size", size);
        return ResponseEntity.ok(reponse);
    }

    @GetMapping("/utilisateurs")
    public ResponseEntity<List<String>> getUtilisateurs() {
        return ResponseEntity.ok(auditeurHistoriqueService.listerUtilisateursDistincts());
    }

    @GetMapping("/types-operation")
    public ResponseEntity<List<String>> getTypesOperation() {
        return ResponseEntity.ok(auditeurHistoriqueService.listerTypesOperation());
    }
}
