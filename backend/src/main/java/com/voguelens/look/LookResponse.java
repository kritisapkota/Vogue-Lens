package com.voguelens.look;

import java.util.List;

public record LookResponse(
        Long id,
        String title,
        String description,
        String imageUrl,
        String thumbnailUrl,
        String sourceName,
        String sourceUrl,
        String creatorName,
        String creatorUrl,
        String licenseName,
        String licenseUrl,
        String category,
        String style,
        List<String> colors,
        String occasion,
        String season,
        List<String> tags,
        boolean featured,
        boolean trending,
        boolean editorsPick,
        double trendScore
) {
    public static LookResponse from(Look look) {
        List<String> colorNames = look.getColors().stream().map(FashionColor::getName).sorted().toList();
        List<String> tagList = look.getTags() == null || look.getTags().isBlank()
                ? List.of()
                : List.of(look.getTags().split(",")).stream().map(String::trim).filter(s -> !s.isBlank()).toList();
        return new LookResponse(
                look.getId(), look.getTitle(), look.getDescription(), look.getImageUrl(), look.getThumbnailUrl(),
                look.getSourceName(), look.getSourceUrl(), look.getCreatorName(), look.getCreatorUrl(),
                look.getLicenseName(), look.getLicenseUrl(),
                look.getCategory().getName(), look.getStyle().getName(), colorNames,
                look.getOccasion(), look.getSeason(), tagList,
                look.isFeatured(), look.isTrending(), look.isEditorsPick(), look.getTrendScore()
        );
    }
}
