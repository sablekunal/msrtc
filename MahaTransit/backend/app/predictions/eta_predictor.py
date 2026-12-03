import json
from pathlib import Path
from typing import Any, Dict, List, Optional

from app.services import db_service
from app.services.live_telemetry import haversine_km, telemetry_store

ROOT_DIR = Path(__file__).resolve().parents[3]
TRIP_TIMES_JSON = ROOT_DIR / "data" / "raw" / "msrtc-trip-times.json"

_TRIP_TIMES_CACHE: Optional[Dict[str, list]] = None


def _get_trip_times() -> Dict[str, list]:
    global _TRIP_TIMES_CACHE
    if _TRIP_TIMES_CACHE is None:
        if TRIP_TIMES_JSON.exists():
            _TRIP_TIMES_CACHE = json.loads(TRIP_TIMES_JSON.read_text(encoding="utf-8"))
        else:
            _TRIP_TIMES_CACHE = {}
    return _TRIP_TIMES_CACHE


def predict_trip_etas(trip_id: str) -> Optional[Dict[str, Any]]:
    with db_service.get_conn() as conn:
        trip = conn.execute("SELECT trip_id, route_id FROM trips WHERE trip_id = ?", (trip_id,)).fetchone()
        if not trip:
            return None
        rows = conn.execute(
            """
            SELECT st.stop_sequence, st.stop_id, s.stop_name, s.lat, s.lon, st.arrival_time, st.departure_time
            FROM stop_times st
            JOIN stops s ON s.stop_id = st.stop_id
            WHERE st.trip_id = ?
            ORDER BY st.stop_sequence ASC
            """,
            (trip_id,),
        ).fetchall()

    stops = [dict(r) for r in rows]
    live = telemetry_store.get_trip_position(trip_id)
    nearest_seq: Optional[int] = None
    if live and stops:
        nearest = min(stops, key=lambda s: haversine_km(live["lat"], live["lon"], s["lat"], s["lon"]))
        nearest_seq = nearest["stop_sequence"]

    tt_segments = _get_trip_times().get(trip["route_id"], [])
    out_stops: List[Dict[str, Any]] = []
    for idx, s in enumerate(stops):
        seg_info = tt_segments[idx - 1] if (idx > 0 and idx - 1 < len(tt_segments)) else None
        out_stops.append({
            "stop_sequence": s["stop_sequence"],
            "stop_id": s["stop_id"],
            "stop_name": s["stop_name"],
            "scheduled_arrival": s["arrival_time"],
            "scheduled_departure": s["departure_time"],
            "historical_sample_size": seg_info.get("sample_size", 0) if isinstance(seg_info, dict) else 0,
            "is_live_nearest": (s["stop_sequence"] == nearest_seq),
            "source": "crowdsourced_live" if live else "scheduled",
        })

    return {
        "trip_id": trip_id,
        "route_id": trip["route_id"],
        "live_position": live,
        "stops": out_stops,
    }
