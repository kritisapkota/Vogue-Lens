package com.voguelens.visual;

import org.springframework.data.domain.Page;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/visual-assets")
public class VisualAssetController {

    private final VisualAssetService visualAssetService;
    private final OpenverseService openverseService;

    public VisualAssetController(VisualAssetService visualAssetService, OpenverseService openverseService) {
        this.visualAssetService = visualAssetService;
        this.openverseService = openverseService;
    }

    /**
     * List registered visual assets with filters for category, assetType, representationType, and keyword.
     */
    @GetMapping
    public Page<VisualAssetDto> list(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String subcategory,
            @RequestParam(required = false) String assetType,
            @RequestParam(required = false) String representationType,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "24") int size
    ) {
        return visualAssetService.getRegisteredAssets(q, category, subcategory, assetType, representationType, page, size);
    }

    /**
     * Quick retrieval of Curated Clothing Illustrations (Layer 1 generic wardrobe representations).
     */
    @GetMapping("/illustrations")
    public Page<VisualAssetDto> illustrations(
            @RequestParam(required = false) String category,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "30") int size
    ) {
        return visualAssetService.getCuratedIllustrations(category, page, size);
    }

    /**
     * Taxonomy endpoint for categories and subcategories.
     */
    @GetMapping("/categories")
    public List<CategoryTaxonomyDto> categories() {
        return visualAssetService.getCategoriesTaxonomy();
    }

    /**
     * Single asset detail view.
     */
    @GetMapping("/{id}")
    public VisualAssetDto getById(@PathVariable Long id) {
        return visualAssetService.getAssetById(id);
    }

    /**
     * Openverse search proxy (maintains 100% backward compatibility with existing contract).
     */
    @GetMapping("/search")
    public List<VisualAsset> searchOpenverse(
            @RequestParam String q,
            @RequestParam(defaultValue = "1") int page
    ) {
        return openverseService.search(q, page);
    }
}
