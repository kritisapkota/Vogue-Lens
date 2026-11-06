package com.voguelens.visual;

import jakarta.persistence.criteria.Predicate;
import org.springframework.data.jpa.domain.Specification;

import java.util.ArrayList;
import java.util.List;

public class VisualAssetSpecifications {

    public static Specification<VisualAssetEntity> filter(
            String q,
            String category,
            String subcategory,
            String assetType,
            String representationType
    ) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();

            // Always only active assets
            predicates.add(cb.isTrue(root.get("active")));

            if (category != null && !category.isBlank()) {
                predicates.add(cb.equal(cb.lower(root.get("category")), category.trim().toLowerCase()));
            }

            if (subcategory != null && !subcategory.isBlank()) {
                predicates.add(cb.equal(cb.lower(root.get("subcategory")), subcategory.trim().toLowerCase()));
            }

            if (assetType != null && !assetType.isBlank()) {
                predicates.add(cb.equal(cb.upper(root.get("assetType")), assetType.trim().toUpperCase()));
            }

            if (representationType != null && !representationType.isBlank()) {
                predicates.add(cb.equal(cb.upper(root.get("representationType")), representationType.trim().toUpperCase()));
            }

            if (q != null && !q.isBlank()) {
                String term = "%" + q.trim().toLowerCase() + "%";
                Predicate titleMatch = cb.like(cb.lower(root.get("title")), term);
                Predicate tagsMatch = cb.like(cb.lower(root.get("tags")), term);
                Predicate subcategoryMatch = cb.like(cb.lower(root.get("subcategory")), term);
                predicates.add(cb.or(titleMatch, tagsMatch, subcategoryMatch));
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }
}
