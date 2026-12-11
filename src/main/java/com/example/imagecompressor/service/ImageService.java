package com.example.imagecompressor.service;

import com.example.imagecompressor.entity.CompressionRecord;
import com.example.imagecompressor.repository.CompressionRecordRepository;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import javax.imageio.IIOImage;
import javax.imageio.ImageIO;
import javax.imageio.ImageWriteParam;
import javax.imageio.ImageWriter;
import javax.imageio.stream.ImageOutputStream;
import java.awt.Color;
import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.HashSet;
import java.util.Iterator;
import java.util.List;
import java.util.Set;
import java.util.zip.ZipEntry;
import java.util.zip.ZipOutputStream;

@Service
public class ImageService {

    private final CompressionRecordRepository repository;

    public ImageService(CompressionRecordRepository repository) {
        this.repository = repository;
    }

    public record CompressedImageResult(
            byte[] data,
            String filename,
            String contentType,
            CompressionRecord record
    ) {}

    public record BatchCompressedResult(
            byte[] zipData,
            int count,
            long totalOriginalBytes,
            long totalCompressedBytes,
            double savedPercentage
    ) {}

    public CompressedImageResult compressAndResize(
            MultipartFile file,
            Integer targetWidth,
            Integer targetHeight,
            float quality,
            String format
    ) throws IOException {

        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("කරුණාකර image file එකක් තෝරන්න.");
        }

        BufferedImage originalImage = ImageIO.read(file.getInputStream());
        if (originalImage == null) {
            throw new IllegalArgumentException("මෙම file එක valid image එකක් නොවේ (JPG, PNG, BMP භාවිතා කරන්න).");
        }

        int origWidth = originalImage.getWidth();
        int origHeight = originalImage.getHeight();

        int newWidth = origWidth;
        int newHeight = origHeight;

        boolean hasWidth = targetWidth != null && targetWidth > 0;
        boolean hasHeight = targetHeight != null && targetHeight > 0;

        if (hasWidth && hasHeight) {
            newWidth = targetWidth;
            newHeight = targetHeight;
        } else if (hasWidth) {
            newWidth = targetWidth;
            newHeight = Math.max(1, (int) Math.round((double) origHeight * targetWidth / origWidth));
        } else if (hasHeight) {
            newHeight = targetHeight;
            newWidth = Math.max(1, (int) Math.round((double) origWidth * targetHeight / origHeight));
        }

        String normalizedFormat = (format != null && format.equalsIgnoreCase("png")) ? "png" : "jpg";
        int imageType = normalizedFormat.equals("png") ? BufferedImage.TYPE_INT_ARGB : BufferedImage.TYPE_INT_RGB;

        BufferedImage resizedImage = new BufferedImage(newWidth, newHeight, imageType);
        Graphics2D g2d = resizedImage.createGraphics();
        g2d.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BICUBIC);
        g2d.setRenderingHint(RenderingHints.KEY_RENDERING, RenderingHints.VALUE_RENDER_QUALITY);
        g2d.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);

        if (normalizedFormat.equals("jpg")) {
            g2d.setColor(Color.WHITE);
            g2d.fillRect(0, 0, newWidth, newHeight);
        }

        g2d.drawImage(originalImage, 0, 0, newWidth, newHeight, null);
        g2d.dispose();

        ByteArrayOutputStream baos = new ByteArrayOutputStream();
        if (normalizedFormat.equals("jpg")) {
            float clampedQuality = Math.max(0.1f, Math.min(1.0f, quality));
            Iterator<ImageWriter> writers = ImageIO.getImageWritersByFormatName("jpeg");
            if (!writers.hasNext()) {
                throw new IllegalStateException("JPEG writer not available.");
            }
            ImageWriter writer = writers.next();
            try (ImageOutputStream ios = ImageIO.createImageOutputStream(baos)) {
                writer.setOutput(ios);
                ImageWriteParam param = writer.getDefaultWriteParam();
                if (param.canWriteCompressed()) {
                    param.setCompressionMode(ImageWriteParam.MODE_EXPLICIT);
                    param.setCompressionQuality(clampedQuality);
                }
                writer.write(null, new IIOImage(resizedImage, null, null), param);
            } finally {
                writer.dispose();
            }
        } else {
            ImageIO.write(resizedImage, "png", baos);
        }

        byte[] compressedBytes = baos.toByteArray();
        long originalSize = file.getSize();
        long compressedSize = compressedBytes.length;

        double savedPercentage = originalSize > 0
                ? Math.round(((double) (originalSize - compressedSize) / originalSize) * 1000.0) / 10.0
                : 0.0;

        String originalName = file.getOriginalFilename() != null ? file.getOriginalFilename() : "image";
        String baseName = originalName.contains(".")
                ? originalName.substring(0, originalName.lastIndexOf('.'))
                : originalName;
        String outputFilename = "compressed_" + baseName + "." + normalizedFormat;
        String contentType = normalizedFormat.equals("png") ? "image/png" : "image/jpeg";

        CompressionRecord savedRecord = repository.save(new CompressionRecord(
                originalName,
                originalSize,
                compressedSize,
                savedPercentage,
                newWidth,
                newHeight,
                normalizedFormat.toUpperCase()
        ));

        return new CompressedImageResult(compressedBytes, outputFilename, contentType, savedRecord);
    }

    public BatchCompressedResult compressBatch(
            List<MultipartFile> files,
            Integer targetWidth,
            Integer targetHeight,
            float quality,
            String format
    ) throws IOException {
        if (files == null || files.isEmpty()) {
            throw new IllegalArgumentException("කරුණාකර අවම වශයෙන් image 1ක්වත් තෝරන්න.");
        }
        if (files.size() > 20) {
            throw new IllegalArgumentException("එකවර images 20කට වඩා compress කළ නොහැක.");
        }

        ByteArrayOutputStream zipBaos = new ByteArrayOutputStream();
        Set<String> usedNames = new HashSet<>();
        long totalOriginal = 0;
        long totalCompressed = 0;
        int count = 0;

        try (ZipOutputStream zos = new ZipOutputStream(zipBaos)) {
            for (MultipartFile file : files) {
                if (file.isEmpty()) continue;

                CompressedImageResult result = compressAndResize(file, targetWidth, targetHeight, quality, format);
                String entryName = uniqueEntryName(result.filename(), usedNames);

                zos.putNextEntry(new ZipEntry(entryName));
                zos.write(result.data());
                zos.closeEntry();

                totalOriginal += file.getSize();
                totalCompressed += result.data().length;
                count++;
            }
        }

        if (count == 0) {
            throw new IllegalArgumentException("වලංගු image files කිසිවක් හමු නොවීය.");
        }

        double savedPct = totalOriginal > 0
                ? Math.round(((double) (totalOriginal - totalCompressed) / totalOriginal) * 1000.0) / 10.0
                : 0.0;

        return new BatchCompressedResult(zipBaos.toByteArray(), count, totalOriginal, totalCompressed, savedPct);
    }

    private String uniqueEntryName(String filename, Set<String> usedNames) {
        String candidate = filename;
        int counter = 1;
        while (!usedNames.add(candidate)) {
            int dot = filename.lastIndexOf('.');
            String base = dot > 0 ? filename.substring(0, dot) : filename;
            String ext = dot > 0 ? filename.substring(dot) : "";
            candidate = base + "_" + counter + ext;
            counter++;
        }
        return candidate;
    }

    public List<CompressionRecord> getRecentHistory() {
        return repository.findTop10ByOrderByCreatedAtDesc();
    }

    public void clearHistory() {
        repository.deleteAll();
    }
}