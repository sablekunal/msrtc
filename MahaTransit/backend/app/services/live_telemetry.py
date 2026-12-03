import math
import threading
import time
from dataclasses import dataclass
from typing import Dict, List, Optional

TTL_SECONDS = 120.0


@dataclass
class LivePing:
    trip_id: str
    lat: float
    lon: float
    bearing: Optional[float]
    speed_kmh: Optional[float]
    recorded_at: float
    rider_session_id: str


class LiveTelemetryStore:
    """Thread-safe store for opt-in crowdsourced rider GPS pings with 120s TTL."""

    def __init__(self, ttl_sec: float = TTL_SECONDS) -> None:
        self._ttl = ttl_sec
        self._lock = threading.RLock()
        self._pings: Dict[str, LivePing] = {}

    def record_ping(
        self,
        trip_id: str,
        lat: float,
        lon: float,
        bearing: Optional[float] = None,
        speed_kmh: Optional[float] = None,
        rider_session_id: str = "anonymous",
    ) -> LivePing:
        ping = LivePing(
            trip_id=trip_id,
            lat=lat,
            lon=lon,
            bearing=bearing,
            speed_kmh=speed_kmh,
            recorded_at=time.time(),
            rider_session_id=rider_session_id,
        )
        with self._lock:
            self._pings[trip_id] = ping
        return ping

    def get_trip_position(self, trip_id: str) -> Optional[dict]:
        now = time.time()
        with self._lock:
            ping = self._pings.get(trip_id)
            if not ping:
                return None
            age = now - ping.recorded_at
            if age > self._ttl:
                del self._pings[trip_id]
                return None
            return {
                "trip_id": ping.trip_id,
                "lat": ping.lat,
                "lon": ping.lon,
                "bearing": ping.bearing,
                "speed_kmh": ping.speed_kmh,
                "age_seconds": round(age, 1),
                "source": "crowdsourced_live",
            }

    def list_active(self) -> List[dict]:
        now = time.time()
        active: List[dict] = []
        with self._lock:
            expired = [tid for tid, p in self._pings.items() if (now - p.recorded_at) > self._ttl]
            for tid in expired:
                del self._pings[tid]
            for p in self._pings.values():
                active.append({
                    "trip_id": p.trip_id,
                    "lat": p.lat,
                    "lon": p.lon,
                    "bearing": p.bearing,
                    "speed_kmh": p.speed_kmh,
                    "age_seconds": round(now - p.recorded_at, 1),
                    "source": "crowdsourced_live",
                })
        return active


def haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    r = 6371.0
    dlat = math.radians(lat2 - lat1)
    dlon = math.radians(lon2 - lon1)
    a = math.sin(dlat / 2) ** 2 + math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) * math.sin(dlon / 2) ** 2
    return 2 * r * math.asin(math.sqrt(a))


telemetry_store = LiveTelemetryStore()
