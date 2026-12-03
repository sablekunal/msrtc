# MSRTC Research & MahaTransit — Maharashtra Public Transit Platform

An evidence-based technical research repository and independent Maharashtra-wide public transportation journey planner (**MahaTransit**) for the **Maharashtra State Road Transport Corporation (MSRTC)** ecosystem.

> **Research-First Principle:** Every API endpoint, dataset metric, and architectural decision in this repository is backed by verified observations in [`research/msrtc/`](research/msrtc/README.md). MahaTransit is built as a standalone application reusing appropriate components from [ResQRoute](https://github.com/Parshv-sudo/ResqRoute) without modifying ResQRoute.

---

## 1. Repository Structure (What Is Where)

```text
msrtc/
├── README.md                          # This guide
├── chat.md                            # Original reverse-engineering & architecture blueprint
├── todo.md                            # Live phase & milestone progress tracker
│
├── research/msrtc/                    # Phase 1–10 Evidence-Based Research Deliverables
│   ├── README.md                      # Executive summary & index of all 20 deliverables
│   ├── 01_ecosystem_inventory.md      # Official vs. unofficial portals, apps, VTS-PIS & GIS hosts
│   ├── 02_website_reverse_engineering.md # ASP.NET, JSF/PrimeFaces 12 & IndiaGIS live findings
│   ├── 03_android_app_analysis.md     # Official Android apps (com.app.commuter, Ebix)
│   ├── 04_api_endpoint_catalogue.md   # Discovered endpoints & behavioral constraints
│   ├── 05_api_request_response_examples.md # Verified HTTP 403 probes & request schemas
│   ├── 06_transport_data_inventory.md # Data availability across 14 domains
│   ├── 07_gps_vts_pis_investigation.md# Rosmerta VTS-PIS & non-faked ETA fallback tree
│   ├── 08_dataset_completeness_report.md # Quantitative audit of croyla/msrtc-gtfs
│   ├── 09_database_schema.sql         # Normalized PostgreSQL 16 + PostGIS + pg_trgm schema
│   ├── 10_gtfs_mapping.md             # GTFS Schedule & GTFS-Realtime mapping
│   ├── 11_rural_transport_requirements.md # Bilingual EN/MR, phata transfers & rural edge cases
│   ├── 12_resqroute_reuse_analysis.md # Component A/B/C/D reuse audit of ResQRoute
│   ├── 13_system_architecture.md      # MahaTransit architecture & security boundaries
│   ├── 14_authorization_and_access_requirements.md # Legal/API authorization roadmap
│   ├── 15_implementation_roadmap.md   # 5-milestone build plan
│   ├── openapi_msrtc_discovered.yaml  # OpenAPI 3.1 spec of discovered MSRTC endpoints
│   └── *.csv                          # api_endpoints, data_inventory, endpoint_test_results, known_api_hosts
│
├── data/processed/                    # Extracted official MSRTC web/GIS directories
│   ├── divisions_raw_table.json       # 31 rows from Divisional_Offices.aspx
│   ├── depots_stands_raw_table.json   # 774 rows from Bus-Stands-Depots.aspx
│   ├── indiagis_divisions.json        # 31 official division codes & names (Admn.pop)
│   ├── indiagis_regions.json          # 6 regional offices
│   └── indiagis_workshops.json        # 3 central workshops
│
├── rough/                             # User-captured browser HAR files
│   ├── msrtc.indiagis.org.har
│   └── npublic.msrtcors.com.har
│
└── MahaTransit/                       # Standalone Application (Milestones 1–4 implemented)
    ├── Dockerfile                     # Multi-stage Node 20 + GCC 13 + Python 3.12 build
    ├── docker-compose.yml             # PostGIS 16 + MahaTransit app stack
    ├── data/
    │   ├── gtfs/gtfs.zip              # Seed GTFS feed (from croyla/msrtc-gtfs)
    │   ├── geojson/msrtc-stops.geojson# 43,329 stops (EN + Devanagari names & coords)
    │   ├── raw/                       # msrtc-routes, trips, trip-times, shapes JSONs
    │   └── processed/mahatransit.db   # Local SQLite database built by import_gtfs.py
    ├── scripts/
    │   ├── validate_data.py           # Dataset completeness & gap validator
    │   └── import_gtfs.py             # Imports GTFS + GeoJSON + directories into SQLite
    ├── algorithm-engine/              # C++17 (GCC 6.3+ compatible) Transit Routing Engine
    │   ├── include/TransitNetwork.hpp
    │   ├── include/nlohmann/json.hpp
    │   ├── src/TransitNetwork.cpp     # Stop/trip/connection graph builder
    │   ├── src/Raptor.cpp             # Round-Based Public Transit Routing (primary)
    │   ├── src/CSA.cpp                # Connection Scan Algorithm
    │   ├── src/TimeDependentDijkstra.cpp # Time-dependent baseline
    │   └── src/main.cpp               # Stateless stdin/stdout JSON CLI
    ├── backend/                       # FastAPI Backend
    │   ├── requirements.txt
    │   ├── app/main.py                # FastAPI app, CORS, /api/health, SPA static mount
    │   ├── app/api/routes_transit.py  # REST endpoints
    │   ├── app/schemas/transit.py     # Pydantic v2 request/response models
    │   ├── app/services/db_service.py # SQLite queries, polyline decoder, subgraph builder
    │   ├── app/services/engine_service.py # Secure C++ subprocess IPC
    │   ├── app/database/schema.sql    # Production PostgreSQL + PostGIS schema
    │   └── tests/test_api.py          # Pytest integration tests (4/4 passing)
    └── frontend/                      # React 18 + TypeScript + Tailwind + MapLibre GL
        ├── package.json
        ├── vite.config.ts             # Proxies /api -> http://localhost:8000
        └── src/
            ├── App.tsx                # Bilingual EN/मराठी planner & itinerary UI
            ├── components/TransitMap.tsx # MapLibre GL route polyline & stop map
            ├── services/api.ts        # Typed fetch client
            └── types/transit.ts       # TypeScript interfaces
```

---

## 2. Key Research Findings & Data Caveats

- **API Access (`mobileapi.msrtcvtspis.com`):** All 6 discovered endpoints require an `X-API-Key` (mobile app Integrity Token) and return `HTTP 403 Forbidden` without it.
- **Official Reservation Portal (`npublic.msrtcors.com`):** Runs JSF + PrimeFaces 12. Public stop autocomplete (English & Marathi `पुणे`) and trip search (`/view/secure/reservation.xhtml`) work without login and expose service categories (`AC-SHIVNERI`, `ORDINARY`, `SEMI LUXURY`), fares (`₹`), timings, and seat counts. Reservation stop IDs differ from VTS-PIS IDs (e.g., Swargate Pune is `8934` vs. `87079`), but both share `stop_code` (`SWR`).
- **Seed Dataset Completeness (`croyla/msrtc-gtfs`):**
  - `43,329` stops (`0` missing coordinates, `996` missing Marathi names, `4,480` duplicate English names).
  - `19,766` routes (`19,213` with road-following shapes), `45,913` trips, `771,101` stop times.
  - **Weekday Crawl Bias:** Friday (`13` trips) and Saturday (`0` trips) are severely under-crawled; `22.50%` of stop-to-stop segments in `msrtc-trip-times.json` are unobserved (`null`).
- **Live GPS Policy:** Real-time AIS-140 GPS feeds are gated behind MSRTC/Rosmerta VTS-PIS authorization. MahaTransit tags all current timings as `scheduled` and **never fabricates live GPS coordinates**.

---

## 3. Prerequisites

- **Python:** 3.10+ (`pip`)
- **Node.js:** 18+ (`npm`)
- **C++ Compiler:** `g++` (MinGW GCC 6.3+ on Windows or GCC 11+ on Linux/macOS)
- **Optional:** Docker & Docker Compose (for PostgreSQL 16 + PostGIS + full containerized stack)

---

## 4. How to Build & Run Locally

### Step 1: Validate & Import Data (SQLite Local DB)
```bash
cd MahaTransit
python scripts/validate_data.py
python scripts/import_gtfs.py --sqlite
```
This creates `MahaTransit/data/processed/mahatransit.db` (~43,329 stops, 18,788 routes, 43,904 trips, 771,101 stop times, 31 divisions, 773 depots/stands).

### Step 2: Compile the C++ Transit Routing Engine
**Windows (PowerShell / MinGW):**
```powershell
cd MahaTransit\algorithm-engine
g++ -std=c++14 -O2 -Wall -Wextra -Iinclude src\TransitNetwork.cpp src\Raptor.cpp src\CSA.cpp src\TimeDependentDijkstra.cpp src\main.cpp -o build\mahatransit_engine.exe
```
**Linux / macOS:**
```bash
cd MahaTransit/algorithm-engine
mkdir -p build
g++ -std=c++17 -O2 -Wall -Wextra -Iinclude src/TransitNetwork.cpp src/Raptor.cpp src/CSA.cpp src/TimeDependentDijkstra.cpp src/main.cpp -o build/mahatransit_engine
```

### Step 3: Install & Run the FastAPI Backend
```bash
cd MahaTransit/backend
pip install -r requirements.txt

# Run automated tests
pytest -v tests/test_api.py

# Start API server on http://localhost:8000
uvicorn app.main:app --reload --port 8000
```

### Step 4: Install & Run the React + MapLibre Frontend
```bash
cd MahaTransit/frontend
npm install
npm run dev
```
Open **http://localhost:5173** in your browser. Vite proxies `/api/*` requests to `http://localhost:8000`.

To build production static assets (`dist/`):
```bash
npm run build
```

### Option B: Run Everything with Docker Compose (PostGIS + App)
```bash
cd MahaTransit
docker compose up --build
```
The full stack (PostGIS 16 + FastAPI + C++17 engine + built React SPA) will be available at **http://localhost:8000**.

---

## 5. Backend API Reference

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Health check & SQLite DB readiness |
| `GET` | `/api/stops/search?q=Swargate` | Bilingual English / Devanagari Marathi stop autocomplete |
| `GET` | `/api/stops/nearby?lat=18.50&lon=73.85&radius_km=5` | Stops within radius (km) |
| `GET` | `/api/stops/{stop_id}/departures` | Scheduled departures from a stop |
| `GET` | `/api/routes/{route_id}` | Ordered stops and decoded `[lon, lat]` route polyline |
| `GET` | `/api/divisions` | Official 31 MSRTC divisions |
| `GET` | `/api/depots?q=Pune` | Official MSRTC bus stands & depots with STD/phone |
| `POST` | `/api/journey/plan` | Multi-transfer journey planning (`raptor`, `csa`, or `td_dijkstra`) |
| `POST` | `/api/live/ping` | Submit opt-in crowdsourced rider GPS ping (`120s` TTL, `crowdsourced_live`) |
| `GET` | `/api/live/trip/{trip_id}` | Latest fresh crowdsourced GPS position for a trip |
| `GET` | `/api/live/active` | List all active crowdsourced trips for live map display |
| `GET` | `/api/trips/{trip_id}/eta` | Stop-by-stop schedule + historical sample & live-nearest stop ETA |

Example `POST /api/journey/plan` payload:
```json
{
  "origin_stop_id": "87079",
  "destination_stop_id": "21565",
  "departure_time": "06:00:00",
  "weekday": "monday",
  "max_transfers": 2,
  "algorithm": "raptor"
}
```

---

## 6. Roadmap & Compliance

See [`todo.md`](todo.md) and [`research/msrtc/14_authorization_and_access_requirements.md`](research/msrtc/14_authorization_and_access_requirements.md):
- **Milestones 1–4:** Completed (Data pipeline, C++ RAPTOR/CSA engine, FastAPI backend, React/MapLibre frontend).
- **Milestone 5 (Pending Official Authorization):** Formal MSRTC / Rosmerta VTS-PIS API partnership to ingest live AIS-140 GPS (`VehiclePosition` / `TripUpdate`). Do not extract private APK tokens or scrape booking flows without authorization.
