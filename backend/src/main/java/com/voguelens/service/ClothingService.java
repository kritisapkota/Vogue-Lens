package com.voguelens.service;

import com.voguelens.model.Clothing;
import com.voguelens.repository.ClothingRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

@Service
public class ClothingService {

    private static final long MAX_IMAGE_BYTES = 5L * 1024L * 1024L;
    private static final Map<String, Set<String>> ALLOWED_MIME_EXTENSIONS = Map.of(
        "image/jpeg", Set.of(".jpg", ".jpeg"),
        "image/jpg", Set.of(".jpg", ".jpeg"),
        "image/png", Set.of(".png"),
        "image/webp", Set.of(".webp")
    );

    private final ClothingRepository clothingRepository;
    private final String uploadDir;

    public ClothingService(
        ClothingRepository clothingRepository,
        @Value("${app.upload.dir:/app/uploads}") String uploadDir
    ) {
        this.clothingRepository = clothingRepository;
        this.uploadDir = uploadDir;
    }

    @Transactional(readOnly = true)
    public List<Clothing> list(String name, String category, String color, String season) {
        return clothingRepository.findFiltered(
            normalizeFilter(name),
            normalizeFilter(category),
            normalizeFilter(color),
            normalizeFilter(season)
        );
    }

    @Transactional(readOnly = true)
    public Clothing getById(Long id) {
        return clothingRepository.findById(id)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Clothing item not found"));
    }

    @Transactional
    public Clothing create(Clothing request) {
        Clothing item = new Clothing();
        applyFields(item, request, true);
        item.setIsFavorite(Boolean.TRUE.equals(request.getIsFavorite()));
        return clothingRepository.save(item);
    }

    @Transactional
    public Clothing update(Long id, Clothing request) {
        Clothing existing = getById(id);
        applyFields(existing, request, false);
        if (request.getIsFavorite() != null) {
            existing.setIsFavorite(request.getIsFavorite());
        }
        return clothingRepository.save(existing);
    }

    @Transactional
    public void delete(Long id) {
        Clothing existing = getById(id);
        clothingRepository.delete(existing);
    }

    @Transactional
    public Clothing toggleFavorite(Long id) {
        Clothing existing = getById(id);
        existing.setIsFavorite(!Boolean.TRUE.equals(existing.getIsFavorite()));
        return clothingRepository.save(existing);
    }

    @Transactional
    public Clothing uploadImage(Long id, MultipartFile file) {
        Clothing existing = getById(id);

        if (file == null || file.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Image file is required");
        }
        if (file.getSize() > MAX_IMAGE_BYTES) {
            throw new ResponseStatusException(HttpStatus.valueOf(413), "Image must be 5 MB or smaller");
        }

        byte[] bytes;
        try {
            bytes = file.getBytes();
        } catch (IOException ex) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unable to read uploaded image", ex);
        }

        String extension = validateAndResolveExtension(file, bytes);
        String storedUrl = storeLocally(bytes, extension);

        existing.setImageUrl(storedUrl);
        return clothingRepository.save(existing);
    }

    private String storeLocally(byte[] bytes, String extension) {
        String generatedFilename = UUID.randomUUID() + extension;
        try {
            Path dirPath = Paths.get(uploadDir).toAbsolutePath().normalize();
            Files.createDirectories(dirPath);
            Path targetPath = dirPath.resolve(generatedFilename).normalize();
            if (!targetPath.startsWith(dirPath)) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid storage path");
            }
            Files.write(targetPath, bytes);
        } catch (IOException ex) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Failed to store uploaded image", ex);
        }
        return "/uploads/" + generatedFilename;
    }

    private String validateAndResolveExtension(MultipartFile file, byte[] bytes) {
        String contentType = file.getContentType();
        String normalizedMime = contentType == null ? "" : contentType.trim().toLowerCase(Locale.ROOT);
        Set<String> validExtensions = ALLOWED_MIME_EXTENSIONS.get(normalizedMime);
        if (validExtensions == null) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Only JPEG, PNG, and WebP images are supported"
            );
        }

        String originalName = file.getOriginalFilename();
        String extension = "";
        if (originalName != null) {
            int dotIndex = originalName.lastIndexOf('.');
            if (dotIndex >= 0) {
                extension = originalName.substring(dotIndex).trim().toLowerCase(Locale.ROOT);
            }
        }

        if (!validExtensions.contains(extension)) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "File extension must match a valid JPEG, PNG, or WebP image"
            );
        }

        String resolvedExt = ".jpeg".equals(extension) ? ".jpg" : extension;
        if (!hasValidImageSignature(bytes, resolvedExt)) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "File contents do not match a valid JPEG, PNG, or WebP image"
            );
        }
        return resolvedExt;
    }

    private boolean hasValidImageSignature(byte[] bytes, String ext) {
        if (".jpg".equals(ext)) {
            return bytes.length >= 3
                && (bytes[0] & 0xFF) == 0xFF
                && (bytes[1] & 0xFF) == 0xD8
                && (bytes[2] & 0xFF) == 0xFF;
        }
        if (".png".equals(ext)) {
            return bytes.length >= 8
                && (bytes[0] & 0xFF) == 0x89
                && bytes[1] == 0x50
                && bytes[2] == 0x4E
                && bytes[3] == 0x47;
        }
        if (".webp".equals(ext)) {
            return bytes.length >= 12
                && bytes[0] == 'R' && bytes[1] == 'I' && bytes[2] == 'F' && bytes[3] == 'F'
                && bytes[8] == 'W' && bytes[9] == 'E' && bytes[10] == 'B' && bytes[11] == 'P';
        }
        return false;
    }

    private void applyFields(Clothing target, Clothing source, boolean isCreate) {
        target.setName(trimToNull(source.getName()));
        target.setCategory(trimToNull(source.getCategory()));
        target.setColor(trimToNull(source.getColor()));
        target.setSeason(trimToNull(source.getSeason()));
        if (isCreate) {
            target.setImageUrl(trimToNull(source.getImageUrl()));
        } else if (source.getImageUrl() != null) {
            target.setImageUrl(trimToNull(source.getImageUrl()));
        }
    }

    private String normalizeFilter(String value) {
        String trimmed = trimToNull(value);
        if (trimmed == null || "all".equalsIgnoreCase(trimmed)) {
            return null;
        }
        return trimmed;
    }

    private String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
