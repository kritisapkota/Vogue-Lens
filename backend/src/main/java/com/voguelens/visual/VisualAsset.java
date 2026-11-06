package com.voguelens.visual;

public record VisualAsset(String id, String title, String imageUrl, String thumbnailUrl,
                          String sourceUrl, String creator, String creatorUrl,
                          String license, String licenseUrl, String attribution) {}
