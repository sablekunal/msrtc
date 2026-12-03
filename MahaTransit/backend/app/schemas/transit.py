from typing import List, Literal, Optional
from pydantic import BaseModel, Field


class StopOut(BaseModel):
    stop_id: str
    stop_code: Optional[str] = None
    stop_name: str
    stop_name_mr: Optional[str] = None
    stop_desc: Optional[str] = None
    location_type: Optional[str] = None
    is_terminal: bool = False
    is_junction: bool = False
    lat: float
    lon: float


class DepartureOut(BaseModel):
    trip_id: str
    route_id: str
    route_long_name: Optional[str] = None
    departure_time: str
    arrival_time: str
    stop_sequence: int
    source: Literal["scheduled", "estimated", "live_gps"] = "scheduled"


class RouteStopOut(BaseModel):
    stop_id: str
    stop_name: str
    stop_name_mr: Optional[str] = None
    lat: float
    lon: float
    stop_sequence: int


class RouteDetailOut(BaseModel):
    route_id: str
    route_long_name: Optional[str] = None
    stops: List[RouteStopOut]
    shape: List[List[float]] = Field(default_factory=list, description="List of [lon, lat] points")


class JourneyPlanRequest(BaseModel):
    origin_stop_id: str
    destination_stop_id: str
    departure_time: str = Field(default="08:00:00", pattern=r"^\d{2}:\d{2}(:\d{2})?$")
    weekday: str = Field(default="monday")
    max_transfers: int = Field(default=2, ge=0, le=5)
    min_transfer_sec: int = Field(default=300, ge=60, le=3600)
    algorithm: Literal["raptor", "csa", "td_dijkstra"] = "raptor"


class JourneyLegOut(BaseModel):
    mode: Literal["BUS", "WALK"]
    trip_id: str = ""
    route_id: str = ""
    route_name: Optional[str] = None
    from_stop_id: str
    from_stop_name: Optional[str] = None
    to_stop_id: str
    to_stop_name: Optional[str] = None
    dep_time: str
    arr_time: str
    source: Literal["scheduled", "estimated", "live_gps"] = "scheduled"


class JourneyPlanResponse(BaseModel):
    found: bool
    algorithm: str
    arrival_time: Optional[str] = None
    total_duration_min: Optional[float] = None
    transfers: int = 0
    compute_ms: float = 0.0
    legs: List[JourneyLegOut] = Field(default_factory=list)
    provenance_note: str = "Scheduled/historical GTFS seed data (not live GPS)"
