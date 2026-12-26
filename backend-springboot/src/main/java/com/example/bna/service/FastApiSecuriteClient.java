package com.example.bna.service;

import com.example.bna.dto.AnalyseConnexionRequest;
import com.example.bna.dto.AnomalieDetecteeDTO;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.util.Collections;
import java.util.List;

@Service
public class FastApiSecuriteClient {

    private final RestTemplate restTemplate = new RestTemplate();

    @Value("${fastapi.securite.url:http://localhost:8000/api/ia/securite/analyser}")
    private String fastApiUrl;

    public List<AnomalieDetecteeDTO> analyser(AnalyseConnexionRequest request) {
        try {
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            HttpEntity<AnalyseConnexionRequest> entity = new HttpEntity<>(request, headers);

            AnomalieDetecteeDTO[] result = restTemplate.postForObject(fastApiUrl, entity, AnomalieDetecteeDTO[].class);
            return result != null ? List.of(result) : Collections.emptyList();
        } catch (Exception e) {
            // Si FastAPI est down, on ne bloque jamais le login pour ça
            System.err.println("Erreur appel FastAPI sécurité : " + e.getMessage());
            return Collections.emptyList();
        }
    }
}