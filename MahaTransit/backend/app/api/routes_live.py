from typing import Any, Dict, List, Optional
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from app.predictions.eta_predictor import predict_trip_etas
from app.services.live_telemetry import telemetry_store

router = APIRouter(prefix="/api", tags=["live"])


class LivePingIn(BaseModel):
    trip_id: str = Field(..., min_length=1, max_length=64)
    lat: float = Field(..., ge=14.0, le=24.0, description="Latitude within Maharashtra region")
    lon: float = Field(..., ge=71.0, le=83.0, description="Longitude within Maharashtra region")
    bearing: Optional[float] = Field(default=None, ge=0.0, le=360.0)
    speed_kmh: Optional[float] = Field(default=None, ge=0.0, le=140.0)
    rider_session_id: str = Field(default="anonymous", max_length=64)


@router.post("/live/ping")
def submit_live_ping(ping: LivePingIn) -> Dict[str, Any]:
    rec = telemetry_store.record_ping(
        trip_id=ping.trip_id,
        lat=ping.lat,
        lon=ping.lon,
        bearing=ping.bearing,
        speed_kmh=ping.speed_kmh,
        rider_session_id=ping.rider_session_id,
    )
    return {
        "accepted": True,
        "trip_id": rec.trip_id,
        "source": "crowdsourced_live",
        "ttl_seconds": 120,
    }


@router.get("/live/trip/{trip_id}")
def get_live_trip(trip_id: str) -> Dict[str, Any]:
    pos = telemetry_store.get_trip_position(trip_id)
    if not pos:
        return {"active": False, "trip_id": trip_id, "position": None}
    return {"active": True, "trip_id": trip_id, "position": pos}


@router.get("/live/active")
def list_active_live_trips() -> List[Dict[str, Any]]:
    return telemetry_store.list_active()


@router.get("/trips/{trip_id}/eta")
def get_trip_eta(trip_id: str) -> Dict[str, Any]:
    res = predict_trip_etas(trip_id)
    if not res:
        raise HTTPException(status_code=404, detail="Trip not found")
    return res
