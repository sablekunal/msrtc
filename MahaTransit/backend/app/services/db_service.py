import json
import math
import os
import sqlite3
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

ROOT_DIR = Path(__file__).resolve().parents[3]
DEFAULT_DB = ROOT_DIR / "data" / "processed" / "mahatransit.db"
SHAPES_JSON = ROOT_DIR / "data" / "raw" / "msrtc-shapes.json"

_SHAPES_CACHE: Optional[Dict[str, str]] = None


def get_db_path() -> Path:
    return Path(os.environ.get("MAHATRANSI_DB_PATH", str(DEFAULT_DB)))


def get_conn() -> sqlite3.Connection:
    conn = sqlite3.connect(str(get_db_path()), check_same_thread=False)
    conn.row_factory = sqlite3.Row
    return conn


def time_to_sec(t: str) -> int:
    parts = [int(p) for p in t.split(":")]
    if len(parts) == 2:
        return parts[0] * 3600 + parts[1] * 60
    return parts[0] * 3600 + parts[1] * 60 + parts[2]


def sec_to_time(sec: int) -> str:
    h = sec // 3600
    m = (sec % 3600) // 60
    s = sec % 60
    return f"{h:02d}:{m:02d}:{s:02d}"


def decode_polyline(encoded: str) -> List[List[float]]:
    coords: List[List[float]] = []
    index = lat = lng = 0
    while index < len(encoded):
        for is_lng in (False, True):
            shift = result = 0
            while True:
                b = ord(encoded[index]) - 63
                index += 1
                result |= (b & 0x1F) << shift
                shift += 5
                if b < 0x20:
                    break
            d = ~(result >> 1) if (result & 1) else (result >> 1)
            if is_lng:
                lng += d
            else:
                lat += d
        coords.append([lng / 1e5, lat / 1e5])
    return coords


def get_route_shape(route_id: str) -> List[List[float]]:
    global _SHAPES_CACHE
    if _SHAPES_CACHE is None:
        if SHAPES_JSON.exists():
            _SHAPES_CACHE = json.loads(SHAPES_JSON.read_text(encoding="utf-8"))
        else:
            _SHAPES_CACHE = {}
    enc = _SHAPES_CACHE.get(route_id)
    return decode_polyline(enc) if enc else []


def search_stops(q: str, limit: int = 20) -> List[Dict[str, Any]]:
    like = f"%{q.strip()}%"
    with get_conn() as conn:
        rows = conn.execute(
            """
            SELECT stop_id, stop_code, stop_name, stop_name_mr, stop_desc,
                   location_type, is_terminal, is_junction, lat, lon
            FROM stops
            WHERE stop_name LIKE ? OR stop_name_mr LIKE ? OR stop_code LIKE ?
            ORDER BY is_terminal DESC, is_junction DESC, length(stop_name) ASC
            LIMIT ?
            """,
            (like, like, like, limit),
        ).fetchall()
    return [dict(r) for r in rows]


def nearby_stops(lat: float, lon: float, radius_km: float = 5.0, limit: int = 20) -> List[Dict[str, Any]]:
    dlat = radius_km / 111.0
    dlon = radius_km / (111.0 * max(0.2, math.cos(math.radians(lat))))
    with get_conn() as conn:
        rows = conn.execute(
            """
            SELECT stop_id, stop_code, stop_name, stop_name_mr, stop_desc,
                   location_type, is_terminal, is_junction, lat, lon
            FROM stops
            WHERE lat BETWEEN ? AND ? AND lon BETWEEN ? AND ?
            """,
            (lat - dlat, lat + dlat, lon - dlon, lon + dlon),
        ).fetchall()

    results = []
    for r in rows:
        d = dict(r)
        dist = math.hypot((d["lat"] - lat) * 111.0, (d["lon"] - lon) * 111.0 * math.cos(math.radians(lat)))
        if dist <= radius_km:
            d["distance_km"] = round(dist, 3)
            results.append(d)
    results.sort(key=lambda x: x["distance_km"])
    return results[:limit]


def get_stop_departures(stop_id: str, limit: int = 30) -> List[Dict[str, Any]]:
    with get_conn() as conn:
        rows = conn.execute(
            """
            SELECT st.trip_id, t.route_id, r.route_long_name, st.departure_time, st.arrival_time, st.stop_sequence
            FROM stop_times st
            JOIN trips t ON t.trip_id = st.trip_id
            LEFT JOIN routes r ON r.route_id = t.route_id
            WHERE st.stop_id = ?
            ORDER BY st.departure_time ASC
            LIMIT ?
            """,
            (stop_id, limit),
        ).fetchall()
    return [dict(r) for r in rows]


def get_route_detail(route_id: str) -> Optional[Dict[str, Any]]:
    with get_conn() as conn:
        route = conn.execute("SELECT route_id, route_long_name FROM routes WHERE route_id = ?", (route_id,)).fetchone()
        if not route:
            return None
        trip = conn.execute("SELECT trip_id FROM trips WHERE route_id = ? LIMIT 1", (route_id,)).fetchone()
        stops = []
        if trip:
            srows = conn.execute(
                """
                SELECT st.stop_id, s.stop_name, s.stop_name_mr, s.lat, s.lon, st.stop_sequence
                FROM stop_times st
                JOIN stops s ON s.stop_id = st.stop_id
                WHERE st.trip_id = ?
                ORDER BY st.stop_sequence ASC
                """,
                (trip["trip_id"],),
            ).fetchall()
            stops = [dict(r) for r in srows]
    return {
        "route_id": route["route_id"],
        "route_long_name": route["route_long_name"],
        "stops": stops,
        "shape": get_route_shape(route_id),
    }


def build_timetable_subgraph(origin_id: str, dest_id: str, dep_sec: int, weekday: str) -> Tuple[List[Dict[str, Any]], Dict[str, str], Dict[str, str]]:
    """Extract active trips serving origin, destination, or connecting hubs within a 12h window."""
    valid_days = {"monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"}
    day_col = weekday.lower() if weekday.lower() in valid_days else "monday"
    min_t = sec_to_time(max(0, dep_sec - 1800))
    max_t = sec_to_time(dep_sec + 12 * 3600)

    with get_conn() as conn:
        # Find candidate trips touching origin or dest or sharing routes with them
        cand_rows = conn.execute(
            f"""
            SELECT DISTINCT st.trip_id
            FROM stop_times st
            JOIN trips t ON t.trip_id = st.trip_id
            JOIN calendar c ON c.service_id = t.service_id
            WHERE st.stop_id IN (?, ?)
              AND st.departure_time >= ? AND st.departure_time <= ?
              AND c.{day_col} = 1
            LIMIT 400
            """,
            (origin_id, dest_id, min_t, max_t),
        ).fetchall()
        trip_ids = [r["trip_id"] for r in cand_rows]

        # Also include 1-hop bridge trips via intermediate stops of origin trips
        if trip_ids:
            placeholders = ",".join("?" for _ in trip_ids)
            bridge_rows = conn.execute(
                f"""
                SELECT DISTINCT st2.trip_id
                FROM stop_times st1
                JOIN stop_times st2 ON st1.stop_id = st2.stop_id
                JOIN trips t2 ON t2.trip_id = st2.trip_id
                JOIN calendar c2 ON c2.service_id = t2.service_id
                WHERE st1.trip_id IN ({placeholders})
                  AND st2.departure_time >= st1.arrival_time
                  AND st2.departure_time <= ?
                  AND c2.{day_col} = 1
                LIMIT 500
                """,
                (*trip_ids, max_t),
            ).fetchall()
            trip_ids = list(dict.fromkeys(trip_ids + [r["trip_id"] for r in bridge_rows]))

        if not trip_ids:
            return [], {}, {}

        placeholders = ",".join("?" for _ in trip_ids)
        rows = conn.execute(
            f"""
            SELECT st.trip_id, t.route_id, r.route_long_name, st.stop_id, s.stop_name, st.arrival_time, st.departure_time
            FROM stop_times st
            JOIN trips t ON t.trip_id = st.trip_id
            LEFT JOIN routes r ON r.route_id = t.route_id
            LEFT JOIN stops s ON s.stop_id = st.stop_id
            WHERE st.trip_id IN ({placeholders})
            ORDER BY st.trip_id, st.stop_sequence ASC
            """,
            trip_ids,
        ).fetchall()

    trips_map: Dict[str, Dict[str, Any]] = {}
    route_names: Dict[str, str] = {}
    stop_names: Dict[str, str] = {}
    for r in rows:
        tid = r["trip_id"]
        if r["route_long_name"]:
            route_names[r["route_id"]] = r["route_long_name"]
        if r["stop_name"]:
            stop_names[r["stop_id"]] = r["stop_name"]
        if tid not in trips_map:
            trips_map[tid] = {"trip_id": tid, "route_id": r["route_id"], "stop_times": []}
        trips_map[tid]["stop_times"].append({
            "stop_id": r["stop_id"],
            "arr_sec": time_to_sec(r["arrival_time"]),
            "dep_sec": time_to_sec(r["departure_time"]),
        })

    return list(trips_map.values()), route_names, stop_names
