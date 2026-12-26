package com.example.bna.dto;



public class AnomalieDetecteeDTO {
    private String typeAnomalie;
    private String description;
    private String severite;

    public AnomalieDetecteeDTO() {}

    public String getTypeAnomalie() { return typeAnomalie; }
    public void setTypeAnomalie(String typeAnomalie) { this.typeAnomalie = typeAnomalie; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public String getSeverite() { return severite; }
    public void setSeverite(String severite) { this.severite = severite; }
}
