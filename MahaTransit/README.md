# MahaTransit — Maharashtra-Wide Public Transit Platform

**MahaTransit** is an independent public transportation journey planner and transit intelligence platform for Maharashtra (starting with MSRTC's statewide network of 43,000+ stops, 19,700+ routes, and 250+ depots), built on the evidence-based research in `../research/msrtc/`.

## Architecture
- **Frontend:** React 18 + TypeScript + Vite + Tailwind CSS + MapLibre GL (`frontend/`)
- **Backend:** FastAPI + Pydantic v2 + PostgreSQL/PostGIS + SQLite local fallback (`backend/`)
- **Routing Engine:** C++17 `stdin`/`stdout` JSON engine implementing **RAPTOR**, **CSA**, and **Time-Dependent Dijkstra** (`algorithm-engine/`)
- **Data Pipeline:** GTFS + GeoJSON + Official MSRTC division/depot validators & importers (`scripts/`)

## Quick Start (Local)
1. Validate & build local transit index:
   ```bash
   python scripts/validate_data.py
   python scripts/import_gtfs.py --sqlite
   ```
2. Build C++ routing engine & run backend:
   ```bash
   cd backend && pip install -r requirements.txt
   uvicorn app.main:app --reload --port 8000
   ```
3. Run frontend dev server:
   ```bash
   cd frontend && npm install && npm run dev
   ```
