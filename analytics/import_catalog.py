"""Idempotently import a validated licensed catalog into Vogue Lens."""

from __future__ import annotations

import argparse
import os
from pathlib import Path

from sqlalchemy import create_engine, text

from catalog_validation import read_and_validate

DB_URL = os.getenv(
    "ANALYTICS_DB_URL",
    "mysql+pymysql://vogue_lens_app:vogue_lens_password@localhost:3306/vogue_lens",
)

UPSERT_LOOK = text("""
    INSERT INTO looks (
        title, description, image_url, thumbnail_url, source_name, source_url, creator_name,
        creator_url, license_name, license_url, external_source_id, category_id, style_id,
        occasion, season, tags, featured, trending, editors_pick, trend_score
    ) VALUES (
        :title, :description, :image_url, :thumbnail_url, :source_name, :source_url, :creator_name,
        :creator_url, :license_name, :license_url, :external_source_id, :category_id, :style_id,
        :occasion, :season, :tags, :featured, :trending, :editors_pick, :trend_score
    ) ON DUPLICATE KEY UPDATE
        title=VALUES(title), description=VALUES(description), image_url=VALUES(image_url),
        thumbnail_url=VALUES(thumbnail_url), source_url=VALUES(source_url), creator_name=VALUES(creator_name),
        creator_url=VALUES(creator_url), license_name=VALUES(license_name), license_url=VALUES(license_url),
        category_id=VALUES(category_id), style_id=VALUES(style_id), occasion=VALUES(occasion),
        season=VALUES(season), tags=VALUES(tags), featured=VALUES(featured), trending=VALUES(trending),
        editors_pick=VALUES(editors_pick), trend_score=VALUES(trend_score)
""")


def as_bool(value: str) -> bool:
    return value.lower() in {"true", "1", "yes"}


def lookup_id(connection, table: str, name: str) -> int:
    connection.execute(text(f"INSERT INTO {table} (name) VALUES (:name) ON DUPLICATE KEY UPDATE id=LAST_INSERT_ID(id)"), {"name": name})
    return connection.execute(text(f"SELECT id FROM {table} WHERE name = :name"), {"name": name}).scalar_one()


def import_manifest(manifest: Path, dry_run: bool) -> int:
    validation = read_and_validate(manifest)
    if validation.errors:
        raise ValueError("\n".join(validation.errors))
    if dry_run:
        print(f"Dry run passed: {len(validation.rows)} rows would be imported.")
        return len(validation.rows)

    engine = create_engine(DB_URL, pool_pre_ping=True)
    with engine.begin() as connection:
        for row in validation.rows:
            category_id = lookup_id(connection, "categories", row["category"])
            style_id = lookup_id(connection, "styles", row["style"])
            payload = {
                **row,
                "description": row.get("description") or None,
                "thumbnail_url": row.get("thumbnail_url") or None,
                "creator_name": row.get("creator_name") or None,
                "creator_url": row.get("creator_url") or None,
                "tags": row.get("tags") or None,
                "category_id": category_id,
                "style_id": style_id,
                "trend_score": float(row.get("trend_score") or 0),
                "featured": as_bool(row.get("featured", "")),
                "trending": as_bool(row.get("trending", "")),
                "editors_pick": as_bool(row.get("editors_pick", "")),
            }
            connection.execute(UPSERT_LOOK, payload)
            look_id = connection.execute(text("""
                SELECT id FROM looks
                WHERE source_name = :source_name AND external_source_id = :external_source_id
            """), payload).scalar_one()
            connection.execute(text("DELETE FROM look_colors WHERE look_id = :look_id"), {"look_id": look_id})
            for color in filter(None, (color.strip() for color in row.get("colors", "").split("|"))):
                color_id = lookup_id(connection, "colors", color)
                connection.execute(text("INSERT IGNORE INTO look_colors (look_id, color_id) VALUES (:look_id, :color_id)"),
                                   {"look_id": look_id, "color_id": color_id})
    print(f"Imported or updated {len(validation.rows)} catalog records.")
    return len(validation.rows)


def main() -> None:
    parser = argparse.ArgumentParser(description="Import a licensed Vogue Lens catalog.")
    parser.add_argument("--manifest", default="/data/catalog.csv")
    parser.add_argument("--dry-run", action="store_true")
    args = parser.parse_args()
    import_manifest(Path(args.manifest), args.dry_run)


if __name__ == "__main__":
    main()
