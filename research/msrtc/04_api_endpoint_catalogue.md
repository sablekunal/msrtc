# MSRTC API Endpoint Catalogue

**Base Host:** `https://mobileapi.msrtcvtspis.com`  
**Verification Date:** `2026-12-03`  
**Auth Requirement:** All 6 endpoints require `X-API-Key` (mobile Integrity Token). Unauthenticated probes returned `HTTP 403 Forbidden`.

---

## Endpoint Summary

| # | Name | Method | Path | Parameters / Body | Discovery Source | Live Probe (No Auth) |
| :- | :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | `stop_search` | `GET` | `/stop/getMatchingStops/{query}` | Path: `query` (min 3 chars) | `msrtc-gtfs/scrape_stops.py` | `403 Forbidden` |
| 2 | `nearby_stops` | `POST` | `/stop/getNearbyStops` | JSON: `requestId`, `location`, `searchDistance` | `msrtc-gtfs/scrape_stops.py` | `403 Forbidden` |
| 3 | `current_trip_status_at_stop` | `POST` | `/app/travel/getCurrentTripStatusAtStop.json` | JSON: `stopId` | `msrtc-gtfs/scrape_routes.py` | `403 Forbidden` |
| 4 | `stops_by_route` | `POST` | `/stop/getStopByRoute` | JSON: `routeCode` | `msrtc-gtfs/scrape_routes.py` | `403 Forbidden` |
| 5 | `suggest_trips_between_stops` | `POST` | `/trip/suggestTripsBetweenStopsV2` | JSON: `startStopId`, `endStopId` | `msrtc-gtfs/scrape_routes.py` | `403 Forbidden` |
| 6 | `path_by_route` | `POST` | `/path/getPathByRoute` | JSON: `routeCode` | `msrtc-gtfs/scrape_shapes.py` | `403 Forbidden` |

---

## Known Behavioral Constraints (from `croyla/msrtc-gtfs` source code)

- **`/stop/getMatchingStops/{query}`:** Substring match (not prefix-only). Queries `< 3` chars are rejected/ignored. Hard-capped at **20 results**; `?limit=100` and `?page=2` are silently ignored.
- **`/stop/getNearbyStops`:** Latency scales steeply with `searchDistance` (`15000m` timed out >30s; `5000m` ~11.5s; `500–2000m` 2–5s).
- **`/app/travel/getCurrentTripStatusAtStop.json` & `/trip/suggestTripsBetweenStopsV2`:** Only return trips **~24 hours forward** from query time; no bulk historical schedule export.
- **`/path/getPathByRoute`:** Returns road-following lat/lng points tagged with `linkSequence` and `pointSequence` (e.g., 9 stops → 1,519 points).
