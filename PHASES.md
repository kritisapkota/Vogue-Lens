# Vogue Lens phase map

This is a Docker-runnable MVP spanning the planned roadmap. It keeps the existing complete-look catalog and adds new tables for user-owned data.

| Phase | Included workflow |
|---|---|
| 1. Visual catalogue | **COMPLETED (Phase 1)**: 27 Curated SVG garment illustrations, central database asset registry (`visual_assets` with `asset_type` & `representation_type`), Spring Data JPA entity/repository/service/controller, categories taxonomy API, Openverse search proxy with caching & rate-limiting, and interactive dual-mode Visual Catalogue Explorer in the frontend. |
| 2. Fashion inspiration | Existing look discovery, filters, look saves and collections; Openverse search; outbound Pinterest search links; personal moodboards. |
| 3. Digital wardrobe | Authenticated per-user clothing records with category, color, season, notes and optional HTTPS image reference. |
| 4. Outfit studio | Save combinations of wardrobe item IDs; list and delete outfits. |
| 5. Inspiration integration | Save source, creator and license metadata for Openverse results into a user's moodboard. |
| 6. Personalisation | Store preferred styles and rank existing looks against those preferences. |
| 7. Styling assistant | Rule-based fallback plus optional OpenAI Responses API styling guidance and visual clothing/color analysis of selected Openverse results. API key stays server-side; the browser requires explicit user opt-in before image analysis. No personal photo upload is included. |
| 8. Deployment | Docker Compose, persistent MySQL volume, additive migrations, startup/stop scripts and configuration example. |

## Scope boundaries

- AI calls require an API key and may incur charges. Without a key, text styling uses deterministic local guidance and image analysis is unavailable.
- The image model describes visible clothing from a selected public Openverse image. It is not a trained in-house fashion classifier; verify its suggestions.
- User imagery is referenced through HTTPS URLs; the application does not accept uploads.
- Openverse assets stay at their original hosts. Search results are not downloaded or collected as a large dataset.
- The ZIP excludes `.env`, `.git`, and `research-data`. Keep your own research files outside the uploaded source bundle.
- Docker Compose is the local runnable package. For a hosted deployment, the frontend, Spring API and MySQL need hosting services that support their respective runtimes; Vercel alone does not run the full stack.
