CREATE DATABASE IF NOT EXISTS vogue_lens CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE vogue_lens;

CREATE TABLE IF NOT EXISTS users (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    email VARCHAR(190) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    display_name VARCHAR(100) NOT NULL,
    role VARCHAR(30) NOT NULL DEFAULT 'USER',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_users_email (email)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS categories (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(80) NOT NULL UNIQUE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS styles (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(80) NOT NULL UNIQUE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS colors (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(80) NOT NULL UNIQUE,
    hex_code VARCHAR(7)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS looks (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    title VARCHAR(160) NOT NULL,
    description TEXT,
    image_url VARCHAR(500) NOT NULL,
    category_id BIGINT NOT NULL,
    style_id BIGINT NOT NULL,
    occasion VARCHAR(80) NOT NULL,
    season VARCHAR(40) NOT NULL,
    tags VARCHAR(255),
    featured BOOLEAN NOT NULL DEFAULT FALSE,
    trending BOOLEAN NOT NULL DEFAULT FALSE,
    editors_pick BOOLEAN NOT NULL DEFAULT FALSE,
    trend_score DOUBLE NOT NULL DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_looks_category FOREIGN KEY (category_id) REFERENCES categories(id),
    CONSTRAINT fk_looks_style FOREIGN KEY (style_id) REFERENCES styles(id),
    INDEX idx_looks_category (category_id),
    INDEX idx_looks_style (style_id),
    INDEX idx_looks_occasion (occasion),
    INDEX idx_looks_season (season),
    INDEX idx_looks_trend_score (trend_score DESC),
    INDEX idx_looks_flags (featured, trending, editors_pick)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS look_colors (
    look_id BIGINT NOT NULL,
    color_id BIGINT NOT NULL,
    PRIMARY KEY (look_id, color_id),
    CONSTRAINT fk_look_colors_look FOREIGN KEY (look_id) REFERENCES looks(id) ON DELETE CASCADE,
    CONSTRAINT fk_look_colors_color FOREIGN KEY (color_id) REFERENCES colors(id),
    INDEX idx_look_colors_color (color_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS saved_looks (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    user_id BIGINT NOT NULL,
    look_id BIGINT NOT NULL,
    saved_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_saved_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_saved_look FOREIGN KEY (look_id) REFERENCES looks(id) ON DELETE CASCADE,
    CONSTRAINT uk_saved_user_look UNIQUE (user_id, look_id),
    INDEX idx_saved_user_time (user_id, saved_at DESC),
    INDEX idx_saved_look (look_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS collections (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    user_id BIGINT NOT NULL,
    name VARCHAR(120) NOT NULL,
    description VARCHAR(500),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_collections_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_collections_user (user_id, created_at DESC)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS collection_looks (
    collection_id BIGINT NOT NULL,
    look_id BIGINT NOT NULL,
    PRIMARY KEY (collection_id, look_id),
    CONSTRAINT fk_collection_looks_collection FOREIGN KEY (collection_id) REFERENCES collections(id) ON DELETE CASCADE,
    CONSTRAINT fk_collection_looks_look FOREIGN KEY (look_id) REFERENCES looks(id) ON DELETE CASCADE,
    INDEX idx_collection_looks_look (look_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS user_preferences (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    user_id BIGINT NOT NULL,
    preference_type VARCHAR(40) NOT NULL,
    preference_value VARCHAR(100) NOT NULL,
    CONSTRAINT fk_preferences_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT uk_user_preference UNIQUE (user_id, preference_type, preference_value),
    INDEX idx_preferences_lookup (preference_type, preference_value)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS user_interactions (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    user_id BIGINT NULL,
    look_id BIGINT NOT NULL,
    interaction_type VARCHAR(30) NOT NULL,
    occurred_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_interactions_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
    CONSTRAINT fk_interactions_look FOREIGN KEY (look_id) REFERENCES looks(id) ON DELETE CASCADE,
    INDEX idx_interactions_user_time (user_id, occurred_at DESC),
    INDEX idx_interactions_look_type (look_id, interaction_type),
    INDEX idx_interactions_type_time (interaction_type, occurred_at DESC)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS trend_snapshots (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    dimension_type VARCHAR(40) NOT NULL,
    dimension_value VARCHAR(100) NOT NULL,
    metric_name VARCHAR(40) NOT NULL,
    metric_value DOUBLE NOT NULL,
    snapshot_date DATE NOT NULL,
    generated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uk_trend_snapshot UNIQUE (dimension_type, dimension_value, metric_name, snapshot_date),
    INDEX idx_trend_snapshot_date (snapshot_date DESC),
    INDEX idx_trend_dimension (dimension_type, metric_value DESC)
) ENGINE=InnoDB;

CREATE OR REPLACE VIEW bi_look_engagement AS
SELECT
    l.id AS look_id,
    l.title,
    c.name AS category,
    s.name AS style,
    l.occasion,
    l.season,
    l.trend_score,
    COUNT(DISTINCT sl.id) AS save_count,
    SUM(CASE WHEN ui.interaction_type = 'VIEW' THEN 1 ELSE 0 END) AS view_count,
    SUM(CASE WHEN ui.interaction_type = 'SAVE' THEN 1 ELSE 0 END) AS save_events
FROM looks l
JOIN categories c ON c.id = l.category_id
JOIN styles s ON s.id = l.style_id
LEFT JOIN saved_looks sl ON sl.look_id = l.id
LEFT JOIN user_interactions ui ON ui.look_id = l.id
GROUP BY l.id, l.title, c.name, s.name, l.occasion, l.season, l.trend_score;

CREATE OR REPLACE VIEW bi_user_activity AS
SELECT
    ui.id AS interaction_id,
    ui.user_id,
    u.email,
    ui.look_id,
    l.title,
    c.name AS category,
    s.name AS style,
    ui.interaction_type,
    ui.occurred_at
FROM user_interactions ui
LEFT JOIN users u ON u.id = ui.user_id
JOIN looks l ON l.id = ui.look_id
JOIN categories c ON c.id = l.category_id
JOIN styles s ON s.id = l.style_id;
