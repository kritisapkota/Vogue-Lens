# Vogue Lens

Vogue Lens is a personal digital wardrobe and fashion curation web application combining a luxury editorial aesthetic with structured wardrobe organization, outfit styling, moodboarding, and wardrobe analytics.

---

## 1. Problem Statement

Personal wardrobes are often scattered across closets and photo galleries, making it difficult to track owned garments, filter pieces by season or colour, assemble cohesive outfits from existing items, and organize styling inspiration in one dedicated space.

## 2. Project Objectives

- Centralize personal clothing inventory with persistent storage and photo uploads.
- Enable effortless outfit composition from existing wardrobe pieces.
- Provide a visual LookBook gallery, Favorites collection, and themed Moodboards.
- Surface accurate, real-time wardrobe distributions across categories, colours, and seasons.
- Deliver a responsive, editorial interface built without heavy frontend frameworks.

## 3. Key Features

- **Editorial Dashboard**: Asymmetrical fashion photography hero, recently added garments, and quick-access navigation shortcuts.
- **My Wardrobe (Full CRUD + Image Upload)**: Create, view, edit, and delete clothing items; upload permanent JPEG, PNG, or WebP garment photographs (up to 5 MB) served via `/uploads/**`; filter by category, colour, season, and search by name; toggle favorites.
- **Outfit Studio**: Compose and update outfits by selecting wardrobe pieces across categories, assigning occasion and season metadata.
- **LookBook**: Pinterest-inspired visual outfit gallery with multi-piece collages, detail inspection, favorite toggling, and deletion.
- **Favorites**: Unified view of favorite clothing pieces and favorite outfits synchronized with My Wardrobe and LookBook.
- **Moodboards**: Create, edit, and delete visual moodboards, and associate both clothing items and saved outfits.
- **Wardrobe Analytics**: Live summary statistics (`Total Items`, `Categories`, `Favorites`, `Saved Outfits`) and distribution charts by category, colour, and season.

## 4. Technology Stack

- **Frontend**: HTML5, CSS3, Vanilla JavaScript (served as Spring Boot static resources)
- **Backend**: Java 21, Spring Boot 4.2.0 (Spring Web MVC, Spring Data JPA, Jakarta Bean Validation)
- **Database**: MySQL 8.0
- **Build Tool**: Maven (`mvnw` wrapper included)
- **Containerization**: Docker & Docker Compose

## 5. System Architecture

```text
Browser (HTML / CSS / Vanilla JS)
   │
   ├── Static Assets & Uploaded Media (/index.html, /css, /js, /images, /uploads/**)
   └── REST API (/api/health, /api/clothing, /api/outfits, /api/moodboards)
          │
          ▼
Spring Boot 4.2.0 Backend (Java 21, Tomcat :8080)
   ├── Controllers  ──▶ Services  ──▶ JPA Repositories (Hibernate ddl-auto=validate)
   └── File Storage (/app/uploads ↔ Docker volume vogue_uploads)
          │
          ▼
MySQL 8.0 (vogue_lens schema ↔ Docker volume vogue_mysql_data)
```

## 6. Project Folder Structure

```text
Vogue Lens/
├── Dockerfile
├── docker-entrypoint.sh
├── .dockerignore
├── compose.yaml
├── render.yaml
├── .env.example
├── .gitignore
├── README.md
├── database/
│   ├── Dockerfile
│   └── init.sql
└── backend/
    ├── Dockerfile
    ├── pom.xml
    ├── mvnw / mvnw.cmd
    └── src/main/
        ├── java/com/voguelens/
        │   ├── VogueLensApplication.java
        │   ├── config/WebConfig.java
        │   ├── controller/
        │   │   ├── HealthController.java
        │   │   ├── ClothingController.java
        │   │   ├── OutfitController.java
        │   │   └── MoodboardController.java
        │   ├── model/
        │   │   ├── Clothing.java
        │   │   ├── Outfit.java
        │   │   └── Moodboard.java
        │   ├── repository/
        │   │   ├── ClothingRepository.java
        │   │   ├── OutfitRepository.java
        │   │   └── MoodboardRepository.java
        │   └── service/
        │       ├── ClothingService.java
        │       ├── OutfitService.java
        │       └── MoodboardService.java
        └── resources/
            ├── application.properties
            └── static/
                ├── index.html
                ├── css/style.css
                ├── js/app.js
                └── images/
                    ├── hero/
                    └── illustrations/
```

## 7. Database Overview

Initialized by [`database/init.sql`](database/init.sql) in the `vogue_lens` MySQL 8.0 database:

- `clothing`: `id`, `name`, `category`, `color`, `season`, `image_url`, `is_favorite`, `created_at`
- `outfits`: `id`, `name`, `occasion`, `season`, `is_favorite`, `created_at`
- `outfit_items`: `(outfit_id, clothing_id)` join table with `ON DELETE CASCADE`
- `moodboards`: `id`, `name`, `description`, `created_at`
- `moodboard_clothing`: `(moodboard_id, clothing_id)` join table with `ON DELETE CASCADE`
- `moodboard_outfits`: `(moodboard_id, outfit_id)` join table with `ON DELETE CASCADE`

## 8. Screenshots

> Application UI screenshots can be added to `docs/screenshots/` once captured from a running instance.

## 9. Local Installation & Setup

### Prerequisites
- Java 21 JDK
- MySQL 8.0 running locally (with `database/init.sql` executed)
- Maven (or the included `backend/mvnw` / `backend/mvnw.cmd`)

### Steps
1. Copy `.env.example` to `.env` and configure your database credentials.
2. Initialize the database schema using `database/init.sql`.
3. Build the Spring Boot application:
   ```bash
   cd backend
   ./mvnw package -DskipTests
   ```
   *(On Windows PowerShell: `.\mvnw.cmd package -DskipTests`)*
4. Run the application with required environment variables (`DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, `UPLOAD_DIR`):
   ```bash
   ./mvnw spring-boot:run
   ```
5. Open `http://localhost:8080`.

## 10. Docker Setup Instructions

1. Create `.env` from `.env.example`:
   ```bash
   cp .env.example .env
   ```
2. Build the backend JAR:
   ```bash
   cd backend
   ./mvnw package -DskipTests
   cd ..
   ```
3. Start MySQL and the Spring Boot backend with persistent volumes (`vogue_mysql_data` and `vogue_uploads`):
   ```bash
   docker compose up -d --build
   ```
4. Verify health and access the app at `http://localhost:8080`.

## 11. API Overview

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/health` | Application health status |
| `GET` | `/api/clothing` | List clothing (optional `name`, `category`, `color`, `season` query params) |
| `GET` | `/api/clothing/{id}` | Get clothing item by ID |
| `POST` | `/api/clothing` | Create clothing item |
| `PUT` | `/api/clothing/{id}` | Update clothing item (preserves `imageUrl` when omitted) |
| `DELETE` | `/api/clothing/{id}` | Delete clothing item |
| `PATCH` | `/api/clothing/{id}/favorite` | Toggle clothing favorite status |
| `POST` | `/api/clothing/{id}/image` | Upload JPEG/PNG/WebP image (`file` part, max 5 MB) |
| `GET` | `/api/outfits` | List outfits with clothing items |
| `GET` | `/api/outfits/{id}` | Get outfit details |
| `POST` | `/api/outfits` | Create outfit with `clothingIds` |
| `PUT` | `/api/outfits/{id}` | Update outfit details and `clothingIds` |
| `DELETE` | `/api/outfits/{id}` | Delete outfit |
| `PATCH` | `/api/outfits/{id}/favorite` | Toggle outfit favorite status |
| `GET` | `/api/moodboards` | List moodboards with associated clothing and outfits |
| `GET` | `/api/moodboards/{id}` | Get moodboard details |
| `POST` | `/api/moodboards` | Create moodboard (`clothingIds`, `outfitIds`) |
| `PUT` | `/api/moodboards/{id}` | Update moodboard and associations |
| `DELETE` | `/api/moodboards/{id}` | Delete moodboard |

## 12. Render Free Docker Deployment Guide

Deploy Vogue Lens at **₹0 ($0/month)** on **Render Free** using the included Blueprint ([`render.yaml`](render.yaml)):

- **Single-Container Architecture (`vogue-lens`, `plan: free`)**:
  - Built from the root [`Dockerfile`](Dockerfile) and supervised by [`docker-entrypoint.sh`](docker-entrypoint.sh).
  - Runs MySQL Community Server 8.0 (`127.0.0.1:3306`) and Spring Boot + static frontend (`0.0.0.0:${PORT:-8080}`) inside one container tuned for Render Free (`512 MB` RAM, `0.1` CPU, peak measured ~345 MiB with `-XX:TieredStopAtLevel=1` and 32 MB InnoDB buffer pool).
  - Database schema ([`database/init.sql`](database/init.sql)) is pre-initialized at Docker build time without any embedded users or passwords; credentials are created strictly at container startup from Render environment variables.
  - Local development continues using [`compose.yaml`](compose.yaml), [`backend/Dockerfile`](backend/Dockerfile), and persistent Docker volumes (`vogue_mysql_data`, `vogue_uploads`).
- **Render Environment Variables**:
  - `PORT`: `8080`
  - `DB_NAME`: `vogue_lens`
  - `DB_USERNAME`: `vogue_user`
  - `DB_PASSWORD`: auto-generated secret (`generateValue: true`)
  - `MYSQL_ROOT_PASSWORD`: auto-generated secret (`generateValue: true`)
  - `DB_MAX_POOL_SIZE`: `3`
  - `UPLOAD_DIR`: `/app/uploads`
- **Free-Tier Operational Notes**:
  - **Cold Starts**: Render Free spins down after 15 minutes of inactivity; waking from sleep takes ~2.5–3 minutes on `0.1` CPU (pre-warm ~3 minutes before live demos).
  - **Ephemeral Storage**: Render Free has no persistent disk; container sleep cycles, restarts, and redeploys reset MySQL data to the clean schema and clear `/app/uploads`.

## 13. Future Scope

- Persistent volume or external object storage / managed database if moving from ephemeral free-tier demos to durable long-term hosting.
- Automated JUnit / MockMvc integration test suite in `backend/src/test/`.
- User accounts and multi-user authentication if expanding beyond personal wardrobe use.
