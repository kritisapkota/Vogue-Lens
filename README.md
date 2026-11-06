# Vogue Lens

> A personal fashion exploration, digital wardrobe & outfit intelligence platform for wardrobe management, trend analytics, and personalized styling recommendations.

Vogue Lens is a full-stack fashion discovery and trend analytics platform. Users discover outfit inspiration, filter by fashion attributes, open look details, save looks, build personal collections, and explore fashion trend analytics.

## Core flow

**User → Discover → Search/Filter → View Look → Save → Create Collection → Explore Trends**

## Stack

- Frontend: HTML5, CSS3, Vanilla JavaScript
- Backend: Java 17, Spring Boot, Spring Security + JWT, Spring Data JPA
- Database: MySQL 8.4
- Analytics: Python, Pandas, SQLAlchemy
- BI: MySQL Power BI views + optional embedded Power BI report
- Deployment: Docker + Docker Compose

## Roadmap implementation

This bundle provides a runnable MVP across the eight planned phases:

1. **Visual catalogue:** separate additive metadata registry, backend Openverse search, attribution and licence links, short-lived bounded cache.
2. **Fashion inspiration:** existing look discovery and saving, Openverse image search, moodboards, and outbound Pinterest search links.
3. **Digital wardrobe:** private per-user clothing list with add/remove, category, color, season, notes, and optional HTTPS image reference.
4. **Outfit studio:** create and delete outfits from owned wardrobe item IDs.
5. **Inspiration integration:** save Openverse references and attribution metadata into private moodboards; recreate a catalogue look as an outfit using wardrobe pieces matching its category and season.
6. **Personalisation:** save style preferences and rank existing looks against those preferences.
7. **Stylist assistant:** deterministic guidance works without an AI account. Optional OpenAI Responses API support adds generative styling guidance and visual clothing/accessory descriptions for selected Openverse images. It does not analyze personal photo uploads.
8. **Deployment:** Docker Compose stack, persistent MySQL volume, additive migrations, environment example, and Windows setup instructions.

Existing look discovery, login, collections, saves, trends, licensed catalog import, and analytics remain included. The data migrations add tables only; they do not delete or rewrite existing look rows.

### Openverse configuration and usage

Set `OPENVERSE_TOKEN` through the hosting provider's secret manager if using a registered API token; anonymous access is supported. Never place the token in frontend configuration. Search results link to the original page and licence. Verify each licence and source terms before reuse. The five-minute, in-memory search cache is limited to 100 query keys and is not a content dataset. Requests are paced and page depth is capped. Do not scrape Openverse. See [Openverse API](https://api.openverse.org/v1/) and [Terms of Service](https://docs.openverse.org/terms_of_service.html).

### Optional AI stylist

Set `OPENAI_API_KEY` only in the backend environment or hosting secret manager. `OPENAI_MODEL` defaults to `gpt-4.1-mini`; change it to a vision-capable model available to your account if needed. The key is never sent to the browser. Without a key, the regular Stylist form uses local rules and image analysis returns a configuration message. The image analysis button requires checking an explicit disclosure; the selected Openverse image URL is sent to OpenAI and API usage may incur charges. The model describes visible clothing and colors; its output can be inaccurate. See [OpenAI's image and vision guide](https://developers.openai.com/api/docs/guides/images-vision?api-mode=responses).

For local testing, add your key to `.env` as `OPENAI_API_KEY=...` and rebuild the backend. Never commit `.env`. Each user can make one AI request every five seconds. Test the build marker at `http://localhost:8080/api/version`; it should return the release `phase-1-to-8-mvp`.

## Quick start on Windows (Command Prompt)

1. Install and open Docker Desktop.
2. Extract this project.
3. Open Command Prompt in the project root.
4. Create `.env` from the example only if you do not already have one. If `.env` exists, keep it and check the required settings without sharing its secrets:

```cmd
copy .env.example .env
```

5. Start the application with `start.cmd`, or run the command below. On first run, `start.cmd` creates `.env` only if missing. The non-destructive migration service upgrades an existing MySQL volume:

```cmd
docker compose up --build -d
```

6. Check status:

```cmd
docker compose ps
```

7. Open:

- Frontend: http://localhost:3000
- API: http://localhost:8080/api/looks
- Build marker: http://localhost:8080/api/version

8. Register or log in in the site to use Wardrobe, Outfit Studio, Moodboards, For You, and Stylist. To test the public image search from another Command Prompt:

```cmd
curl.exe "http://localhost:8080/api/visual-assets/search?q=summer%20dress"
```

10. Stop the containers with `stop.cmd` or `docker compose stop`; the database volume stays in place. Run the API tests if Maven is installed:

```cmd
cd backend
mvn test
cd ..
```

11. Validate and import your licensed catalog. Replace the illustrative `dataset/catalog.csv` row first; it is not an image dataset.

```powershell
docker compose --profile catalog run --rm catalog-validate
docker compose --profile catalog run --rm catalog-import
```

12. Run analytics when needed:

```powershell
docker compose --profile analytics run --rm analytics
docker compose --profile analytics run --rm catalog-analytics
```

## Database safety and migration

`database/003_catalog_upgrade.sql`, `004_visual_assets.sql`, and `005_studio_features.sql` are applied by the `migrate` service at startup. The latter migrations create new tables and do not delete or rewrite existing look rows. The app uses the existing persistent `vogue_lens_mysql_data` volume.

Use `docker compose down` to stop containers while preserving the volume. This project intentionally does not document or run Docker volume deletion commands.

## Licensed catalog and Pinterest boundary

The catalog import accepts only metadata that you provide in `dataset/catalog.csv`. It requires direct HTTPS image URLs, source IDs, original-source URLs and licence metadata; it validates duplicate source IDs before import and upserts by `source_name + external_source_id`.

No 10,000-image dataset is bundled. You must obtain and retain the rights needed to display every imported record. The importer does not verify legal rights or remote URL availability.

Pinterest is outbound-only: a look can open a Pinterest search in a new tab. Vogue Lens does not scrape Pinterest, call Pinterest APIs, or persist Pinterest data.

## API routes

### Authentication
- `POST /api/auth/register`
- `POST /api/auth/login`

### Discover / looks
- `GET /api/looks?page=0&size=24`
- `GET /api/looks?q=denim&style=Streetwear&season=Winter&page=0&size=24`
- `GET /api/looks/featured`
- `GET /api/looks/trending`
- `GET /api/looks/editors-picks`
- `GET /api/looks/{id}`
- `GET /api/looks/{id}/similar`

### User saves
- `POST /api/looks/{id}/save`
- `DELETE /api/looks/{id}/save`
- `GET /api/looks/saved/mine`

### Collections
- `GET /api/collections`
- `POST /api/collections`
- `POST /api/collections/{collectionId}/looks/{lookId}`
- `DELETE /api/collections/{collectionId}/looks/{lookId}`
- `DELETE /api/collections/{collectionId}`

### Profile
- `GET /api/profile`
- `PUT /api/profile/preferences`

### Phase 1 visual catalogue
- `GET /api/visual-assets?category=Tops&assetType=CURATED_ILLUSTRATION&page=0&size=24` (List registered visual assets with filters)
- `GET /api/visual-assets/illustrations?category=Bottoms` (Curated vector garment illustrations)
- `GET /api/visual-assets/categories` (Garment category and subcategory taxonomy)
- `GET /api/visual-assets/{id}` (Single visual asset metadata)
- `GET /api/visual-assets/search?q=summer%20dress&page=1` (Openverse proxy with caching and attribution)

### Wardrobe and outfits
- `GET`, `POST /api/wardrobe`
- `DELETE /api/wardrobe/{id}`
- `GET`, `POST /api/outfits`
- `GET /api/outfits/{id}/items`
- `DELETE /api/outfits/{id}`

### Moodboards and inspiration
- `GET`, `POST /api/moodboards`
- `DELETE /api/moodboards/{id}`
- `GET`, `POST /api/moodboards/{id}/assets`
- `DELETE /api/moodboards/{boardId}/assets/{assetId}`

### Personalisation and stylist
- `GET /api/recommendations`
- `POST /api/stylist/advice`
- `POST /api/stylist/analyze-image` (requires backend OpenAI configuration)
- `GET /api/version`

### Trends
- `GET /api/trends/summary`

## Main database tables

- `users`
- `categories`
- `styles`
- `colors`
- `looks`
- `look_colors`
- `saved_looks`
- `collections`
- `collection_looks`
- `user_preferences`
- `user_interactions`
- `trend_snapshots`

Catalog fields are added to `looks`: `thumbnail_url`, source/creator/licence attribution, and `external_source_id`.

Power BI-friendly views:
- `bi_look_engagement`
- `bi_user_activity`

## Production environment variables

Never commit `.env`. At minimum change:

- `MYSQL_PASSWORD`
- `MYSQL_ROOT_PASSWORD`
- `DB_PASSWORD`
- `JWT_SECRET`
- `ALLOWED_ORIGIN`
- `API_BASE_URL`

Use a long random JWT secret of at least 32 characters. In production, store secrets in the hosting provider's secret manager rather than in the frontend or Git repository.
