USE vogue_lens;

-- Additive visual asset registry. Existing looks and their 12 seed records remain untouched.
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
