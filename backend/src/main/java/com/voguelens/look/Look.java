package com.voguelens.look;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.LinkedHashSet;
import java.util.Set;

@Entity
@Table(name = "looks")
public class Look {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 160)
    private String title;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(name = "image_url", nullable = false, length = 2048)
    private String imageUrl;

    @Column(name = "thumbnail_url", length = 2048)
    private String thumbnailUrl;

    @Column(name = "source_name", length = 100)
    private String sourceName;

    @Column(name = "source_url", length = 2048)
    private String sourceUrl;

    @Column(name = "creator_name", length = 255)
    private String creatorName;

    @Column(name = "creator_url", length = 2048)
    private String creatorUrl;

    @Column(name = "license_name", length = 255)
    private String licenseName;

    @Column(name = "license_url", length = 2048)
    private String licenseUrl;

    @Column(name = "external_source_id", length = 255)
    private String externalSourceId;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "category_id")
    private Category category;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "style_id")
    private Style style;

    @Column(nullable = false, length = 80)
    private String occasion;

    @Column(nullable = false, length = 40)
    private String season;

    @Column(length = 255)
    private String tags;

    @Column(nullable = false)
    private boolean featured;

    @Column(nullable = false)
    private boolean trending;

    @Column(name = "editors_pick", nullable = false)
    private boolean editorsPick;

    @Column(name = "trend_score", nullable = false)
    private double trendScore;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @ManyToMany(fetch = FetchType.LAZY)
    @JoinTable(name = "look_colors",
            joinColumns = @JoinColumn(name = "look_id"),
            inverseJoinColumns = @JoinColumn(name = "color_id"))
    private Set<FashionColor> colors = new LinkedHashSet<>();

    protected Look() {}

    public Long getId() { return id; }
    public String getTitle() { return title; }
    public String getDescription() { return description; }
    public String getImageUrl() { return imageUrl; }
    public String getThumbnailUrl() { return thumbnailUrl; }
    public String getSourceName() { return sourceName; }
    public String getSourceUrl() { return sourceUrl; }
    public String getCreatorName() { return creatorName; }
    public String getCreatorUrl() { return creatorUrl; }
    public String getLicenseName() { return licenseName; }
    public String getLicenseUrl() { return licenseUrl; }
    public String getExternalSourceId() { return externalSourceId; }
    public Category getCategory() { return category; }
    public Style getStyle() { return style; }
    public String getOccasion() { return occasion; }
    public String getSeason() { return season; }
    public String getTags() { return tags; }
    public boolean isFeatured() { return featured; }
    public boolean isTrending() { return trending; }
    public boolean isEditorsPick() { return editorsPick; }
    public double getTrendScore() { return trendScore; }
    public Instant getCreatedAt() { return createdAt; }
    public Set<FashionColor> getColors() { return colors; }
}
