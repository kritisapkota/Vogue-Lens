"""Validate a licensed Vogue Lens catalog CSV without contacting image providers."""

from __future__ import annotations

import argparse
import csv
from dataclasses import dataclass
from pathlib import Path
from urllib.parse import urlparse

REQUIRED_COLUMNS = {
    "title", "image_url", "category", "style", "occasion", "season", "source_name",
    "external_source_id", "source_url", "license_name", "license_url",
}
URL_COLUMNS = {"image_url", "thumbnail_url", "source_url", "creator_url", "license_url"}
MAX_LENGTHS = {
    "title": 160, "category": 80, "style": 80, "occasion": 80, "season": 40,
    "tags": 255, "source_name": 100, "external_source_id": 255, "creator_name": 255,
}
BOOLEAN_COLUMNS = {"featured", "trending", "editors_pick"}


@dataclass(frozen=True)
class ValidationResult:
    rows: list[dict[str, str]]
    errors: list[str]


def is_https_url(value: str) -> bool:
    parsed = urlparse(value)
    return parsed.scheme == "https" and bool(parsed.netloc)


def read_and_validate(path: Path, max_records: int = 10_000) -> ValidationResult:
    errors: list[str] = []
    with path.open("r", encoding="utf-8-sig", newline="") as source:
        reader = csv.DictReader(source)
        fieldnames = set(reader.fieldnames or [])
        missing = REQUIRED_COLUMNS - fieldnames
        if missing:
            return ValidationResult([], [f"Missing required columns: {', '.join(sorted(missing))}"])
        rows = [{key: (value or "").strip() for key, value in row.items()} for row in reader]

    if not rows:
        errors.append("The manifest has no data rows.")
    if len(rows) > max_records:
        errors.append(f"The manifest has {len(rows)} rows; the configured limit is {max_records}.")

    seen_ids: set[tuple[str, str]] = set()
    for number, row in enumerate(rows, start=2):
        for column in REQUIRED_COLUMNS:
            if not row.get(column):
                errors.append(f"Row {number}: {column} is required.")
        identifier = (row.get("source_name", "").casefold(), row.get("external_source_id", ""))
        if identifier in seen_ids:
            errors.append(f"Row {number}: duplicate source_name + external_source_id.")
        seen_ids.add(identifier)
        for column in URL_COLUMNS:
            value = row.get(column, "")
            if value and not is_https_url(value):
                errors.append(f"Row {number}: {column} must be an HTTPS URL.")
        for column, maximum in MAX_LENGTHS.items():
            if len(row.get(column, "")) > maximum:
                errors.append(f"Row {number}: {column} exceeds {maximum} characters.")
        if row.get("trend_score"):
            try:
                float(row["trend_score"])
            except ValueError:
                errors.append(f"Row {number}: trend_score must be numeric.")
        for column in BOOLEAN_COLUMNS:
            value = row.get(column, "").lower()
            if value and value not in {"true", "false", "1", "0", "yes", "no"}:
                errors.append(f"Row {number}: {column} must be true or false.")
    return ValidationResult(rows, errors)


def main() -> int:
    parser = argparse.ArgumentParser(description="Validate a licensed Vogue Lens catalog manifest.")
    parser.add_argument("--manifest", default="/data/catalog.csv")
    parser.add_argument("--max-records", type=int, default=10_000)
    args = parser.parse_args()
    result = read_and_validate(Path(args.manifest), args.max_records)
    if result.errors:
        print("Catalog validation failed:")
        print("\n".join(f"- {error}" for error in result.errors))
        return 1
    print(f"Catalog validation passed: {len(result.rows)} licensed-record candidates.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
