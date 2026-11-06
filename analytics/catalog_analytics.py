"""Generate catalog-quality and aggregate preference reports without exporting user PII."""

from __future__ import annotations

import argparse
import os
from pathlib import Path

import pandas as pd
from sqlalchemy import create_engine

DB_URL = os.getenv("ANALYTICS_DB_URL", "mysql+pymysql://vogue_lens_app:vogue_lens_password@localhost:3306/vogue_lens")


def write_reports(output_dir: Path) -> None:
    output_dir.mkdir(parents=True, exist_ok=True)
    engine = create_engine(DB_URL, pool_pre_ping=True)
    catalog = pd.read_sql("""
        SELECT l.id, l.source_name, l.license_name, l.license_url, l.thumbnail_url,
               c.name AS category, s.name AS style, l.occasion, l.season, l.trend_score
        FROM looks l JOIN categories c ON c.id = l.category_id JOIN styles s ON s.id = l.style_id
    """, engine)
    summary = pd.DataFrame([{
        "total_catalog_records": len(catalog),
        "distinct_sources": catalog["source_name"].nunique(dropna=True),
        "missing_license_metadata": int(catalog[["license_name", "license_url"]].isna().any(axis=1).sum()),
        "missing_thumbnails": int(catalog["thumbnail_url"].isna().sum()),
    }])
    summary.to_csv(output_dir / "catalog_quality_summary.csv", index=False)
    catalog.groupby(["source_name", "category", "style", "season"], dropna=False).size().reset_index(name="record_count") \
        .sort_values("record_count", ascending=False).to_csv(output_dir / "catalog_distribution.csv", index=False)

    preferences = pd.read_sql("""
        SELECT ui.user_id, s.name AS style, c.name AS category,
               SUM(CASE ui.interaction_type WHEN 'COLLECTION_ADD' THEN 5 WHEN 'SAVE' THEN 4 WHEN 'LIKE' THEN 3 ELSE 1 END) AS preference_score
        FROM user_interactions ui
        JOIN looks l ON l.id = ui.look_id
        JOIN styles s ON s.id = l.style_id
        JOIN categories c ON c.id = l.category_id
        WHERE ui.user_id IS NOT NULL
        GROUP BY ui.user_id, s.name, c.name
        ORDER BY preference_score DESC
    """, engine)
    preferences.to_csv(output_dir / "user_preference_summary.csv", index=False)
    print(f"Wrote catalog and aggregate preference reports to {output_dir}.")


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--output-dir", default="/output")
    args = parser.parse_args()
    write_reports(Path(args.output_dir))


if __name__ == "__main__":
    main()
