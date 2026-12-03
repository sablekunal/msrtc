# MahaTransit Implementation Roadmap

Following the research-first blueprint in `chat.md`, development proceeds in 5 gated milestones:

---

## Milestone 1: Data Foundation & PostGIS Import (Weeks 1–2)
- Initialize `MahaTransit/` repository (reusing ResQRoute's `Dockerfile`, `render.yaml`, FastAPI skeleton, and `engine_service.py` IPC pattern).
- Provision PostgreSQL + PostGIS using `09_database_schema.sql`.
- Build `scripts/import_gtfs.py` and `scripts/validate_data.py` to ingest `croyla/msrtc-gtfs` (`43,329` stops, `19,766` routes, `45,913` trips, `19,213` shapes), flagging the `2,839` missing route stops, `22.50%` null segments, and Friday/Saturday schedule gaps.

## Milestone 2: C++17 Transit Routing Engine (Weeks 3–4)
- Implement GTFS binary/JSON timetable loader in `algorithm-engine/`.
- Implement **RAPTOR** (primary), **CSA**, and **Time-Dependent Dijkstra** (baseline) in C++17.
- Generate spatial transfer footpaths (`transfers.txt`, `ST_DWithin <= 200m`) and test multi-transfer rural-to-city journeys (e.g., village *phata* → taluka → Pune Swargate).

## Milestone 3: FastAPI Transit Backend & Bilingual Search (Weeks 5–6)
- Implement `GET /api/stops/search` using `pg_trgm` across `stop_name`, `stop_name_mr`, and `stop_aliases` (supporting English and Devanagari Marathi queries).
- Implement `POST /api/journey/plan` calling the C++17 RAPTOR engine via `stdin`/`stdout` JSON.
- Implement `GET /api/routes/{route_id}` and `GET /api/stops/{stop_id}/departures` with clear `scheduled` vs. `estimated` provenance tags.

## Milestone 4: Passenger Web App (Weeks 7–8)
- Adapt ResQRoute's React + Vite + Tailwind + `maplibre-gl` frontend for passenger journey planning:
  - Bilingual (English / Marathi) stop autocomplete.
  - Multi-leg itinerary cards (board stop, departure time, bus route, transfer wait, alight stop).
  - MapLibre route polyline and stop marker visualization.
- Reuse ResQRoute's Recharts benchmarking view to showcase RAPTOR vs. CSA vs. Time-Dependent Dijkstra performance.

## Milestone 5: Authorized Live VTS-PIS Integration (Pending MSRTC Approval)
- Complete authorized Android APK/emulator inspection if test credentials are granted.
- Connect official MSRTC VTS-PIS feed into GTFS-RT `VehiclePosition` and `TripUpdate` tables with 30s polling and staleness filtering.
