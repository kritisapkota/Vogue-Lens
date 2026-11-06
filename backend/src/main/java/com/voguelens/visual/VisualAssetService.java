package com.voguelens.visual;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
@Transactional(readOnly = true)
public class VisualAssetService {

    private final VisualAssetRepository repository;
    private final OpenverseService openverseService;

    public VisualAssetService(VisualAssetRepository repository, OpenverseService openverseService) {
        this.repository = repository;
        this.openverseService = openverseService;
    }

    public Page<VisualAssetDto> getRegisteredAssets(
            String q,
            String category,
            String subcategory,
            String assetType,
            String representationType,
            int page,
            int size
    ) {
        int boundedPage = Math.max(0, page);
        int boundedSize = Math.min(Math.max(1, size), 60);
        Pageable pageable = PageRequest.of(boundedPage, boundedSize, Sort.by("id").ascending());

        return repository.findAll(
                VisualAssetSpecifications.filter(q, category, subcategory, assetType, representationType),
                pageable
        ).map(VisualAssetDto::fromEntity);
    }

    public Page<VisualAssetDto> getCuratedIllustrations(String category, int page, int size) {
        return getRegisteredAssets(null, category, null, "CURATED_ILLUSTRATION", "GARMENT", page, size);
    }

    public VisualAssetDto getAssetById(Long id) {
        return repository.findById(id)
                .filter(VisualAssetEntity::isActive)
                .map(VisualAssetDto::fromEntity)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Visual asset not found: " + id));
    }

    public List<CategoryTaxonomyDto> getCategoriesTaxonomy() {
        return CategoryTaxonomyDto.defaultTaxonomy();
    }

    public List<VisualAssetDto> searchOpenverse(String query, int page) {
        return openverseService.searchAsDtos(query, page);
    }
}
