package com.voguelens.visual;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class VisualAssetControllerTest {

    @Mock
    private VisualAssetService visualAssetService;

    @Mock
    private OpenverseService openverseService;

    private VisualAssetController controller;

    @BeforeEach
    void setUp() {
        controller = new VisualAssetController(visualAssetService, openverseService);
    }

    @Test
    void list_returnsPagedAssets() {
        VisualAssetDto dto = new VisualAssetDto(
                1L, "VOGUE_LENS_CURATED", "curated-1", "CURATED_ILLUSTRATION", "GARMENT",
                "T-Shirt", "Tops", "T-shirts", List.of("tshirt"), "/img.svg", "/img.svg",
                "https://src", "Studio", null, "CC0", null, "Attribution", true, null
        );

        when(visualAssetService.getRegisteredAssets(null, "Tops", null, null, null, 0, 24))
                .thenReturn(new PageImpl<>(List.of(dto), PageRequest.of(0, 24), 1));

        Page<VisualAssetDto> result = controller.list(null, "Tops", null, null, null, 0, 24);

        assertNotNull(result);
        assertEquals(1, result.getTotalElements());
        assertEquals("T-Shirt", result.getContent().get(0).title());
    }

    @Test
    void illustrations_delegatesToService() {
        when(visualAssetService.getCuratedIllustrations("Bottoms", 0, 30))
                .thenReturn(Page.empty());

        Page<VisualAssetDto> result = controller.illustrations("Bottoms", 0, 30);

        assertNotNull(result);
        verify(visualAssetService).getCuratedIllustrations("Bottoms", 0, 30);
    }

    @Test
    void categories_returnsTaxonomy() {
        when(visualAssetService.getCategoriesTaxonomy()).thenReturn(List.of(
                new CategoryTaxonomyDto("Tops", List.of("T-shirts", "Shirts"))
        ));

        List<CategoryTaxonomyDto> result = controller.categories();

        assertNotNull(result);
        assertEquals(1, result.size());
        assertEquals("Tops", result.get(0).category());
    }

    @Test
    void getById_returnsAsset() {
        VisualAssetDto dto = new VisualAssetDto(
                5L, "VOGUE_LENS_CURATED", "curated-5", "CURATED_ILLUSTRATION", "GARMENT",
                "Blazer", "Outerwear", "Blazers", List.of("blazer"), "/blazer.svg", "/blazer.svg",
                "https://src", "Studio", null, "CC0", null, "Attribution", true, null
        );
        when(visualAssetService.getAssetById(5L)).thenReturn(dto);

        VisualAssetDto result = controller.getById(5L);

        assertNotNull(result);
        assertEquals(5L, result.id());
        assertEquals("Blazer", result.title());
    }

    @Test
    void searchOpenverse_delegatesToOpenverseService() {
        when(openverseService.search("denim", 1)).thenReturn(List.of(
                new VisualAsset("id-1", "Denim Jacket", "https://img", "https://thumb",
                        "https://source", "Creator", null, "CC", null, "Attribution")
        ));

        List<VisualAsset> result = controller.searchOpenverse("denim", 1);

        assertNotNull(result);
        assertEquals(1, result.size());
        assertEquals("Denim Jacket", result.get(0).title());
    }
}
