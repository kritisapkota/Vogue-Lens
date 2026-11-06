USE vogue_lens;

CREATE TABLE IF NOT EXISTS wardrobe_items (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  user_id BIGINT NOT NULL,
  name VARCHAR(160) NOT NULL,
  category VARCHAR(80) NOT NULL,
  color VARCHAR(80),
  season VARCHAR(40),
  image_url VARCHAR(2048),
  notes VARCHAR(500),
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_wardrobe_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_wardrobe_user_category (user_id, category)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS outfits (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  user_id BIGINT NOT NULL,
  name VARCHAR(160) NOT NULL,
  occasion VARCHAR(80),
  notes VARCHAR(500),
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_outfits_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_outfits_user_created (user_id, created_at)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS outfit_items (
  outfit_id BIGINT NOT NULL,
  wardrobe_item_id BIGINT NOT NULL,
  PRIMARY KEY (outfit_id, wardrobe_item_id),
  CONSTRAINT fk_outfit_items_outfit FOREIGN KEY (outfit_id) REFERENCES outfits(id) ON DELETE CASCADE,
  CONSTRAINT fk_outfit_items_item FOREIGN KEY (wardrobe_item_id) REFERENCES wardrobe_items(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS moodboards (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  user_id BIGINT NOT NULL,
  name VARCHAR(160) NOT NULL,
  description VARCHAR(500),
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_moodboards_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_moodboards_user_created (user_id, created_at)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS moodboard_assets (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  moodboard_id BIGINT NOT NULL,
  title VARCHAR(500) NOT NULL,
  image_url VARCHAR(2048) NOT NULL,
  source_url VARCHAR(2048),
  creator_name VARCHAR(255),
  license_name VARCHAR(255),
  license_url VARCHAR(2048),
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_moodboard_assets_board FOREIGN KEY (moodboard_id) REFERENCES moodboards(id) ON DELETE CASCADE
) ENGINE=InnoDB;
