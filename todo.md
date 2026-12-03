# MSRTC Research & MahaTransit — Progress Tracker (`todo.md`)

**Last Updated:** 2026-12-03

---

## Phase 1–4: Ecosystem, Website, Android & API Reverse Engineering
- [x] **Phase 1: Ecosystem Inventory** — Verified official vs. unofficial platforms (`msrtc.maharashtra.gov.in`, `npublic.msrtcors.com`, `msrtc.indiagis.org`, `mobileapi.msrtcvtspis.com`, `msrtcbooking.com`) → `research/msrtc/01_ecosystem_inventory.md`, `known_api_hosts.csv`
- [x] **Phase 2: Website Reverse Engineering (HTTP/HTML/AJAX + HAR)** — Inspected `HomeE.aspx`, `Bus-Stands-Depots.aspx` (857 rows), `Divisional_Offices.aspx` (32 rows), `rough/*.har`, `npublic.msrtcors.com` PrimeFaces 12 autocomplete (EN + Marathi `पुणे`) & **live Pune→Mumbai trip search** (`389` trip rows with service code, category, fare, timings, seats without login), and `msrtc.indiagis.org` → `research/msrtc/02_website_reverse_engineering.md`
- [x] **Phase 3: Android App Inventory & Auth Analysis** — Identified `com.app.commuter` (Rosmerta) & `com.itms_consumer.msrtc.msrtc` (Ebix), documented `X-API-Key` gate → `research/msrtc/03_android_app_analysis.md`
  - [ ] *Pending Authorized Environment:* JADX/MobSF static inspection & emulator traffic capture on an authorized APK build
- [x] **Phase 4: API Endpoint Catalogue & Live Probe** — Documented 6 `mobileapi.msrtcvtspis.com` endpoints + `npublic.msrtcors.com` + `msrtc.indiagis.org`; verified `403 Forbidden` without `X-API-Key` → `research/msrtc/04_api_endpoint_catalogue.md`, `05_api_request_response_examples.md`, `api_endpoints.csv`, `endpoint_test_results.csv`

---

## Phase 5–9: Data, GPS, Schema & ResQRoute Reuse Analysis
- [x] **Phase 5: Transport Data Inventory** — Mapped availability across 14 domains → `research/msrtc/06_transport_data_inventory.md`, `data_inventory.csv`
- [x] **Phase 6: GPS / VTS-PIS Investigation** — Documented Rosmerta VTS-PIS architecture, `403` access gate, and non-faked scheduled/median ETA fallback → `research/msrtc/07_gps_vts_pis_investigation.md`
- [x] **Phase 7: `croyla/msrtc-gtfs` Dataset Completeness Audit** — Measured 43,329 stops, 19,766 routes, 45,913 trips, Friday (13) / Saturday (0) bias, 22.50% null segments, and 2,839 missing route stops → `research/msrtc/08_dataset_completeness_report.md`
- [x] **Phase 8: PostgreSQL + PostGIS Schema & GTFS Mapping** — Created normalized SQL schema (`pg_trgm`, `stop_aliases`, GTFS-RT tables) and GTFS mapping → `research/msrtc/09_database_schema.sql`, `10_gtfs_mapping.md`
- [x] **Phase 8b: Rural Transport Requirements** — Documented bilingual EN/MR stops, *phata* transfers, low-frequency lookahead, and landmark vs. boarding stop rules → `research/msrtc/11_rural_transport_requirements.md`
- [x] **Phase 9: `Parshv-sudo/ResqRoute` Read-Only Audit** — Classified all components (A/B/C/D) and specified C++17 RAPTOR/CSA transit algorithms → `research/msrtc/12_resqroute_reuse_analysis.md`

---

## Phase 10: Architecture, Authorization & Implementation Roadmap
- [x] **System Architecture** → `research/msrtc/13_system_architecture.md`
- [x] **Authorization & Compliance Requirements** → `research/msrtc/14_authorization_and_access_requirements.md`
- [x] **Phased Implementation Roadmap** → `research/msrtc/15_implementation_roadmap.md`
- [x] **Master Research README** → `research/msrtc/README.md`

- [x] **OpenAPI Collection & Extracted Official Directories** — Generated `research/msrtc/openapi_msrtc_discovered.yaml`, extracted `data/processed/divisions_raw_table.json` (31 rows), `depots_stands_raw_table.json` (774 rows), `indiagis_divisions.json`, `indiagis_regions.json`, `indiagis_workshops.json`, and verified rural search (`BARAMATI -> PUNE`, 25 trips, `ORDINARY` & `SEMI LUXURY`)

---

## Next Phase: MahaTransit Build
- [x] Review `research/msrtc/` deliverables and initialize separate `MahaTransit/` project repository
- [x] **Milestone 1:** Provisioned PostgreSQL + PostGIS schema (`MahaTransit/backend/app/database/schema.sql`), `docker-compose.yml`, `scripts/validate_data.py`, and `scripts/import_gtfs.py --sqlite` (`43,329` stops, `18,788` routes, `43,904` trips, `771,101` stop_times, `31` divisions, `773` depots/stands)
- [x] **Milestone 2:** Implemented & compiled C++ transit routing engine (`MahaTransit/algorithm-engine/`) with **RAPTOR**, **CSA**, and **Time-Dependent Dijkstra** (`mahatransit_engine.exe`)
- [x] **Milestone 3:** Implemented FastAPI backend (`MahaTransit/backend/`) with bilingual EN/MR stop search, divisions/depots, route details, C++ subprocess IPC, and `pytest` suite (`5 passed`)
- [x] **Milestone 4:** Built React + TypeScript + Tailwind + MapLibre GL passenger journey planner (`MahaTransit/frontend/`)
- [x] **Milestone 5 (Crowdsourced Live GPS & Historical ETA Fallback):** Implemented opt-in rider GPS telemetry (`POST /api/live/ping`, `GET /api/live/trip/{trip_id}`, `GET /api/live/active`, `120s` TTL), historical segment ETA predictor (`GET /api/trips/{trip_id}/eta`), and MapLibre live bus markers + `"Share Ride GPS"` UI
  - [ ] *Optional Future Upgrade:* Connect official MSRTC/Rosmerta VTS-PIS feed if an official API key/partnership is obtained later
