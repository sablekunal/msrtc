# MSRTC Maharashtra — Research & Intelligence Deliverables (`research/msrtc/`)

This directory contains the evidence-based technical research foundation for **MahaTransit**, a separate Maharashtra-wide public transit platform reusing appropriate components from **ResQRoute**.

> **Research Integrity:** Every finding distinguishes verified facts from assumptions. No API endpoints or JSON responses were fabricated; ResQRoute was audited read-only without modification.

---

## Deliverable Index

| File | Description |
| :--- | :--- |
| `01_ecosystem_inventory.md` | Official & unofficial MSRTC websites, Android apps, VTS-PIS & GIS hosts |
| `02_website_reverse_engineering.md` | Live HTTP/HTML stack analysis of `msrtc.maharashtra.gov.in` (ASP.NET) & `npublic.msrtcors.com` (JSF/PrimeFaces 12) |
| `03_android_app_analysis.md` | Official app inventory (`com.app.commuter`, `com.itms_consumer.msrtc.msrtc`) & APK next steps |
| `04_api_endpoint_catalogue.md` | 6 discovered `mobileapi.msrtcvtspis.com` endpoints & behavioral limits |
| `05_api_request_response_examples.md` | Verified HTTP 403 responses & documented request contracts |
| `06_transport_data_inventory.md` | Availability matrix across divisions, depots, stops, routes, trips, fares, GPS |
| `07_gps_vts_pis_investigation.md` | Rosmerta VTS-PIS findings, access gates, and non-faked ETA fallback tree |
| `08_dataset_completeness_report.md` | Quantitative audit of `croyla/msrtc-gtfs` (43,329 stops, 19,766 routes, 45,913 trips) |
| `09_database_schema.sql` | Normalized PostgreSQL + PostGIS schema with `pg_trgm` & GTFS-RT tables |
| `10_gtfs_mapping.md` | GTFS Schedule & GTFS-Realtime field mapping |
| `11_rural_transport_requirements.md` | Bilingual EN/MR stops, *phata* transfers, low-frequency & offline requirements |
| `12_resqroute_reuse_analysis.md` | Component-by-component A/B/C/D classification of `Parshv-sudo/ResqRoute` |
| `13_system_architecture.md` | Target `MahaTransit/` architecture (React + FastAPI + PostGIS + C++17 RAPTOR/CSA) |
| `14_authorization_and_access_requirements.md` | Legal/compliance boundaries & official MSRTC data-sharing path |
| `15_implementation_roadmap.md` | 5-milestone phased build plan |
| `api_endpoints.csv` | Machine-readable endpoint catalogue |
| `data_inventory.csv` | Machine-readable data availability matrix |
| `endpoint_test_results.csv` | Live probe log (`2026-12-03`) |
| `known_api_hosts.csv` | Verified host & ownership table |

---

## Executive Summary of Key Findings

1. **API Access:** All 6 endpoints on `https://mobileapi.msrtcvtspis.com` are live and enforce `X-API-Key` authentication (returning `HTTP 403 Forbidden` without it).
2. **Dataset Completeness:** `croyla/msrtc-gtfs` provides a strong seed (`43,329` stops, `19,766` routes, `19,213` shapes), but has **zero Saturday trips**, **only 13 Friday trips**, `22.50%` unobserved stop-to-stop segment durations, and `2,839` route stops missing from `msrtc-stops.geojson`.
3. **Website Stacks & Cross-System Stop Mapping:** `msrtc.maharashtra.gov.in` runs ASP.NET WebForms (`Bus-Stands-Depots.aspx` exposes 857 rows, `Divisional_Offices.aspx` exposes 32 rows) and links to `npublic.msrtcors.com` (JSF + PrimeFaces 12) and `msrtc.indiagis.org` (JSP/Struts). Live PrimeFaces autocomplete tests on `npublic.msrtcors.com` (`200 OK` for English & Marathi) revealed that the reservation portal and VTS-PIS mobile API use **different numeric `stop_id`s** (e.g., Swargate `8934` vs. `87079`) but share the same **`stop_code`** (`SWR`). `msrtcbooking.com` does not resolve via DNS.
4. **Live GPS:** Real-time AIS-140 GPS feeds are gated behind Rosmerta/MSRTC VTS-PIS authorization; MahaTransit must launch with scheduled + historical-median ETAs and add live GPS only via official partnership.
5. **ResQRoute Reuse:** Reuse ResQRoute's `Dockerfile`, `render.yaml`, FastAPI bootstrap, `engine_service.py` C++ subprocess IPC, and `maplibre-gl` React stack; rebuild the C++ routing engine around **RAPTOR** and **CSA** for timetable-based multi-transfer transit.
