# ResQRoute Reuse Analysis for MahaTransit

**Audited Repository:** [https://github.com/Parshv-sudo/ResqRoute](https://github.com/Parshv-sudo/ResqRoute) (read-only audit; zero files modified).

---

## 1. Component Classification Matrix

| Component | Path in ResQRoute | Classification | Rationale & Adaptation Notes |
| :--- | :--- | :--- | :--- |
| **Container & Deploy** | `Dockerfile`, `render.yaml` | **A. Reuse without major changes** | 3-stage `node:20-alpine` + `gcc:13-bookworm` + `python:3.12-slim` build with `uvicorn` & SPA serving fits MahaTransit directly. |
| **FastAPI Bootstrap** | `backend/app/main.py` | **A. Reuse without major changes** | Clean lifespan, CORS, SPA static mount (`RESQROUTE_SERVE_FRONTEND=1`), and `/api/health` structure. |
| **C++ Subprocess IPC** | `backend/app/services/engine_service.py` | **A. Reuse without major changes** | Secure `stdin`/`stdout` JSON IPC (`_invoke_engine`), strict timeouts, and `502`/`503`/`504` error mapping. |
| **Frontend Stack & HTTP Client** | `frontend/package.json`, `frontend/src/services/api.ts`, `StatCard.tsx` | **A. Reuse without major changes** | React 18, TypeScript 5.4, Vite 5.2, Tailwind 3.4, `maplibre-gl`, `recharts`, `gsap`, and typed `ApiError` fetch wrapper. |
| **JSON Schema Contracts** | `contracts/*.schema.json`, `backend/app/schemas/models.py`, `frontend/src/types/contracts.ts` | **B. Reuse with modifications** | Keep contract-first pattern; extend for stops, routes, trips, departure/arrival times, transfers, and multi-leg itineraries. |
| **Map & SVG Renderers** | `frontend/src/components/PuneMap3D.tsx`, `CityGraphSVG.tsx` | **B. Reuse with modifications** | Reuse `maplibre-gl` GeoJSON layers and SVG zoom/pan; adapt for bus stops, route polylines, transfer legs, and live bus markers. |
| **App Shell & Context** | `frontend/src/components/Layout.tsx`, `context/ResQContext.tsx` | **B. Reuse with modifications** | Replace emergency/hospital state with origin/destination stops, departure time, max transfers, and journey results. |
| **Benchmarking Pipeline** | `backend/app/routes/benchmark.py`, `AlgorithmComparisonPage.tsx`, `BenchmarkAnalyticsPage.tsx` | **B. Reuse with modifications** | Reuse CSV/JSON benchmark runner & Recharts views for RAPTOR vs. CSA vs. Time-Dependent Dijkstra. |
| **C++ Engine Harness** | `algorithm-engine/CMakeLists.txt`, `include/Metrics.hpp`, `src/main.cpp` | **B. Reuse with modifications** | Keep C++17 + `nlohmann/json` CLI harness; update I/O structs to emit transit journey legs. |
| **Road Graph & Algorithms** | `algorithm-engine/include/Graph.hpp`, `src/Graph.cpp`, `Dijkstra.cpp`, `AStar.cpp` | **C. Rebuild specifically for transit** | Static scalar edge weights cannot model scheduled departures, waiting times, or transfer counts. |
| **Network Data & State** | `backend/app/services/graph_service.py`, `pune_network.json`, `traffic_state.py` | **C. Rebuild specifically for transit** | Replace synthetic/Pune road graphs and congestion multipliers with PostgreSQL/PostGIS GTFS loaders and trip delay/cancellation state. |
| **Journey Planner UI** | `frontend/src/pages/CityNetworkPage.tsx`, `OverviewPage.tsx` | **C. Rebuild specifically for transit** | Build passenger-facing stop autocomplete (EN/MR), timetable search, transfer-aware itinerary cards, and live ETA views. |
| **Emergency Dispatch** | `algorithm-engine/src/Dispatch.cpp`, `routes/dispatch.py`, `FleetDispatchPage.tsx` | **D. Do not reuse** | Multi-ambulance Bitmask DP assignment is specific to emergency response. |
| **Emergency Road Services** | `pune_service.py` (hospitals/TomTom), `country_service.py` (OSRM), `CountryRoutePage.tsx` | **D. Do not reuse** | Car/ambulance road routing and hospital ranking do not apply to scheduled public transit. |
| **Legacy Graph Algos** | `algorithm-engine/src/FloydWarshall.cpp`, `DStarLite.cpp` | **D. Do not reuse** | `O(V³)` all-pairs DP and backward road replanning are unsuitable for statewide timetable routing. |

---

## 2. Emergency Road Routing vs. Public Transit Journey Planning

| Dimension | ResQRoute (Road Routing) | MahaTransit (Public Transit) |
| :--- | :--- | :--- |
| **Network Model** | Static/dynamic directed graph $G=(V,E)$ with scalar edge weights (`travel_time_min * congestion_multiplier`). | **Timetable network**: stops, routes, trips, scheduled stop-times $(t_{\text{arr}}, t_{\text{dep}})$, and walking footpaths. |
| **Time Dependency** | Departure time does not constrain edge traversal. | **Strictly time-dependent**: boarding requires $t_{\text{dep}} \ge t_{\text{arr}} + \text{transfer\_buffer}$. |
| **Optimization** | Single criterion (minimum travel time or minimum hops). | **Multi-criteria (Pareto-optimal)**: earliest arrival time **and** minimum transfers. |
| **Transfers** | Zero-cost road intersections. | Walking between stops + minimum interchange buffer + waiting for next scheduled bus. |

---

## 3. Recommended Transit Routing Algorithms (C++17)

1. **RAPTOR (Round-Based Public Transit Routing)** *(Primary)*: Operates directly on route/stop-time arrays without a time-expanded graph; each round $k$ computes Pareto-optimal earliest arrivals with at most $k$ trips ($k-1$ transfers). Ideal for statewide MSRTC + city transit.
2. **CSA (Connection Scan Algorithm)**: Scans a flat departure-sorted array of elementary connections; cache-friendly and fast for earliest-arrival queries and benchmarking.
3. **Time-Dependent Dijkstra**: Adapts `Dijkstra.cpp` with time-dependent wait+ride edge evaluation as a baseline comparison algorithm.
4. **Transfer-Aware / McRAPTOR**: Extends RAPTOR with configurable minimum transfer buffers, walking footpaths (`transfers.txt`), and rural headway penalties.
