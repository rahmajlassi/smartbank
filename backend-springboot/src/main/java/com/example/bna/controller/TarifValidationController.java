package com.example.bna.controller;

import com.example.bna.dto.DecisionRequest;
import com.example.bna.dto.TarifResponse;
import com.example.bna.service.TarifValidationService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/tarifs")
@RequiredArgsConstructor
@CrossOrigin(origins = "http://localhost:4200")
public class TarifValidationController {

    private final TarifValidationService validationService;

    /**
     * POST /api/tarifs/{id}/valider
     * Décision du Directeur : approuver ou rejeter
     * Body : { "decision": "approuver|rejeter", "commentaire": "...", "directeur_id": "..." }
     */
    @PostMapping("/{id}/valider")
    @PreAuthorize("hasRole('DIRECTEUR')")
    public ResponseEntity<TarifResponse> validerTarif(
            @PathVariable String id,
            @Valid @RequestBody DecisionRequest request) {
        return ResponseEntity.ok(validationService.traiterDecision(id, request));
    }
}