USE vogue_lens;

-- ==============================================================================
-- 006_visual_catalogue_enhancements.sql
-- Additive Migration for Visual Asset Registry (Phase 1)
-- Preserves existing visual_assets and seed records without data loss.
-- ==============================================================================

-- 1. Ensure visual_assets table exists
CREATE TABLE IF NOT EXISTS visual_assets (
    id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    source_name VARCHAR(80) NOT NULL,
    external_source_id VARCHAR(255) NOT NULL,
    title VARCHAR(500) NOT NULL,
    image_url VARCHAR(2048) NOT NULL,
    thumbnail_url VARCHAR(2048) NULL,
    source_url VARCHAR(2048) NOT NULL,
    creator_name VARCHAR(255) NULL,
    creator_url VARCHAR(2048) NULL,
    license_name VARCHAR(255) NULL,
    license_url VARCHAR(2048) NULL,
    attribution TEXT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uk_visual_asset_source (source_name, external_source_id),
    INDEX idx_visual_asset_created (created_at)
) ENGINE=InnoDB;

-- 2. Safely add asset_type column
SET @ddl = IF(
    (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = 'visual_assets'
       AND COLUMN_NAME = 'asset_type') = 0,
    'ALTER TABLE visual_assets ADD COLUMN asset_type VARCHAR(40) NOT NULL DEFAULT ''OPENVERSE_REFERENCE'' AFTER external_source_id',
    'SELECT 1'
);
PREPARE stmt FROM @ddl;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- 3. Safely add representation_type column
SET @ddl = IF(
    (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = 'visual_assets'
       AND COLUMN_NAME = 'representation_type') = 0,
    'ALTER TABLE visual_assets ADD COLUMN representation_type VARCHAR(40) NOT NULL DEFAULT ''LOOK'' AFTER asset_type',
    'SELECT 1'
);
PREPARE stmt FROM @ddl;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- 4. Safely add category column
SET @ddl = IF(
    (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = 'visual_assets'
       AND COLUMN_NAME = 'category') = 0,
    'ALTER TABLE visual_assets ADD COLUMN category VARCHAR(80) NULL AFTER representation_type',
    'SELECT 1'
);
PREPARE stmt FROM @ddl;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- 5. Safely add subcategory column
SET @ddl = IF(
    (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = 'visual_assets'
       AND COLUMN_NAME = 'subcategory') = 0,
    'ALTER TABLE visual_assets ADD COLUMN subcategory VARCHAR(80) NULL AFTER category',
    'SELECT 1'
);
PREPARE stmt FROM @ddl;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- 6. Safely add tags column
SET @ddl = IF(
    (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = 'visual_assets'
       AND COLUMN_NAME = 'tags') = 0,
    'ALTER TABLE visual_assets ADD COLUMN tags VARCHAR(500) NULL AFTER subcategory',
    'SELECT 1'
);
PREPARE stmt FROM @ddl;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- 7. Safely add active column
SET @ddl = IF(
    (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = 'visual_assets'
       AND COLUMN_NAME = 'active') = 0,
    'ALTER TABLE visual_assets ADD COLUMN active BOOLEAN NOT NULL DEFAULT TRUE AFTER tags',
    'SELECT 1'
);
PREPARE stmt FROM @ddl;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- 8. Safely add last_verified_at column
SET @ddl = IF(
    (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = 'visual_assets'
       AND COLUMN_NAME = 'last_verified_at') = 0,
    'ALTER TABLE visual_assets ADD COLUMN last_verified_at TIMESTAMP NULL AFTER active',
    'SELECT 1'
);
PREPARE stmt FROM @ddl;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- 9. Safely add updated_at column
SET @ddl = IF(
    (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = 'visual_assets'
       AND COLUMN_NAME = 'updated_at') = 0,
    'ALTER TABLE visual_assets ADD COLUMN updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP AFTER created_at',
    'SELECT 1'
);
PREPARE stmt FROM @ddl;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- 10. Safely add indexes
SET @ddl = IF(
    (SELECT COUNT(*) FROM INFORMATION_SCHEMA.STATISTICS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = 'visual_assets'
       AND INDEX_NAME = 'idx_visual_asset_type_cat') = 0,
    'CREATE INDEX idx_visual_asset_type_cat ON visual_assets (asset_type, category)',
    'SELECT 1'
);
PREPARE stmt FROM @ddl;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @ddl = IF(
    (SELECT COUNT(*) FROM INFORMATION_SCHEMA.STATISTICS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = 'visual_assets'
       AND INDEX_NAME = 'idx_visual_asset_rep_active') = 0,
    'CREATE INDEX idx_visual_asset_rep_active ON visual_assets (representation_type, active)',
    'SELECT 1'
);
PREPARE stmt FROM @ddl;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @ddl = IF(
    (SELECT COUNT(*) FROM INFORMATION_SCHEMA.STATISTICS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = 'visual_assets'
       AND INDEX_NAME = 'idx_visual_asset_cat') = 0,
    'CREATE INDEX idx_visual_asset_cat ON visual_assets (category)',
    'SELECT 1'
);
PREPARE stmt FROM @ddl;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- 11. Seed Curated Clothing Illustrations (Layer 1)
INSERT INTO visual_assets (
    source_name, external_source_id, asset_type, representation_type,
    title, category, subcategory, tags,
    image_url, thumbnail_url, source_url,
    creator_name, creator_url, license_name, license_url, attribution, active
) VALUES
-- TOPS
('VOGUE_LENS_CURATED', 'curated-top-tshirt', 'CURATED_ILLUSTRATION', 'GARMENT',
 'Minimalist Crewneck T-Shirt', 'Tops', 'T-shirts', 't-shirt,crewneck,cotton,basics,minimalist',
 '/assets/illustrations/top-tshirt.svg', '/assets/illustrations/top-tshirt.svg', 'https://voguelens.internal/curated',
 'Vogue Lens Studio', 'https://voguelens.internal', 'Creative Commons CC0', 'https://creativecommons.org/publicdomain/zero/1.0/',
 'Vogue Lens Curated Vector Assets (CC0)', TRUE),

('VOGUE_LENS_CURATED', 'curated-top-button-shirt', 'CURATED_ILLUSTRATION', 'GARMENT',
 'Tailored Button-Down Shirt', 'Tops', 'Shirts', 'shirt,button-down,oxford,tailored,smart-casual,office',
 '/assets/illustrations/top-button-shirt.svg', '/assets/illustrations/top-button-shirt.svg', 'https://voguelens.internal/curated',
 'Vogue Lens Studio', 'https://voguelens.internal', 'Creative Commons CC0', 'https://creativecommons.org/publicdomain/zero/1.0/',
 'Vogue Lens Curated Vector Assets (CC0)', TRUE),

('VOGUE_LENS_CURATED', 'curated-top-knit-sweater', 'CURATED_ILLUSTRATION', 'GARMENT',
 'Cable Knit Ribbed Sweater', 'Tops', 'Sweaters', 'sweater,knit,ribbed,winter,autumn,cozy,wool',
 '/assets/illustrations/top-knit-sweater.svg', '/assets/illustrations/top-knit-sweater.svg', 'https://voguelens.internal/curated',
 'Vogue Lens Studio', 'https://voguelens.internal', 'Creative Commons CC0', 'https://creativecommons.org/publicdomain/zero/1.0/',
 'Vogue Lens Curated Vector Assets (CC0)', TRUE),

('VOGUE_LENS_CURATED', 'curated-top-crop-top', 'CURATED_ILLUSTRATION', 'GARMENT',
 'Sleeveless Minimal Crop Top', 'Tops', 'Crop tops', 'crop-top,tank,sleeveless,summer,casual',
 '/assets/illustrations/top-crop-top.svg', '/assets/illustrations/top-crop-top.svg', 'https://voguelens.internal/curated',
 'Vogue Lens Studio', 'https://voguelens.internal', 'Creative Commons CC0', 'https://creativecommons.org/publicdomain/zero/1.0/',
 'Vogue Lens Curated Vector Assets (CC0)', TRUE),

('VOGUE_LENS_CURATED', 'curated-top-hoodie', 'CURATED_ILLUSTRATION', 'GARMENT',
 'Relaxed Pullover Hoodie', 'Tops', 'Hoodies', 'hoodie,sweatshirt,streetwear,relaxed,casual',
 '/assets/illustrations/top-hoodie.svg', '/assets/illustrations/top-hoodie.svg', 'https://voguelens.internal/curated',
 'Vogue Lens Studio', 'https://voguelens.internal', 'Creative Commons CC0', 'https://creativecommons.org/publicdomain/zero/1.0/',
 'Vogue Lens Curated Vector Assets (CC0)', TRUE),

-- BOTTOMS
('VOGUE_LENS_CURATED', 'curated-bottom-straight-jeans', 'CURATED_ILLUSTRATION', 'GARMENT',
 'Straight-Leg Classic Denim Jeans', 'Bottoms', 'Jeans', 'jeans,denim,straight-fit,casual,everyday',
 '/assets/illustrations/bottom-straight-jeans.svg', '/assets/illustrations/bottom-straight-jeans.svg', 'https://voguelens.internal/curated',
 'Vogue Lens Studio', 'https://voguelens.internal', 'Creative Commons CC0', 'https://creativecommons.org/publicdomain/zero/1.0/',
 'Vogue Lens Curated Vector Assets (CC0)', TRUE),

('VOGUE_LENS_CURATED', 'curated-bottom-tailored-trousers', 'CURATED_ILLUSTRATION', 'GARMENT',
 'High-Waist Tailored Trousers', 'Bottoms', 'Trousers', 'trousers,pants,tailored,formal,office,pleated',
 '/assets/illustrations/bottom-tailored-trousers.svg', '/assets/illustrations/bottom-tailored-trousers.svg', 'https://voguelens.internal/curated',
 'Vogue Lens Studio', 'https://voguelens.internal', 'Creative Commons CC0', 'https://creativecommons.org/publicdomain/zero/1.0/',
 'Vogue Lens Curated Vector Assets (CC0)', TRUE),

('VOGUE_LENS_CURATED', 'curated-bottom-casual-shorts', 'CURATED_ILLUSTRATION', 'GARMENT',
 'Tailored Linen Chino Shorts', 'Bottoms', 'Shorts', 'shorts,linen,summer,casual,resort',
 '/assets/illustrations/bottom-casual-shorts.svg', '/assets/illustrations/bottom-casual-shorts.svg', 'https://voguelens.internal/curated',
 'Vogue Lens Studio', 'https://voguelens.internal', 'Creative Commons CC0', 'https://creativecommons.org/publicdomain/zero/1.0/',
 'Vogue Lens Curated Vector Assets (CC0)', TRUE),

('VOGUE_LENS_CURATED', 'curated-bottom-pleated-skirt', 'CURATED_ILLUSTRATION', 'GARMENT',
 'Midi Pleated A-Line Skirt', 'Bottoms', 'Skirts', 'skirt,midi,pleated,elegant,feminine',
 '/assets/illustrations/bottom-pleated-skirt.svg', '/assets/illustrations/bottom-pleated-skirt.svg', 'https://voguelens.internal/curated',
 'Vogue Lens Studio', 'https://voguelens.internal', 'Creative Commons CC0', 'https://creativecommons.org/publicdomain/zero/1.0/',
 'Vogue Lens Curated Vector Assets (CC0)', TRUE),

('VOGUE_LENS_CURATED', 'curated-bottom-cargo-pants', 'CURATED_ILLUSTRATION', 'GARMENT',
 'Relaxed Utilitarian Cargo Pants', 'Bottoms', 'Cargo pants', 'cargo,pants,streetwear,utility,relaxed',
 '/assets/illustrations/bottom-cargo-pants.svg', '/assets/illustrations/bottom-cargo-pants.svg', 'https://voguelens.internal/curated',
 'Vogue Lens Studio', 'https://voguelens.internal', 'Creative Commons CC0', 'https://creativecommons.org/publicdomain/zero/1.0/',
 'Vogue Lens Curated Vector Assets (CC0)', TRUE),

-- DRESSES & JUMPSUITS
('VOGUE_LENS_CURATED', 'curated-dress-casual-dress', 'CURATED_ILLUSTRATION', 'GARMENT',
 'Everyday Linen Wrap Dress', 'Dresses', 'Casual dresses', 'dress,wrap-dress,linen,casual,summer',
 '/assets/illustrations/dress-casual-dress.svg', '/assets/illustrations/dress-casual-dress.svg', 'https://voguelens.internal/curated',
 'Vogue Lens Studio', 'https://voguelens.internal', 'Creative Commons CC0', 'https://creativecommons.org/publicdomain/zero/1.0/',
 'Vogue Lens Curated Vector Assets (CC0)', TRUE),

('VOGUE_LENS_CURATED', 'curated-dress-midi-formal', 'CURATED_ILLUSTRATION', 'GARMENT',
 'Structured Midi Formal Dress', 'Dresses', 'Formal dresses', 'dress,midi,formal,cocktail,dinner,evening',
 '/assets/illustrations/dress-midi-formal.svg', '/assets/illustrations/dress-midi-formal.svg', 'https://voguelens.internal/curated',
 'Vogue Lens Studio', 'https://voguelens.internal', 'Creative Commons CC0', 'https://creativecommons.org/publicdomain/zero/1.0/',
 'Vogue Lens Curated Vector Assets (CC0)', TRUE),

('VOGUE_LENS_CURATED', 'curated-dress-summer-maxi', 'CURATED_ILLUSTRATION', 'GARMENT',
 'Flowing Tiered Summer Maxi Dress', 'Dresses', 'Maxi dresses', 'dress,maxi,tiered,summer,vacation,boho',
 '/assets/illustrations/dress-summer-maxi.svg', '/assets/illustrations/dress-summer-maxi.svg', 'https://voguelens.internal/curated',
 'Vogue Lens Studio', 'https://voguelens.internal', 'Creative Commons CC0', 'https://creativecommons.org/publicdomain/zero/1.0/',
 'Vogue Lens Curated Vector Assets (CC0)', TRUE),

('VOGUE_LENS_CURATED', 'curated-dress-coord-set', 'CURATED_ILLUSTRATION', 'GARMENT',
 'Two-Piece Linen Co-ord Set', 'Dresses', 'Co-ord sets', 'co-ord,set,two-piece,linen,matching,relaxed',
 '/assets/illustrations/dress-coord-set.svg', '/assets/illustrations/dress-coord-set.svg', 'https://voguelens.internal/curated',
 'Vogue Lens Studio', 'https://voguelens.internal', 'Creative Commons CC0', 'https://creativecommons.org/publicdomain/zero/1.0/',
 'Vogue Lens Curated Vector Assets (CC0)', TRUE),

-- OUTERWEAR
('VOGUE_LENS_CURATED', 'curated-outerwear-tailored-blazer', 'CURATED_ILLUSTRATION', 'GARMENT',
 'Oversized Tailored Blazer', 'Outerwear', 'Blazers', 'blazer,tailoring,oversized,outerwear,smart-casual,office',
 '/assets/illustrations/outerwear-tailored-blazer.svg', '/assets/illustrations/outerwear-tailored-blazer.svg', 'https://voguelens.internal/curated',
 'Vogue Lens Studio', 'https://voguelens.internal', 'Creative Commons CC0', 'https://creativecommons.org/publicdomain/zero/1.0/',
 'Vogue Lens Curated Vector Assets (CC0)', TRUE),

('VOGUE_LENS_CURATED', 'curated-outerwear-denim-jacket', 'CURATED_ILLUSTRATION', 'GARMENT',
 'Classic Trucker Denim Jacket', 'Outerwear', 'Denim jackets', 'denim,jacket,outerwear,trucker,casual,vintage',
 '/assets/illustrations/outerwear-denim-jacket.svg', '/assets/illustrations/outerwear-denim-jacket.svg', 'https://voguelens.internal/curated',
 'Vogue Lens Studio', 'https://voguelens.internal', 'Creative Commons CC0', 'https://creativecommons.org/publicdomain/zero/1.0/',
 'Vogue Lens Curated Vector Assets (CC0)', TRUE),

('VOGUE_LENS_CURATED', 'curated-outerwear-trench-coat', 'CURATED_ILLUSTRATION', 'GARMENT',
 'Double-Breasted Trench Coat', 'Outerwear', 'Coats', 'trench-coat,coat,outerwear,double-breasted,classic,autumn',
 '/assets/illustrations/outerwear-trench-coat.svg', '/assets/illustrations/outerwear-trench-coat.svg', 'https://voguelens.internal/curated',
 'Vogue Lens Studio', 'https://voguelens.internal', 'Creative Commons CC0', 'https://creativecommons.org/publicdomain/zero/1.0/',
 'Vogue Lens Curated Vector Assets (CC0)', TRUE),

('VOGUE_LENS_CURATED', 'curated-outerwear-cardigan', 'CURATED_ILLUSTRATION', 'GARMENT',
 'Relaxed Knit Cardigan', 'Outerwear', 'Cardigans', 'cardigan,knitwear,outerwear,button-up,cozy',
 '/assets/illustrations/outerwear-cardigan.svg', '/assets/illustrations/outerwear-cardigan.svg', 'https://voguelens.internal/curated',
 'Vogue Lens Studio', 'https://voguelens.internal', 'Creative Commons CC0', 'https://creativecommons.org/publicdomain/zero/1.0/',
 'Vogue Lens Curated Vector Assets (CC0)', TRUE),

-- FOOTWEAR
('VOGUE_LENS_CURATED', 'curated-footwear-white-sneakers', 'CURATED_ILLUSTRATION', 'GARMENT',
 'Low-Top Minimalist White Sneakers', 'Footwear', 'Sneakers', 'sneakers,white-sneakers,footwear,minimal,casual',
 '/assets/illustrations/footwear-white-sneakers.svg', '/assets/illustrations/footwear-white-sneakers.svg', 'https://voguelens.internal/curated',
 'Vogue Lens Studio', 'https://voguelens.internal', 'Creative Commons CC0', 'https://creativecommons.org/publicdomain/zero/1.0/',
 'Vogue Lens Curated Vector Assets (CC0)', TRUE),

('VOGUE_LENS_CURATED', 'curated-footwear-heeled-boots', 'CURATED_ILLUSTRATION', 'GARMENT',
 'Pointed Ankle Heeled Boots', 'Footwear', 'Boots', 'boots,ankle-boots,heels,leather,chic',
 '/assets/illustrations/footwear-heeled-boots.svg', '/assets/illustrations/footwear-heeled-boots.svg', 'https://voguelens.internal/curated',
 'Vogue Lens Studio', 'https://voguelens.internal', 'Creative Commons CC0', 'https://creativecommons.org/publicdomain/zero/1.0/',
 'Vogue Lens Curated Vector Assets (CC0)', TRUE),

('VOGUE_LENS_CURATED', 'curated-footwear-leather-loafers', 'CURATED_ILLUSTRATION', 'GARMENT',
 'Classic Penny Leather Loafers', 'Footwear', 'Loafers', 'loafers,leather,footwear,preppy,classic,office',
 '/assets/illustrations/footwear-leather-loafers.svg', '/assets/illustrations/footwear-leather-loafers.svg', 'https://voguelens.internal/curated',
 'Vogue Lens Studio', 'https://voguelens.internal', 'Creative Commons CC0', 'https://creativecommons.org/publicdomain/zero/1.0/',
 'Vogue Lens Curated Vector Assets (CC0)', TRUE),

('VOGUE_LENS_CURATED', 'curated-footwear-strappy-sandals', 'CURATED_ILLUSTRATION', 'GARMENT',
 'Minimal Strappy Block-Heel Sandals', 'Footwear', 'Sandals', 'sandals,strappy,heels,summer,party',
 '/assets/illustrations/footwear-strappy-sandals.svg', '/assets/illustrations/footwear-strappy-sandals.svg', 'https://voguelens.internal/curated',
 'Vogue Lens Studio', 'https://voguelens.internal', 'Creative Commons CC0', 'https://creativecommons.org/publicdomain/zero/1.0/',
 'Vogue Lens Curated Vector Assets (CC0)', TRUE),

-- ACCESSORIES
('VOGUE_LENS_CURATED', 'curated-accessory-leather-belt', 'CURATED_ILLUSTRATION', 'GARMENT',
 'Classic Minimalist Leather Belt', 'Accessories', 'Belts', 'belt,leather,buckle,accessory,classic',
 '/assets/illustrations/accessory-leather-belt.svg', '/assets/illustrations/accessory-leather-belt.svg', 'https://voguelens.internal/curated',
 'Vogue Lens Studio', 'https://voguelens.internal', 'Creative Commons CC0', 'https://creativecommons.org/publicdomain/zero/1.0/',
 'Vogue Lens Curated Vector Assets (CC0)', TRUE),

('VOGUE_LENS_CURATED', 'curated-accessory-shoulder-bag', 'CURATED_ILLUSTRATION', 'GARMENT',
 'Structured Crescent Shoulder Bag', 'Accessories', 'Bags', 'bag,shoulder-bag,handbag,leather,accessory',
 '/assets/illustrations/accessory-shoulder-bag.svg', '/assets/illustrations/accessory-shoulder-bag.svg', 'https://voguelens.internal/curated',
 'Vogue Lens Studio', 'https://voguelens.internal', 'Creative Commons CC0', 'https://creativecommons.org/publicdomain/zero/1.0/',
 'Vogue Lens Curated Vector Assets (CC0)', TRUE),

('VOGUE_LENS_CURATED', 'curated-accessory-classic-watch', 'CURATED_ILLUSTRATION', 'GARMENT',
 'Minimalist Leather Strap Watch', 'Accessories', 'Watches', 'watch,timepiece,leather-strap,classic,minimal',
 '/assets/illustrations/accessory-classic-watch.svg', '/assets/illustrations/accessory-classic-watch.svg', 'https://voguelens.internal/curated',
 'Vogue Lens Studio', 'https://voguelens.internal', 'Creative Commons CC0', 'https://creativecommons.org/publicdomain/zero/1.0/',
 'Vogue Lens Curated Vector Assets (CC0)', TRUE),

('VOGUE_LENS_CURATED', 'curated-accessory-sunglasses', 'CURATED_ILLUSTRATION', 'GARMENT',
 'Classic Acetate Sunglasses', 'Accessories', 'Sunglasses', 'sunglasses,eyewear,acetate,summer,retro',
 '/assets/illustrations/accessory-sunglasses.svg', '/assets/illustrations/accessory-sunglasses.svg', 'https://voguelens.internal/curated',
 'Vogue Lens Studio', 'https://voguelens.internal', 'Creative Commons CC0', 'https://creativecommons.org/publicdomain/zero/1.0/',
 'Vogue Lens Curated Vector Assets (CC0)', TRUE),

('VOGUE_LENS_CURATED', 'curated-accessory-silk-scarf', 'CURATED_ILLUSTRATION', 'GARMENT',
 'Folded Silk Patterned Scarf', 'Accessories', 'Scarves', 'scarf,silk,print,accessory,elegant,parisian',
 '/assets/illustrations/accessory-silk-scarf.svg', '/assets/illustrations/accessory-silk-scarf.svg', 'https://voguelens.internal/curated',
 'Vogue Lens Studio', 'https://voguelens.internal', 'Creative Commons CC0', 'https://creativecommons.org/publicdomain/zero/1.0/',
 'Vogue Lens Curated Vector Assets (CC0)', TRUE)

ON DUPLICATE KEY UPDATE
    asset_type = VALUES(asset_type),
    representation_type = VALUES(representation_type),
    title = VALUES(title),
    category = VALUES(category),
    subcategory = VALUES(subcategory),
    tags = VALUES(tags),
    image_url = VALUES(image_url),
    thumbnail_url = VALUES(thumbnail_url),
    attribution = VALUES(attribution),
    active = VALUES(active);
