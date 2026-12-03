# MahaTransit System Architecture

MahaTransit is a **separate repository** from ResQRoute, reusing ResQRoute's proven **React + FastAPI + C++17 subprocess** architecture while replacing road-graph routing with a **PostgreSQL/PostGIS + GTFS + RAPTOR/CSA** transit stack.

---

## 1. High-Level Data Flow

```
[Authorized MSRTC APIs / Official Feeds] ──► [Python Data Collectors (collectors/)]
[croyla/msrtc-gtfs Seed Data]           ──► [Validation & Normalization (scripts/)]
                                                       │
                                                       ▼
                                          [PostgreSQL 16 + PostGIS]
                                                       │
                                                       ▼
[React + MapLibre GL Frontend] ◄── HTTP/JSON ──► [FastAPI Backend] ◄── stdin/stdout JSON ──► [C++17 Transit Engine (RAPTOR / CSA)]
```

---

## 2. Repository Layout (`MahaTransit/`)

- `frontend/` — React 18, TypeScript, Vite, Tailwind CSS, MapLibre GL (bilingual EN/MR stop search, itinerary planner, route & live-map viewer).
- `backend/` — FastAPI, Pydantic v2, SQLAlchemy/asyncpg, PostGIS spatial queries, ETA fallback predictor, GTFS-RT consumer (when authorized), and `engine_service.py` C++ subprocess runner.
- `algorithm-engine/` — C++17 + CMake + `nlohmann/json` implementing **RAPTOR**, **CSA**, and **Time-Dependent Dijkstra** over in-memory timetable arrays loaded from GTFS/PostGIS.
- `data/` — `raw/`, `processed/`, `gtfs/`, `geojson/`, `historical/`.
- `scripts/` — `import_gtfs.py`, `validate_data.py`, `sync_transport_data.py`.
- `research/msrtc/` — This evidence-based research foundation.

---

## 3. Security & Architectural Boundaries

1. **Backend as Single Source of Truth:** The React frontend must **never** call `mobileapi.msrtcvtspis.com` or `npublic.msrtcors.com` directly from the browser or embed any API keys/tokens.
2. **Strict Separation of Scheduled vs. Live Data:** Scheduled/estimated ETAs (from `msrtc-trip-times` medians) must be tagged `source: "scheduled"` or `"estimated"`, distinct from `source: "live_gps"` (only populated when an authorized VTS-PIS feed is active).
