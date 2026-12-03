"""Validate MahaTransit seed datasets (GTFS, GeoJSON, and official MSRTC directories)."""
import json
import os
import zipfile
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"


def validate() -> dict:
    stops_path = DATA / "geojson" / "msrtc-stops.geojson"
    routes_path = DATA / "raw" / "msrtc-routes.json"
    trips_path = DATA / "raw" / "msrtc-trips.json"
    ttimes_path = DATA / "raw" / "msrtc-trip-times.json"
    shapes_path = DATA / "raw" / "msrtc-shapes.json"
    gtfs_path = DATA / "gtfs" / "gtfs.zip"

    with open(stops_path, encoding="utf-8") as f:
        stops_gj = json.load(f)
    features = stops_gj.get("features", [])
    stop_ids = {feat["properties"]["stop_id"] for feat in features}
    missing_mr = sum(1 for feat in features if not feat["properties"].get("stop_name_devanagari"))

    with open(routes_path, encoding="utf-8") as f:
        routes = json.load(f)
    route_stop_ids = {sid for stops in routes.values() for sid in stops}

    with open(trips_path, encoding="utf-8") as f:
        trips = json.load(f)
    weekday_counts = Counter()
    for t in trips.values():
        for d in t.get("weekdays", []):
            weekday_counts[d] += 1

    with open(ttimes_path, encoding="utf-8") as f:
        ttimes = json.load(f)
    total_segs = sum(len(v) for v in ttimes.values())
    null_segs = sum(1 for v in ttimes.values() for x in v if x is None)

    with open(shapes_path, encoding="utf-8") as f:
        shapes = json.load(f)

    gtfs_files = {}
    if gtfs_path.exists():
        with zipfile.ZipFile(gtfs_path) as zf:
            for info in zf.infolist():
                gtfs_files[info.filename] = info.file_size

    report = {
        "stops_total": len(features),
        "stops_missing_marathi": missing_mr,
        "routes_total": len(routes),
        "routes_with_shapes": sum(1 for v in shapes.values() if v),
        "stops_in_routes_missing_from_geojson": len(route_stop_ids - stop_ids),
        "trips_total": len(trips),
        "weekday_counts": dict(weekday_counts),
        "segments_total": total_segs,
        "segments_null": null_segs,
        "segments_null_pct": round((null_segs / total_segs * 100) if total_segs else 0, 2),
        "gtfs_files": gtfs_files,
    }
    out_path = DATA / "processed" / "validation_report.json"
    out_path.parent.mkdir(parents=True, exist_ok=True)
    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(report, f, indent=2)
    print(json.dumps(report, indent=2))
    return report


if __name__ == "__main__":
    validate()
