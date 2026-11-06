package com.voguelens.visual;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "visual_assets", uniqueConstraints = {
        @UniqueConstraint(name = "uk_visual_asset_source", columnNames = {"source_name", "external_source_id"})
})
public class VisualAssetEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "source_name", nullable = false, length = 80)
    private String sourceName;

    @Column(name = "external_source_id", nullable = false, length = 255)
    private String externalSourceId;

    @Column(name = "asset_type", nullable = false, length = 40)
    private String assetType = "OPENVERSE_REFERENCE"; // CURATED_ILLUSTRATION, OPENVERSE_REFERENCE, USER_UPLOAD

    @Column(name = "representation_type", nullable = false, length = 40)
    private String representationType = "LOOK"; // GARMENT, LOOK

    @Column(nullable = false, length = 500)
    private String title;

    @Column(length = 80)
    private String category;

    @Column(length = 80)
    private String subcategory;

    @Column(length = 500)
    private String tags;

    @Column(name = "image_url", nullable = false, length = 2048)
    private String imageUrl;

    @Column(name = "thumbnail_url", length = 2048)
    private String thumbnailUrl;

    @Column(name = "source_url", nullable = false, length = 2048)
    private String sourceUrl;

    @Column(name = "creator_name", length = 255)
    private String creatorName;

    @Column(name = "creator_url", length = 2048)
    private String creatorUrl;

    @Column(name = "license_name", length = 255)
    private String licenseName;

    @Column(name = "license_url", length = 2048)
    private String licenseUrl;

    @Column(columnDefinition = "TEXT")
    private String attribution;

    @Column(nullable = false)
    private boolean active = true;

    @Column(name = "last_verified_at")
    private Instant lastVerifiedAt;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    @Column(name = "updated_at")
    private Instant updatedAt = Instant.now();

    public VisualAssetEntity() {}

    public VisualAssetEntity(String sourceName, String externalSourceId, String assetType,
                             String representationType, String title, String category,
                             String subcategory, String tags, String imageUrl,
                             String thumbnailUrl, String sourceUrl, String creatorName,
                             String creatorUrl, String licenseName, String licenseUrl,
                             String attribution, boolean active) {
        this.sourceName = sourceName;
        this.externalSourceId = externalSourceId;
        this.assetType = assetType;
        this.representationType = representationType;
        this.title = title;
        this.category = category;
        this.subcategory = subcategory;
        this.tags = tags;
        this.imageUrl = imageUrl;
        this.thumbnailUrl = thumbnailUrl;
        this.sourceUrl = sourceUrl;
        this.creatorName = creatorName;
        this.creatorUrl = creatorUrl;
        this.licenseName = licenseName;
        this.licenseUrl = licenseUrl;
        this.attribution = attribution;
        this.active = active;
        this.createdAt = Instant.now();
        this.updatedAt = Instant.now();
    }

    @PreUpdate
    public void onUpdate() {
        this.updatedAt = Instant.now();
    }

    public Long getId() { return id; }
    public String getSourceName() { return sourceName; }
    public void setSourceName(String sourceName) { this.sourceName = sourceName; }

    public String getExternalSourceId() { return externalSourceId; }
    public void setExternalSourceId(String externalSourceId) { this.externalSourceId = externalSourceId; }

    public String getAssetType() { return assetType; }
    public void setAssetType(String assetType) { this.assetType = assetType; }

    public String getRepresentationType() { return representationType; }
    public void setRepresentationType(String representationType) { this.representationType = representationType; }

    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }

    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }

    public String getSubcategory() { return subcategory; }
    public void setSubcategory(String subcategory) { this.subcategory = subcategory; }

    public String getTags() { return tags; }
    public void setTags(String tags) { this.tags = tags; }

    public String getImageUrl() { return imageUrl; }
    public void setImageUrl(String imageUrl) { this.imageUrl = imageUrl; }

    public String getThumbnailUrl() { return thumbnailUrl; }
    public void setThumbnailUrl(String thumbnailUrl) { this.thumbnailUrl = thumbnailUrl; }

    public String getSourceUrl() { return sourceUrl; }
    public void setSourceUrl(String sourceUrl) { this.sourceUrl = sourceUrl; }

    public String getCreatorName() { return creatorName; }
    public void setCreatorName(String creatorName) { this.creatorName = creatorName; }

    public String getCreatorUrl() { return creatorUrl; }
    public void setCreatorUrl(String creatorUrl) { this.creatorUrl = creatorUrl; }

    public String getLicenseName() { return licenseName; }
    public void setLicenseName(String licenseName) { this.licenseName = licenseName; }

    public String getLicenseUrl() { return licenseUrl; }
    public void setLicenseUrl(String licenseUrl) { this.licenseUrl = licenseUrl; }

    public String getAttribution() { return attribution; }
    public void setAttribution(String attribution) { this.attribution = attribution; }

    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }

    public Instant getLastVerifiedAt() { return lastVerifiedAt; }
    public void setLastVerifiedAt(Instant lastVerifiedAt) { this.lastVerifiedAt = lastVerifiedAt; }

    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
