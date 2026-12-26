package com.example.bna.dto;

public class LogConnexionDTO {
    private String email;
    private String ipAddress;
    private String dateHeure;
    private boolean succes;

    public LogConnexionDTO() {}

    public LogConnexionDTO(String email, String ipAddress, String dateHeure, boolean succes) {
        this.email = email;
        this.ipAddress = ipAddress;
        this.dateHeure = dateHeure;
        this.succes = succes;
    }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public String getIpAddress() { return ipAddress; }
    public void setIpAddress(String ipAddress) { this.ipAddress = ipAddress; }
    public String getDateHeure() { return dateHeure; }
    public void setDateHeure(String dateHeure) { this.dateHeure = dateHeure; }
    public boolean isSucces() { return succes; }
    public void setSucces(boolean succes) { this.succes = succes; }
}
