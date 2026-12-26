package com.example.bna.dto;


import java.util.List;

public class LogsResponseDTO {
    private String containerName;
    private List<String> lines;

    public String getContainerName() { return containerName; }
    public void setContainerName(String containerName) { this.containerName = containerName; }

    public List<String> getLines() { return lines; }
    public void setLines(List<String> lines) { this.lines = lines; }
}
