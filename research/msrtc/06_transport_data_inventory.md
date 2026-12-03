# MSRTC Transport Data Inventory

This inventory classifies every Maharashtra-wide transport data domain by its **actual availability** across `croyla/msrtc-gtfs`, `mobileapi.msrtcvtspis.com`, and official MSRTC web portals.

---

## Data Availability Matrix

| # | Data Domain | Availability Status | Source / Evidence | Completeness & Limitations |
| :--- | :--- | :--- | :--- | :--- |
| 1 | **Maharashtra Divisions** (~30) | **Publicly available (Web/Static)** | `msrtc.maharashtra.gov.in` | Not included in `msrtc-gtfs` |
| 2 | **MSRTC Depots** (250+) | **Publicly available (Web/Static)** | `msrtc.maharashtra.gov.in` | Not linked to `stop_id` or `trip_id` in `msrtc-gtfs` |
| 3 | **Bus Stands / Terminals** (600+) | **Available via API / Static dataset** | `msrtc-stops.geojson` (`location_type: TERMINAL`) | Present as stops; lacks depot foreign key |
| 4 | **Bus Stops (City & Village)** | **Available via API / Static dataset** | `msrtc-stops.geojson` (43,329 stops) | 2,839 route stops missing from GeoJSON; 996 missing Marathi names |
| 5 | **Route Identifiers & Names** | **Available via API / Static dataset** | `msrtc-routes.json` (19,766 routes) | `routeCode` present; human-readable names synthesized from origin–dest |
| 6 | **Route Stop Sequences** | **Available via API / Static dataset** | `POST /stop/getStopByRoute` | Complete ordered `stop_id` list per discovered route |
| 7 | **Trip Identifiers & Departures** | **Available via Authenticated API (~24h window)** | `msrtc-trips.json` (45,913 trips) | `origin departure_time` present; Friday (13) & Saturday (0) missing |
| 8 | **Intermediate Stop Arrival/Departure** | **Partially derived** | `msrtc-trip-times.json` | 22.50% (`77,718 / 345,486`) of stop-to-stop segments are `null` |
| 9 | **Service-Day & Holiday Schedules** | **Partially available** | `calendar.txt` (34 patterns) | Derived from crawl weekdays; no official holiday/festival exceptions |
| 10 | **Bus Categories** (Lalpari, Shivshahi, etc.) | **Publicly available on Booking Portal** | `npublic.msrtcors.com/view/secure/reservation.xhtml` | Verified live (`AC-SHIVNERI`, etc.) without login; missing from `msrtc-gtfs` |
| 11 | **Route Geometries (Polylines)** | **Available via API / Static dataset** | `POST /path/getPathByRoute` (`msrtc-shapes.json`) | 19,213 of 19,766 routes have shapes (553 missing) |
| 12 | **Fares** | **Publicly available on Booking Portal** | `npublic.msrtcors.com/view/secure/reservation.xhtml` | Verified live (`₹ 615.0` etc.) per trip without login; not in `msrtc-gtfs` |
| 13 | **Vehicle IDs & Live GPS Positions** | **Restricted (Official VTS-PIS Auth Required)** | `mobileapi.msrtcvtspis.com` (`403 Forbidden`) | Requires `X-API-Key` / official MSRTC/Rosmerta authorization |
| 14 | **Cancellations, Diversions & Alerts** | **Not found in GTFS / Restricted** | Official portal notices / VTS-PIS | No structured GTFS-RT Alert feed publicly accessible |
