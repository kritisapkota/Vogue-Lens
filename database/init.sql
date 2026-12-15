
CREATE DATABASE IF NOT EXISTS vogue_lens;
USE vogue_lens;

CREATE TABLE IF NOT EXISTS clothing (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    category VARCHAR(50) NOT NULL,
    color VARCHAR(50),
    season VARCHAR(50),
    image_url VARCHAR(500),
    is_favorite BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS outfits (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    occasion VARCHAR(50),
    season VARCHAR(50),
    is_favorite BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS outfit_items (
    outfit_id BIGINT NOT NULL,
    clothing_id BIGINT NOT NULL,
    PRIMARY KEY (outfit_id, clothing_id),
    FOREIGN KEY (outfit_id) REFERENCES outfits(id) ON DELETE CASCADE,
    FOREIGN KEY (clothing_id) REFERENCES clothing(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS moodboards (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    description VARCHAR(500),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS moodboard_clothing (
    moodboard_id BIGINT NOT NULL,
    clothing_id BIGINT NOT NULL,
    PRIMARY KEY (moodboard_id, clothing_id),
    FOREIGN KEY (moodboard_id) REFERENCES moodboards(id) ON DELETE CASCADE,
    FOREIGN KEY (clothing_id) REFERENCES clothing(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS moodboard_outfits (
    moodboard_id BIGINT NOT NULL,
    outfit_id BIGINT NOT NULL,
    PRIMARY KEY (moodboard_id, outfit_id),
    FOREIGN KEY (moodboard_id) REFERENCES moodboards(id) ON DELETE CASCADE,
    FOREIGN KEY (outfit_id) REFERENCES outfits(id) ON DELETE CASCADE
);

