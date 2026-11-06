package com.voguelens.look;

import jakarta.persistence.criteria.JoinType;
import org.springframework.data.jpa.domain.Specification;

public final class LookSpecifications {
    private LookSpecifications() {}

    public static Specification<Look> matches(String query, String category, String style, String color, String occasion, String season) {
        return (root, cq, cb) -> {
            cq.distinct(true);
            var p = cb.conjunction();
            if (query != null && !query.isBlank()) {
                String normalized = query.trim().toLowerCase();
                String q = "%" + escapeLike(normalized.substring(0, Math.min(normalized.length(), 120))) + "%";
                p = cb.and(p, cb.or(
                        cb.like(cb.lower(root.get("title")), q, '\\'),
                        cb.like(cb.lower(root.get("description")), q, '\\'),
                        cb.like(cb.lower(root.get("tags")), q, '\\')
                ));
            }
            if (category != null && !category.isBlank())
                p = cb.and(p, cb.equal(cb.lower(root.get("category").get("name")), category.toLowerCase()));
            if (style != null && !style.isBlank())
                p = cb.and(p, cb.equal(cb.lower(root.get("style").get("name")), style.toLowerCase()));
            if (occasion != null && !occasion.isBlank())
                p = cb.and(p, cb.equal(cb.lower(root.get("occasion")), occasion.toLowerCase()));
            if (season != null && !season.isBlank())
                p = cb.and(p, cb.equal(cb.lower(root.get("season")), season.toLowerCase()));
            if (color != null && !color.isBlank()) {
                var colors = root.join("colors", JoinType.LEFT);
                p = cb.and(p, cb.equal(cb.lower(colors.get("name")), color.toLowerCase()));
            }
            return p;
        };
    }

    private static String escapeLike(String value) {
        return value.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_");
    }
}
