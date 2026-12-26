package com.example.bna.dto;


import java.util.List;

public class AnalyseConnexionRequest {
    private String email;
    private String ipAddress;
    private String dateHeure;
    private boolean succes;
    private List<LogConnexionDTO> historique;

    public AnalyseConnexionRequest() {}

    public AnalyseConnexionRequest(String email, String ipAddress, String dateHeure, boolean succes, List<LogConnexionDTO> historique) {
        this.email = email;
        this.ipAddress = ipAddress;
        this.dateHeure = dateHeure;
        this.succes = succes;
        this.historique = historique;
    }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public String getIpAddress() { return ipAddress; }
    public void setIpAddress(String ipAddress) { this.ipAddress = ipAddress; }
    public String getDateHeure() { return dateHeure; }
    public void setDateHeure(String dateHeure) { this.dateHeure = dateHeure; }
    public boolean isSucces() { return succes; }
    public void setSucces(boolean succes) { this.succes = succes; }
    public List<LogConnexionDTO> getHistorique() { return historique; }
    public void setHistorique(List<LogConnexionDTO> historique) { this.historique = historique; }
}
