package com.example.bna.service;



import com.example.bna.config.DevOpsProperties;
import com.example.bna.dto.LogsResponseDTO;
import com.example.bna.dto.RestartResponseDTO;
import com.example.bna.dto.ServiceInfoDTO;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class DevOpsService {

    @Autowired
    private DevOpsProperties devOpsProperties;

    public List<ServiceInfoDTO> getServicesStatus() {
        Map<String, String> services = devOpsProperties.getServices();
        Map<String, String[]> dockerPsResult = runDockerPs();

        List<ServiceInfoDTO> result = new ArrayList<>();
        for (Map.Entry<String, String> entry : services.entrySet()) {
            String logicalName = entry.getKey();
            String containerName = entry.getValue();

            ServiceInfoDTO dto = new ServiceInfoDTO();
            dto.setServiceName(logicalName);
            dto.setContainerName(containerName);

            String[] info = dockerPsResult.get(containerName);
            if (info != null) {
                String statusRaw = info[0]; // ex: "Up 2 hours" ou "Exited (1) 5 minutes ago"
                dto.setUptime(statusRaw);
                dto.setImage(info[1]);
                dto.setContainerId(info[2]);
                dto.setStatus(statusRaw.startsWith("Up") ? "UP" : "DOWN");
            } else {
                dto.setStatus("INCONNU");
                dto.setUptime("Conteneur introuvable");
            }
            result.add(dto);
        }
        return result;
    }

    private Map<String, String[]> runDockerPs() {
        Map<String, String[]> map = new HashMap<>();
        try {
            ProcessBuilder pb = new ProcessBuilder(
                    "docker", "ps", "-a",
                    "--format", "{{.Names}}|{{.Status}}|{{.Image}}|{{.ID}}"
            );
            pb.redirectErrorStream(true);
            Process process = pb.start();

            try (BufferedReader reader = new BufferedReader(new InputStreamReader(process.getInputStream()))) {
                String line;
                while ((line = reader.readLine()) != null) {
                    String[] parts = line.split("\\|", 4);
                    if (parts.length == 4) {
                        map.put(parts[0], new String[]{parts[1], parts[2], parts[3]});
                    }
                }
            }
            process.waitFor();
        } catch (Exception e) {
            System.err.println("Erreur docker ps : " + e.getMessage());
        }
        return map;
    }

    public LogsResponseDTO getLogs(String containerName, int lines) {
        LogsResponseDTO dto = new LogsResponseDTO();
        dto.setContainerName(containerName);
        List<String> logLines = new ArrayList<>();

        try {
            ProcessBuilder pb = new ProcessBuilder(
                    "docker", "logs", "--tail", String.valueOf(lines), containerName
            );
            pb.redirectErrorStream(true);
            Process process = pb.start();

            try (BufferedReader reader = new BufferedReader(new InputStreamReader(process.getInputStream()))) {
                String line;
                while ((line = reader.readLine()) != null) {
                    logLines.add(line);
                }
            }
            process.waitFor();
        } catch (Exception e) {
            logLines.add("Erreur lors de la récupération des logs : " + e.getMessage());
        }

        dto.setLines(logLines);
        return dto;
    }

    public RestartResponseDTO restartService(String containerName) {
        RestartResponseDTO dto = new RestartResponseDTO();
        try {
            ProcessBuilder pb = new ProcessBuilder("docker", "restart", containerName);
            pb.redirectErrorStream(true);
            Process process = pb.start();

            StringBuilder output = new StringBuilder();
            try (BufferedReader reader = new BufferedReader(new InputStreamReader(process.getInputStream()))) {
                String line;
                while ((line = reader.readLine()) != null) {
                    output.append(line).append("\n");
                }
            }
            int exitCode = process.waitFor();

            if (exitCode == 0) {
                dto.setSuccess(true);
                dto.setMessage("Service " + containerName + " redémarré avec succès.");
            } else {
                dto.setSuccess(false);
                dto.setMessage("Échec du redémarrage : " + output);
            }
        } catch (Exception e) {
            dto.setSuccess(false);
            dto.setMessage("Erreur : " + e.getMessage());
        }
        return dto;
    }
}
