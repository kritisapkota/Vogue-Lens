package com.voguelens.visual;

import java.util.List;

public record CategoryTaxonomyDto(
        String category,
        List<String> subcategories
) {
    public static List<CategoryTaxonomyDto> defaultTaxonomy() {
        return List.of(
                new CategoryTaxonomyDto("Tops", List.of(
                        "T-shirts", "Shirts", "Blouses", "Crop tops", "Tank tops",
                        "Sweaters", "Sweatshirts", "Hoodies", "Tops"
                )),
                new CategoryTaxonomyDto("Bottoms", List.of(
                        "Jeans", "Trousers", "Formal pants", "Shorts", "Skirts",
                        "Leggings", "Cargo pants"
                )),
                new CategoryTaxonomyDto("Dresses", List.of(
                        "Casual dresses", "Formal dresses", "Maxi dresses", "Mini dresses",
                        "Midi dresses", "Jumpsuits", "Co-ord sets"
                )),
                new CategoryTaxonomyDto("Outerwear", List.of(
                        "Jackets", "Blazers", "Coats", "Cardigans", "Shrugs", "Denim jackets"
                )),
                new CategoryTaxonomyDto("Footwear", List.of(
                        "Sneakers", "Heels", "Boots", "Flats", "Sandals", "Loafers"
                )),
                new CategoryTaxonomyDto("Accessories", List.of(
                        "Bags", "Belts", "Watches", "Jewellery", "Scarves", "Hats", "Sunglasses"
                ))
        );
    }
}
