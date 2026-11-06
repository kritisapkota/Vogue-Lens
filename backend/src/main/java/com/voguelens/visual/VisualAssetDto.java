package com.voguelens.visual;

import java.time.Instant;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;

public record VisualAssetDto(
        Long id,
        String sourceName,
        String externalSourceId,
        String assetType,          // CURATED_ILLUSTRATION, OPENVERSE_REFERENCE, USER_UPLOAD
        String representationType,  // GARMENT, LOOK
        String title,
        String category,
        String subcategory,
        List<String> tags,
        String imageUrl,
        String thumbnailUrl,
        String sourceUrl,
        String creatorName,
        String creatorUrl,
        String licenseName,
        String licenseUrl,
        String attribution,
        boolean active,
        Instant createdAt
) {
    public static VisualAssetDto fromEntity(VisualAssetEntity entity) {
        List<String> tagList = entity.getTags() != null && !entity.getTags().isBlank()
                ? Arrays.stream(entity.getTags().split(","))
                        .map(String::trim)
                        .filter(s -> !s.isEmpty())
                        .toList()
                : Collections.emptyList();

        return new VisualAssetDto(
                entity.getId(),
                entity.getSourceName(),
                entity.getExternalSourceId(),
                entity.getAssetType(),
                entity.getRepresentationType(),
                entity.getTitle(),
                entity.getCategory(),
                entity.getSubcategory(),
                tagList,
                entity.getImageUrl(),
                entity.getThumbnailUrl() != null && !entity.getThumbnailUrl().isBlank()
                        ? entity.getThumbnailUrl()
                        : entity.getImageUrl(),
                entity.getSourceUrl(),
                entity.getCreatorName(),
                entity.getCreatorUrl(),
                entity.getLicenseName(),
                entity.getLicenseUrl(),
                entity.getAttribution(),
                entity.isActive(),
                entity.getCreatedAt()
        );
    }
}
