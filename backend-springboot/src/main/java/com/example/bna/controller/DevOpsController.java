package com.example.bna.controller;



import com.example.bna.dto.LogsResponseDTO;
import com.example.bna.dto.RestartResponseDTO;
import com.example.bna.dto.ServiceInfoDTO;
import com.example.bna.service.DevOpsService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/devops")
@CrossOrigin(origins = "*") // adapte selon ta config CORS existante
// @PreAuthorize("hasRole('SUPER_ADMIN')") // active selon ta config Spring Security
public class DevOpsController {

    @Autowired
    private DevOpsService devOpsService;

    @GetMapping("/services")
    public List<ServiceInfoDTO> getServices() {
        return devOpsService.getServicesStatus();
    }

    @GetMapping("/services/{containerName}/logs")
    public LogsResponseDTO getLogs(
            @PathVariable String containerName,
            @RequestParam(defaultValue = "100") int lines) {
        return devOpsService.getLogs(containerName, lines);
    }

    @PostMapping("/services/{containerName}/restart")
    public RestartResponseDTO restart(@PathVariable String containerName) {
        return devOpsService.restartService(containerName);
    }
}
