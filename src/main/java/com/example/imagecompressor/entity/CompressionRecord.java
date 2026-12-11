package com.example.imagecompressor.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "compression_records")
public class CompressionRecord {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String originalFilename;
    private long originalSizeBytes;
    private long compressedSizeBytes;
    private double savedPercentage;
    private int width;
    private int height;
    private String outputFormat;
    private LocalDateTime createdAt;

    public CompressionRecord() {
    }

    public CompressionRecord(String originalFilename, long originalSizeBytes, long compressedSizeBytes,
                             double savedPercentage, int width, int height, String outputFormat) {
        this.originalFilename = originalFilename;
        this.originalSizeBytes = originalSizeBytes;
        this.compressedSizeBytes = compressedSizeBytes;
        this.savedPercentage = savedPercentage;
        this.width = width;
        this.height = height;
        this.outputFormat = outputFormat;
        this.createdAt = LocalDateTime.now();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getOriginalFilename() { return originalFilename; }
    public void setOriginalFilename(String originalFilename) { this.originalFilename = originalFilename; }

    public long getOriginalSizeBytes() { return originalSizeBytes; }
    public void setOriginalSizeBytes(long originalSizeBytes) { this.originalSizeBytes = originalSizeBytes; }

    public long getCompressedSizeBytes() { return compressedSizeBytes; }
    public void setCompressedSizeBytes(long compressedSizeBytes) { this.compressedSizeBytes = compressedSizeBytes; }

    public double getSavedPercentage() { return savedPercentage; }
    public void setSavedPercentage(double savedPercentage) { this.savedPercentage = savedPercentage; }

    public int getWidth() { return width; }
    public void setWidth(int width) { this.width = width; }

    public int getHeight() { return height; }
    public void setHeight(int height) { this.height = height; }

    public String getOutputFormat() { return outputFormat; }
    public void setOutputFormat(String outputFormat) { this.outputFormat = outputFormat; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}
