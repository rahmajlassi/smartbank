package com.example.bna.controller;

import com.example.bna.dto.DecisionRequest;
import com.example.bna.dto.TarifResponse;
import com.example.bna.service.TarifValidationService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/directeur/validation")
@RequiredArgsConstructor
@CrossOrigin(origins = "http://localhost:4200")
public class TarifController {

    private final TarifValidationService validationService;

    /** GET /api/directeur/validation/tarifs : tarifs en attente de validation */
    @GetMapping("/tarifs")
    public ResponseEntity<List<TarifResponse>> getTarifsSoumis() {
        return ResponseEntity.ok(validationService.getTarifsByStatut("SOUMIS"));
    }

    /** GET /api/directeur/validation/tarifs/{id} : détail + analyse IA */
    @GetMapping("/tarifs/{id}")
    public ResponseEntity<TarifResponse> getTarifById(@PathVariable String id) {
        return ResponseEntity.ok(validationService.getTarifById(id));
    }

    /** POST /api/directeur/validation/tarifs/{id}/decision */
    @PostMapping("/tarifs/{id}/decision")
    public ResponseEntity<TarifResponse> decision(
            @PathVariable String id,
            @Valid @RequestBody DecisionRequest request) {
        return ResponseEntity.ok(validationService.traiterDecision(id, request));
    }
}