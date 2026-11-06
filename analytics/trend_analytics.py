import os
from datetime import date
import pandas as pd
from sqlalchemy import create_engine, text

DB_URL = os.getenv(
    "ANALYTICS_DB_URL",
    "mysql+pymysql://vogue_lens_app:vogue_lens_password@localhost:3306/vogue_lens",
)


def normalized_scores(series: pd.Series) -> pd.Series:
    if series.empty or series.max() == series.min():
        return pd.Series([100.0] * len(series), index=series.index)
    return ((series - series.min()) / (series.max() - series.min()) * 100).round(2)


def build_snapshot(engine) -> pd.DataFrame:
    looks = pd.read_sql("""
        SELECT l.id, l.title, c.name AS category, s.name AS style,
               l.occasion, l.season, l.trend_score
        FROM looks l
        JOIN categories c ON c.id=l.category_id
        JOIN styles s ON s.id=l.style_id
    """, engine)

    interactions = pd.read_sql("""
        SELECT look_id, interaction_type, occurred_at
        FROM user_interactions
    """, engine)

    colors = pd.read_sql("""
        SELECT lc.look_id, c.name AS color
        FROM look_colors lc JOIN colors c ON c.id=lc.color_id
    """, engine)

    if interactions.empty:
        engagement = pd.DataFrame({"look_id": looks["id"], "engagement": 0})
    else:
        weights = {"VIEW": 1, "SAVE": 4, "COLLECTION_ADD": 5, "LIKE": 3}
        interactions["weight"] = interactions["interaction_type"].map(weights).fillna(1)
        engagement = interactions.groupby("look_id", as_index=False)["weight"].sum().rename(columns={"weight": "engagement"})

    enriched = looks.merge(engagement, left_on="id", right_on="look_id", how="left").fillna({"engagement": 0})
    enriched["signal"] = enriched["engagement"] * 0.65 + enriched["trend_score"] * 0.35

    frames = []
    for dimension in ["style", "category", "season", "occasion"]:
        grouped = enriched.groupby(dimension, as_index=False)["signal"].mean()
        grouped["metric_value"] = normalized_scores(grouped["signal"])
        grouped["dimension_type"] = dimension.upper()
        grouped["dimension_value"] = grouped[dimension]
        grouped["metric_name"] = "TREND_INDEX"
        frames.append(grouped[["dimension_type", "dimension_value", "metric_name", "metric_value"]])

    color_join = colors.merge(enriched[["id", "signal"]], left_on="look_id", right_on="id", how="left")
    if not color_join.empty:
        grouped = color_join.groupby("color", as_index=False)["signal"].mean()
        grouped["metric_value"] = normalized_scores(grouped["signal"])
        grouped["dimension_type"] = "COLOR"
        grouped["dimension_value"] = grouped["color"]
        grouped["metric_name"] = "TREND_INDEX"
        frames.append(grouped[["dimension_type", "dimension_value", "metric_name", "metric_value"]])

    snapshot = pd.concat(frames, ignore_index=True)
    snapshot["snapshot_date"] = date.today()
    return snapshot


def upsert_snapshot(engine, snapshot: pd.DataFrame) -> None:
    sql = text("""
        INSERT INTO trend_snapshots
          (dimension_type, dimension_value, metric_name, metric_value, snapshot_date, generated_at)
        VALUES
          (:dimension_type, :dimension_value, :metric_name, :metric_value, :snapshot_date, CURRENT_TIMESTAMP)
        ON DUPLICATE KEY UPDATE
          metric_value = VALUES(metric_value),
          generated_at = CURRENT_TIMESTAMP
    """)
    with engine.begin() as connection:
        connection.execute(sql, snapshot.to_dict(orient="records"))


def main() -> None:
    engine = create_engine(DB_URL, pool_pre_ping=True)
    snapshot = build_snapshot(engine)
    upsert_snapshot(engine, snapshot)
    print(f"Vogue Lens analytics complete: wrote {len(snapshot)} trend rows for {date.today()}.")
    print(snapshot.sort_values(["dimension_type", "metric_value"], ascending=[True, False]).to_string(index=False))


if __name__ == "__main__":
    main()
