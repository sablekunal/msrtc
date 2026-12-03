"""Import MSRTC GTFS + GeoJSON + official divisions/depots into SQLite (local dev) or PostgreSQL."""
import argparse
import csv
import io
import json
import os
import sqlite3
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"


def init_sqlite(db_path: Path) -> sqlite3.Connection:
    if db_path.exists():
        db_path.unlink()
    conn = sqlite3.connect(str(db_path))
    conn.executescript(
        """
        PRAGMA journal_mode=WAL;
        CREATE TABLE divisions (
            division_id TEXT PRIMARY KEY,
            division_name TEXT NOT NULL
        );
        CREATE TABLE depots (
            depot_id INTEGER PRIMARY KEY AUTOINCREMENT,
            stand_name TEXT NOT NULL,
            std_code TEXT,
            phone TEXT
        );
        CREATE TABLE stops (
            stop_id TEXT PRIMARY KEY,
            stop_code TEXT,
            stop_name TEXT NOT NULL,
            stop_name_mr TEXT,
            stop_desc TEXT,
            location_type TEXT,
            is_terminal INTEGER DEFAULT 0,
            is_junction INTEGER DEFAULT 0,
            lat REAL NOT NULL,
            lon REAL NOT NULL
        );
        CREATE TABLE routes (
            route_id TEXT PRIMARY KEY,
            route_short_name TEXT,
            route_long_name TEXT,
            route_long_name_mr TEXT,
            route_type INTEGER DEFAULT 3
        );
        CREATE TABLE calendar (
            service_id TEXT PRIMARY KEY,
            monday INTEGER, tuesday INTEGER, wednesday INTEGER,
            thursday INTEGER, friday INTEGER, saturday INTEGER, sunday INTEGER
        );
        CREATE TABLE trips (
            trip_id TEXT PRIMARY KEY,
            route_id TEXT NOT NULL,
            service_id TEXT NOT NULL,
            shape_id TEXT
        );
        CREATE TABLE stop_times (
            trip_id TEXT NOT NULL,
            arrival_time TEXT NOT NULL,
            departure_time TEXT NOT NULL,
            stop_id TEXT NOT NULL,
            stop_sequence INTEGER NOT NULL,
            PRIMARY KEY (trip_id, stop_sequence)
        );
        CREATE INDEX idx_stops_name ON stops(stop_name);
        CREATE INDEX idx_stops_mr ON stops(stop_name_mr);
        CREATE INDEX idx_stop_times_stop ON stop_times(stop_id, departure_time);
        CREATE INDEX idx_trips_route ON trips(route_id);
        """
    )
    return conn


def import_to_sqlite(db_path: Path) -> None:
    conn = init_sqlite(db_path)
    cur = conn.cursor()

    # 1. Divisions (IndiaGIS)
    div_file = DATA / "processed" / "indiagis_divisions.json"
    if div_file.exists():
        divs = json.loads(div_file.read_text(encoding="utf-8"))
        cur.executemany("INSERT OR IGNORE INTO divisions VALUES (?, ?)", [(d[0], d[1]) for d in divs if len(d) >= 2])

    # 2. Depots / Bus Stands (official table)
    dep_file = DATA / "processed" / "depots_stands_raw_table.json"
    if dep_file.exists():
        rows = json.loads(dep_file.read_text(encoding="utf-8"))
        data_rows = [r for r in rows[1:] if len(r) >= 3]
        cur.executemany("INSERT INTO depots (stand_name, std_code, phone) VALUES (?, ?, ?)", [(r[0], r[1], r[2]) for r in data_rows])

    # 3. Stops (GeoJSON for rich Marathi + metadata)
    gj = json.loads((DATA / "geojson" / "msrtc-stops.geojson").read_text(encoding="utf-8"))
    stop_rows = []
    for feat in gj.get("features", []):
        p = feat["properties"]
        lon, lat = feat["geometry"]["coordinates"]
        stop_rows.append((
            str(p["stop_id"]),
            p.get("stop_code"),
            p.get("stop_name") or f"Stop {p['stop_id']}",
            p.get("stop_name_devanagari"),
            p.get("stop_desc"),
            p.get("location_type"),
            1 if p.get("is_terminal") else 0,
            1 if p.get("is_junction") else 0,
            float(lat),
            float(lon),
        ))
    cur.executemany("INSERT OR IGNORE INTO stops VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)", stop_rows)

    # 4. GTFS zip (routes, calendar, trips, stop_times, plus any missing stops)
    with zipfile.ZipFile(DATA / "gtfs" / "gtfs.zip") as zf:
        def iter_csv(name):
            with zf.open(name) as f:
                yield from csv.DictReader(io.TextIOWrapper(f, encoding="utf-8"))

        cur.executemany(
            "INSERT OR IGNORE INTO stops (stop_id, stop_name, lat, lon) VALUES (?, ?, ?, ?)",
            [(r["stop_id"], r["stop_name"], float(r["stop_lat"]), float(r["stop_lon"])) for r in iter_csv("stops.txt")],
        )
        cur.executemany(
            "INSERT OR IGNORE INTO routes (route_id, route_short_name, route_long_name, route_type) VALUES (?, ?, ?, ?)",
            [(r["route_id"], r.get("route_short_name", ""), r.get("route_long_name", ""), int(r.get("route_type", 3))) for r in iter_csv("routes.txt")],
        )
        cur.executemany(
            "INSERT OR IGNORE INTO calendar VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
            [(r["service_id"], int(r["monday"]), int(r["tuesday"]), int(r["wednesday"]), int(r["thursday"]), int(r["friday"]), int(r["saturday"]), int(r["sunday"])) for r in iter_csv("calendar.txt")],
        )
        cur.executemany(
            "INSERT OR IGNORE INTO trips VALUES (?, ?, ?, ?)",
            [(r["trip_id"], r["route_id"], r["service_id"], r.get("shape_id", "")) for r in iter_csv("trips.txt")],
        )
        batch = []
        for r in iter_csv("stop_times.txt"):
            batch.append((r["trip_id"], r["arrival_time"], r["departure_time"], r["stop_id"], int(r["stop_sequence"])))
            if len(batch) >= 50000:
                cur.executemany("INSERT OR IGNORE INTO stop_times VALUES (?, ?, ?, ?, ?)", batch)
                batch.clear()
        if batch:
            cur.executemany("INSERT OR IGNORE INTO stop_times VALUES (?, ?, ?, ?, ?)", batch)

    conn.commit()
    counts = {
        tbl: cur.execute(f"SELECT COUNT(*) FROM {tbl}").fetchone()[0]
        for tbl in ["divisions", "depots", "stops", "routes", "calendar", "trips", "stop_times"]
    }
    conn.close()
    print("SQLite import complete:", counts)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--sqlite", action="store_true", help="Import into local SQLite database")
    parser.add_argument("--db", default=str(DATA / "processed" / "mahatransit.db"))
    args = parser.parse_args()
    if args.sqlite:
        import_to_sqlite(Path(args.db))
    else:
        print("Pass --sqlite for local dev DB import (PostgreSQL importer uses DATABASE_URL + schema.sql).")
