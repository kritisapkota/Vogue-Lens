
USE vogue_lens;

-- Safe, repeatable MySQL migration.
-- Add columns only when they do not already exist.

ALTER TABLE looks
    MODIFY COLUMN image_url VARCHAR(2048) NOT NULL;

-- thumbnail_url
SET @ddl = IF(
    (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = 'looks'
       AND COLUMN_NAME = 'thumbnail_url') = 0,
    'ALTER TABLE looks ADD COLUMN thumbnail_url VARCHAR(2048) NULL AFTER image_url',
    'SELECT 1'
);
PREPARE stmt FROM @ddl;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- source_name
SET @ddl = IF(
    (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = 'looks'
       AND COLUMN_NAME = 'source_name') = 0,
    'ALTER TABLE looks ADD COLUMN source_name VARCHAR(100) NULL AFTER thumbnail_url',
    'SELECT 1'
);
PREPARE stmt FROM @ddl;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- source_url
SET @ddl = IF(
    (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = 'looks'
       AND COLUMN_NAME = 'source_url') = 0,
    'ALTER TABLE looks ADD COLUMN source_url VARCHAR(2048) NULL AFTER source_name',
    'SELECT 1'
);
PREPARE stmt FROM @ddl;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- creator_name
SET @ddl = IF(
    (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = 'looks'
       AND COLUMN_NAME = 'creator_name') = 0,
    'ALTER TABLE looks ADD COLUMN creator_name VARCHAR(255) NULL AFTER source_url',
    'SELECT 1'
);
PREPARE stmt FROM @ddl;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- creator_url
SET @ddl = IF(
    (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = 'looks'
       AND COLUMN_NAME = 'creator_url') = 0,
    'ALTER TABLE looks ADD COLUMN creator_url VARCHAR(2048) NULL AFTER creator_name',
    'SELECT 1'
);
PREPARE stmt FROM @ddl;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- license_name
SET @ddl = IF(
    (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = 'looks'
       AND COLUMN_NAME = 'license_name') = 0,
    'ALTER TABLE looks ADD COLUMN license_name VARCHAR(255) NULL AFTER creator_url',
    'SELECT 1'
);
PREPARE stmt FROM @ddl;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- license_url
SET @ddl = IF(
    (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = 'looks'
       AND COLUMN_NAME = 'license_url') = 0,
    'ALTER TABLE looks ADD COLUMN license_url VARCHAR(2048) NULL AFTER license_name',
    'SELECT 1'
);
PREPARE stmt FROM @ddl;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- external_source_id
SET @ddl = IF(
    (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = 'looks'
       AND COLUMN_NAME = 'external_source_id') = 0,
    'ALTER TABLE looks ADD COLUMN external_source_id VARCHAR(255) NULL AFTER license_url',
    'SELECT 1'
);
PREPARE stmt FROM @ddl;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- Create indexes only when they do not already exist.

SET @ddl = IF(
    (SELECT COUNT(*) FROM INFORMATION_SCHEMA.STATISTICS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = 'looks'
       AND INDEX_NAME = 'uk_looks_source_external_id') = 0,
    'CREATE UNIQUE INDEX uk_looks_source_external_id ON looks (source_name, external_source_id)',
    'SELECT 1'
);
PREPARE stmt FROM @ddl;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @ddl = IF(
    (SELECT COUNT(*) FROM INFORMATION_SCHEMA.STATISTICS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = 'looks'
       AND INDEX_NAME = 'idx_looks_created_id') = 0,
    'CREATE INDEX idx_looks_created_id ON looks (created_at, id)',
    'SELECT 1'
);
PREPARE stmt FROM @ddl;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @ddl = IF(
    (SELECT COUNT(*) FROM INFORMATION_SCHEMA.STATISTICS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = 'looks'
       AND INDEX_NAME = 'idx_looks_category_style') = 0,
    'CREATE INDEX idx_looks_category_style ON looks (category_id, style_id)',
    'SELECT 1'
);
PREPARE stmt FROM @ddl;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @ddl = IF(
    (SELECT COUNT(*) FROM INFORMATION_SCHEMA.STATISTICS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = 'looks'
       AND INDEX_NAME = 'idx_looks_season_style') = 0,
    'CREATE INDEX idx_looks_season_style ON looks (season, style_id)',
    'SELECT 1'
);
PREPARE stmt FROM @ddl;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;
