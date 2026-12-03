from typing import Any, Dict, List
from fastapi import APIRouter, HTTPException, Query

from app.schemas.transit import (
    DepartureOut,
    JourneyLegOut,
    JourneyPlanRequest,
    JourneyPlanResponse,
    RouteDetailOut,
    StopOut,
)
from app.services import db_service, engine_service

router = APIRouter(prefix="/api", tags=["transit"])


@router.get("/stops/search", response_model=List[StopOut])
def search_stops(q: str = Query(..., min_length=2), limit: int = Query(20, ge=1, le=50)):
    return db_service.search_stops(q, limit=limit)


@router.get("/stops/nearby")
def get_nearby_stops(lat: float, lon: float, radius_km: float = Query(5.0, ge=0.5, le=25.0)):
    return db_service.nearby_stops(lat, lon, radius_km=radius_km)


@router.get("/stops/{stop_id}/departures", response_model=List[DepartureOut])
def get_stop_departures(stop_id: str, limit: int = Query(30, ge=1, le=100)):
    return db_service.get_stop_departures(stop_id, limit=limit)


@router.get("/routes/{route_id}", response_model=RouteDetailOut)
def get_route_detail(route_id: str):
    detail = db_service.get_route_detail(route_id)
    if not detail:
        raise HTTPException(status_code=404, detail="Route not found")
    return detail


@router.get("/divisions")
def list_divisions() -> List[Dict[str, Any]]:
    with db_service.get_conn() as conn:
        rows = conn.execute("SELECT division_id, division_name FROM divisions ORDER BY division_name").fetchall()
    return [dict(r) for r in rows]


@router.get("/depots")
def list_depots(q: str = Query("", max_length=60)) -> List[Dict[str, Any]]:
    with db_service.get_conn() as conn:
        if q.strip():
            rows = conn.execute(
                "SELECT depot_id, stand_name, std_code, phone FROM depots WHERE stand_name LIKE ? ORDER BY stand_name LIMIT 100",
                (f"%{q.strip()}%",),
            ).fetchall()
        else:
            rows = conn.execute("SELECT depot_id, stand_name, std_code, phone FROM depots ORDER BY stand_name LIMIT 100").fetchall()
    return [dict(r) for r in rows]


@router.post("/journey/plan", response_model=JourneyPlanResponse)
def plan_journey(req: JourneyPlanRequest):
    dep_sec = db_service.time_to_sec(req.departure_time)
    trips, route_names, stop_names = db_service.build_timetable_subgraph(
        req.origin_stop_id, req.destination_stop_id, dep_sec, req.weekday
    )
    if not trips:
        return JourneyPlanResponse(found=False, algorithm=req.algorithm)

    raw = engine_service.invoke_engine({
        "origin_stop_id": req.origin_stop_id,
        "destination_stop_id": req.destination_stop_id,
        "departure_sec": dep_sec,
        "max_transfers": req.max_transfers,
        "min_transfer_sec": req.min_transfer_sec,
        "algorithm": req.algorithm,
        "trips": trips,
        "footpaths": [],
    })

    legs = [
        JourneyLegOut(
            mode=l["mode"],
            trip_id=l["trip_id"],
            route_id=l["route_id"],
            route_name=route_names.get(l["route_id"]),
            from_stop_id=l["from_stop_id"],
            from_stop_name=stop_names.get(l["from_stop_id"]),
            to_stop_id=l["to_stop_id"],
            to_stop_name=stop_names.get(l["to_stop_id"]),
            dep_time=db_service.sec_to_time(l["dep_sec"]),
            arr_time=db_service.sec_to_time(l["arr_sec"]),
        )
        for l in raw.get("legs", [])
    ]

    found = bool(raw.get("found"))
    return JourneyPlanResponse(
        found=found,
        algorithm=raw.get("algorithm", req.algorithm),
        arrival_time=db_service.sec_to_time(raw["arrival_sec"]) if found else None,
        total_duration_min=round(raw["total_duration_sec"] / 60.0, 1) if found else None,
        transfers=raw.get("transfers", 0),
        compute_ms=raw.get("compute_ms", 0.0),
        legs=legs,
    )
