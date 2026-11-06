# Changelog — Vogue Lens

All notable changes to the Vogue Lens platform will be documented in this file.

## [Phase 1: Visual Catalogue Foundation] - 2026-11-06

### Added
- **Central Visual Asset Registry Schema (`database/006_visual_catalogue_enhancements.sql`)**:
  - Additive non-destructive migration extending `visual_assets` with `asset_type` (`CURATED_ILLUSTRATION`, `OPENVERSE_REFERENCE`, `USER_UPLOAD`), `representation_type` (`GARMENT`, `LOOK`), `category`, `subcategory`, `tags`, `active`, and `last_verified_at`.
  - Added performance indexes for fast multi-attribute filtering.
  - Initialized seed catalog of 27 curated clothing illustrations.
- **Curated Vector Illustration Asset Library (Layer 1)**:
  - 27 custom vector SVG illustrations in consistent editorial styling and neutral palette (`#242220`, `#F3EFEA`, `#E5DFD7`):
    - **Tops (5):** Minimalist Crewneck T-Shirt, Tailored Button-Down Shirt, Cable Knit Ribbed Sweater, Sleeveless Minimal Crop Top, Relaxed Pullover Hoodie.
    - **Bottoms (5):** Straight-Leg Classic Denim Jeans, High-Waist Tailored Trousers, Tailored Linen Chino Shorts, Midi Pleated A-Line Skirt, Relaxed Utilitarian Cargo Pants.
    - **Dresses & Jumpsuits (4):** Everyday Linen Wrap Dress, Structured Midi Formal Dress, Flowing Tiered Summer Maxi Dress, Two-Piece Linen Co-ord Set.
    - **Outerwear (4):** Oversized Tailored Blazer, Classic Trucker Denim Jacket, Double-Breasted Trench Coat, Relaxed Knit Cardigan.
    - **Footwear (4):** Low-Top Minimalist White Sneakers, Pointed Ankle Heeled Boots, Classic Penny Leather Loafers, Minimal Strappy Block-Heel Sandals.
    - **Accessories (5):** Classic Minimalist Leather Belt, Structured Crescent Shoulder Bag, Minimalist Leather Strap Watch, Classic Acetate Sunglasses, Folded Silk Patterned Scarf.
  - Assets deployed in both `frontend/assets/illustrations/` and `backend/src/main/resources/static/assets/illustrations/`.
- **Backend Architecture & REST APIs**:
  - `VisualAssetEntity`: JPA entity mapped to `visual_assets`.
  - `VisualAssetDto`: Clean domain DTO separating persistence from client communication.
  - `CategoryTaxonomyDto`: Full 6-category hierarchy with standard subcategories.
  - `VisualAssetRepository`: Spring Data JPA repository with `JpaSpecificationExecutor`.
  - `VisualAssetSpecifications`: Dynamic multi-attribute predicate builder (`category`, `subcategory`, `assetType`, `representationType`, `q`).
  - `VisualAssetService`: Domain service orchestrating local curated registry and external Openverse API.
  - `VisualAssetController`: Complete REST API under `/api/visual-assets`:
    - `GET /api/visual-assets` (list & search with filters and pagination)
    - `GET /api/visual-assets/illustrations` (curated garment SVGs)
    - `GET /api/visual-assets/categories` (taxonomy API)
    - `GET /api/visual-assets/{id}` (asset detail)
    - `GET /api/visual-assets/search` (backward-compatible Openverse search proxy)
- **Frontend Visual Catalogue Explorer**:
  - Dual-mode tabs: Curated Garment Illustrations vs. Openverse Editorial References.
  - Category pill filter strip (All, Tops, Bottoms, Dresses, Outerwear, Footwear, Accessories).
  - Dynamic subcategory dropdown populated via taxonomy API.
  - Live keyword search with instant clear button.
  - Modal asset detail view (`#visualAssetModal`) displaying full attribution, creator links, and licence details.
  - Pagination controls (Previous, Next, Page indicator).
- **Test Suite**:
  - `VisualAssetServiceTest`: Unit tests for category filtering, detail retrieval, 404 handling, and taxonomy.
  - `VisualAssetControllerTest`: Controller layer unit tests mocking services.
  - Extended `OpenverseServiceTest`: Validating search query bounds and depth limit constraints.
  - 18 passing tests with 0 failures.
- **Docker Compose Update**:
  - Updated `mysql` initdb mounts and `migrate` service to safely apply `006_visual_catalogue_enhancements.sql`.
  - Updated `frontend/Dockerfile` to copy `assets/` directory into Nginx web root.
