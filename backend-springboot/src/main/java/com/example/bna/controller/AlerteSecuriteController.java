package com.example.bna.controller;


import com.example.bna.dto.AlerteSecuriteResponseDTO;
import com.example.bna.model.SeveriteAlerte;
import com.example.bna.model.StatutAlerte;
import com.example.bna.service.AlerteSecuriteService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin/alertes-securite")
@CrossOrigin(origins = "*")
public class AlerteSecuriteController {

    @Autowired
    private AlerteSecuriteService alerteSecuriteService;

    @GetMapping
    public ResponseEntity<List<AlerteSecuriteResponseDTO>> getAll(
            @RequestParam(required = false) StatutAlerte statut,
            @RequestParam(required = false) SeveriteAlerte severite) {
        return ResponseEntity.ok(alerteSecuriteService.getAlertes(statut, severite));
    }

    @PatchMapping("/{id}/traiter")
    public ResponseEntity<AlerteSecuriteResponseDTO> traiter(@PathVariable String id) {
        return ResponseEntity.ok(alerteSecuriteService.marquerTraite(id));
    }

    @PatchMapping("/{id}/ignorer")
    public ResponseEntity<AlerteSecuriteResponseDTO> ignorer(@PathVariable String id) {
        return ResponseEntity.ok(alerteSecuriteService.ignorer(id));
    }

    @PostMapping("/{id}/bloquer-compte")
    public ResponseEntity<AlerteSecuriteResponseDTO> bloquerCompte(@PathVariable String id) {
        return ResponseEntity.ok(alerteSecuriteService.bloquerCompte(id));
    }
}
