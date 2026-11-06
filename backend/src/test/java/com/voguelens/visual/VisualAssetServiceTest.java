package com.voguelens.visual;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.*;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class VisualAssetServiceTest {

    @Mock
    private VisualAssetRepository repository;

    @Mock
    private OpenverseService openverseService;

    private VisualAssetService service;

    @BeforeEach
    void setUp() {
        service = new VisualAssetService(repository, openverseService);
    }

    @Test
    void getCuratedIllustrations_returnsPagedDtos() {
        VisualAssetEntity entity = new VisualAssetEntity(
                "VOGUE_LENS_CURATED", "curated-top-tshirt", "CURATED_ILLUSTRATION", "GARMENT",
                "Minimalist Crewneck T-Shirt", "Tops", "T-shirts", "t-shirt,basics",
                "/assets/illustrations/top-tshirt.svg", "/assets/illustrations/top-tshirt.svg",
                "https://voguelens.internal", "Vogue Lens Studio", "https://voguelens.internal",
                "CC0", "https://creativecommons.org/publicdomain/zero/1.0/", "Attribution", true
        );

        Page<VisualAssetEntity> page = new PageImpl<>(List.of(entity), PageRequest.of(0, 10), 1);
        when(repository.findAll(any(Specification.class), any(Pageable.class))).thenReturn(page);

        Page<VisualAssetDto> result = service.getCuratedIllustrations("Tops", 0, 10);

        assertNotNull(result);
        assertEquals(1, result.getTotalElements());
        VisualAssetDto dto = result.getContent().get(0);
        assertEquals("Minimalist Crewneck T-Shirt", dto.title());
        assertEquals("CURATED_ILLUSTRATION", dto.assetType());
        assertEquals("GARMENT", dto.representationType());
        assertEquals("Tops", dto.category());
        assertTrue(dto.tags().contains("t-shirt"));
    }

    @Test
    void getAssetById_found_returnsDto() {
        VisualAssetEntity entity = new VisualAssetEntity(
                "VOGUE_LENS_CURATED", "curated-bottom-straight-jeans", "CURATED_ILLUSTRATION", "GARMENT",
                "Straight Denim Jeans", "Bottoms", "Jeans", "denim",
                "/assets/illustrations/bottom-straight-jeans.svg", null,
                "https://voguelens.internal", "Studio", null, "CC0", null, "Attribution", true
        );

        when(repository.findById(1L)).thenReturn(Optional.of(entity));

        VisualAssetDto dto = service.getAssetById(1L);

        assertNotNull(dto);
        assertEquals("Straight Denim Jeans", dto.title());
        assertEquals("/assets/illustrations/bottom-straight-jeans.svg", dto.thumbnailUrl());
    }

    @Test
    void getAssetById_notFound_throws404() {
        when(repository.findById(999L)).thenReturn(Optional.empty());

        ResponseStatusException ex = assertThrows(ResponseStatusException.class, () -> service.getAssetById(999L));
        assertEquals(404, ex.getStatusCode().value());
    }

    @Test
    void getCategoriesTaxonomy_containsSixCoreCategories() {
        List<CategoryTaxonomyDto> taxonomy = service.getCategoriesTaxonomy();

        assertNotNull(taxonomy);
        assertEquals(6, taxonomy.size());

        List<String> categoryNames = taxonomy.stream().map(CategoryTaxonomyDto::category).toList();
        assertTrue(categoryNames.containsAll(List.of("Tops", "Bottoms", "Dresses", "Outerwear", "Footwear", "Accessories")));
    }

    @Test
    void searchOpenverse_delegatesToOpenverseService() {
        when(openverseService.searchAsDtos("summer dress", 1)).thenReturn(List.of(
                new VisualAssetDto(null, "OPENVERSE", "ov-1", "OPENVERSE_REFERENCE", "LOOK",
                        "Summer Dress", "Dresses", null, List.of("fashion"), "https://img.test/dress.jpg",
                        "https://img.test/dress.jpg", "https://openverse.org/1", "Creator", null, "CC-BY", null, "Attr", true, null)
        ));

        List<VisualAssetDto> results = service.searchOpenverse("summer dress", 1);
        assertEquals(1, results.size());
        assertEquals("Summer Dress", results.get(0).title());
        verify(openverseService, times(1)).searchAsDtos("summer dress", 1);
    }
}
