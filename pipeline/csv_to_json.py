"""Convert the sample catalog sheet's CSV export to the Product contract."""

import argparse
from pathlib import Path

import pandas as pd

DATA = Path(__file__).resolve().parents[1] / "data"
FIELDS = (
    "id", "name", "category", "tags", "description", "price", "rating",
    "review_count", "stock", "pickup_days", "delivery_days", "occasions",
    "image_url", "is_sample",
)


def convert(source):
    catalog = pd.read_csv(source, keep_default_na=False)
    if set(catalog.columns) != set(FIELDS):
        raise ValueError("CSV columns must match the Product contract")
    if catalog["id"].duplicated().any():
        raise ValueError("Product IDs must be unique")
    for field in ("tags", "occasions"):
        catalog[field] = catalog[field].map(
            lambda value: [item.strip() for item in value.split(";") if item.strip()]
        )
    if not catalog["is_sample"].astype(str).str.lower().eq("true").all():
        raise ValueError("Every catalog item must be marked as sample")
    catalog["is_sample"] = True
    return catalog[list(FIELDS)]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("csv", nargs="?", type=Path, default=DATA / "catalog.csv")
    args = parser.parse_args()
    catalog = convert(args.csv)
    payload = catalog.to_json(orient="records", indent=2, force_ascii=False)
    (DATA / "catalog.json").write_text(payload + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
