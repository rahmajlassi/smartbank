package com.example.bna.controller;


import com.example.bna.dto.*;
import com.example.bna.model.Role;
import com.example.bna.service.UtilisateurService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin/utilisateurs")
@CrossOrigin(origins = "*")
public class UtilisateurController {

    @Autowired
    private UtilisateurService utilisateurService;

    @GetMapping
    public ResponseEntity<List<UtilisateurResponseDTO>> getAll(@RequestParam(required = false) Role role) {
        if (role != null) return ResponseEntity.ok(utilisateurService.getUtilisateursByRole(role));
        return ResponseEntity.ok(utilisateurService.getAllUtilisateurs());
    }

    @GetMapping("/{id}")
    public ResponseEntity<UtilisateurResponseDTO> getById(@PathVariable String id) {
        return ResponseEntity.ok(utilisateurService.getUtilisateurById(id));
    }

    @PostMapping
    public ResponseEntity<UtilisateurResponseDTO> create(@RequestBody CreateUtilisateurRequest request) {
        return ResponseEntity.ok(utilisateurService.createUtilisateur(request));
    }

    @PutMapping("/{id}")
    public ResponseEntity<UtilisateurResponseDTO> update(@PathVariable String id, @RequestBody UpdateUtilisateurRequest request) {
        return ResponseEntity.ok(utilisateurService.updateUtilisateur(id, request));
    }

    @PatchMapping("/{id}/mot-de-passe")
    public ResponseEntity<Void> changerMotDePasse(@PathVariable String id, @RequestBody ChangePasswordRequest request) {
        utilisateurService.changerMotDePasse(id, request);
        return ResponseEntity.ok().build();
    }

    @PatchMapping("/{id}/toggle-actif")
    public ResponseEntity<UtilisateurResponseDTO> toggleActif(@PathVariable String id) {
        return ResponseEntity.ok(utilisateurService.toggleActif(id));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable String id) {
        utilisateurService.deleteUtilisateur(id);
        return ResponseEntity.noContent().build();
    }
}