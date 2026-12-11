package com.example.imagecompressor.controller;

import com.example.imagecompressor.entity.CompressionRecord;
import com.example.imagecompressor.service.ImageService;
import com.example.imagecompressor.service.ImageService.BatchCompressedResult;
import com.example.imagecompressor.service.ImageService.CompressedImageResult;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/images")
@CrossOrigin(origins = "*")
public class ImageController {

    private final ImageService imageService;

    public ImageController(ImageService imageService) {
        this.imageService = imageService;
    }

    @PostMapping("/compress")
    public ResponseEntity<byte[]> compressImage(
            @RequestParam("file") MultipartFile file,
            @RequestParam(value = "width", required = false) Integer width,
            @RequestParam(value = "height", required = false) Integer height,
            @RequestParam(value = "quality", defaultValue = "0.75") float quality,
            @RequestParam(value = "format", defaultValue = "jpg") String format
    ) throws IOException {

        CompressedImageResult result = imageService.compressAndResize(file, width, height, quality, format);

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.parseMediaType(result.contentType()));
        headers.setContentDisposition(ContentDisposition.attachment().filename(result.filename()).build());
        headers.add("X-Original-Size", String.valueOf(result.record().getOriginalSizeBytes()));
        headers.add("X-Compressed-Size", String.valueOf(result.record().getCompressedSizeBytes()));
        headers.add("X-Saved-Percentage", String.valueOf(result.record().getSavedPercentage()));
        headers.add("X-Output-Width", String.valueOf(result.record().getWidth()));
        headers.add("X-Output-Height", String.valueOf(result.record().getHeight()));
        headers.add("Access-Control-Expose-Headers",
                "X-Original-Size, X-Compressed-Size, X-Saved-Percentage, X-Output-Width, X-Output-Height, Content-Disposition");

        return new ResponseEntity<>(result.data(), headers, HttpStatus.OK);
    }

    @PostMapping("/compress-batch")
    public ResponseEntity<byte[]> compressBatch(
            @RequestParam("files") List<MultipartFile> files,
            @RequestParam(value = "width", required = false) Integer width,
            @RequestParam(value = "height", required = false) Integer height,
            @RequestParam(value = "quality", defaultValue = "0.75") float quality,
            @RequestParam(value = "format", defaultValue = "jpg") String format
    ) throws IOException {

        BatchCompressedResult result = imageService.compressBatch(files, width, height, quality, format);

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.parseMediaType("application/zip"));
        headers.setContentDisposition(ContentDisposition.attachment().filename("pixelshrink_compressed.zip").build());
        headers.add("X-Batch-Count", String.valueOf(result.count()));
        headers.add("X-Original-Size", String.valueOf(result.totalOriginalBytes()));
        headers.add("X-Compressed-Size", String.valueOf(result.totalCompressedBytes()));
        headers.add("X-Saved-Percentage", String.valueOf(result.savedPercentage()));
        headers.add("Access-Control-Expose-Headers",
                "X-Batch-Count, X-Original-Size, X-Compressed-Size, X-Saved-Percentage, Content-Disposition");

        return new ResponseEntity<>(result.zipData(), headers, HttpStatus.OK);
    }

    @GetMapping("/history")
    public List<CompressionRecord> getHistory() {
        return imageService.getRecentHistory();
    }

    @DeleteMapping("/history")
    public ResponseEntity<Void> clearHistory() {
        imageService.clearHistory();
        return ResponseEntity.noContent().build();
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<Map<String, String>> handleBadRequest(IllegalArgumentException ex) {
        return ResponseEntity.badRequest().body(Map.of("error", ex.getMessage()));
    }
}