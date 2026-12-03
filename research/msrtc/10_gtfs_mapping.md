# GTFS Schedule & GTFS-Realtime Mapping

This document maps MSRTC transit entities (from `mobileapi.msrtcvtspis.com` and `croyla/msrtc-gtfs`) to standard **GTFS Schedule** and **GTFS-Realtime** specifications.

---

## 1. GTFS Schedule Mapping

| GTFS File | MSRTC Source / Field Mapping | Current Status in `msrtc-gtfs` | Notes & Gaps |
| :--- | :--- | :--- | :--- |
| `agency.txt` | Hardcoded MSRTC (`Maharashtra State Road Transport Corporation`, `https://msrtc.maharashtra.gov.in`, `Asia/Kolkata`) | **Present** (1 row) | Complete |
| `stops.txt` | `msrtc-stops.geojson` (`stop_id`, `stop_name`, `lat`, `lon`, `stop_code`, `stop_desc`) | **Present** (41,670 rows in `gtfs.zip`) | 2,839 route-referenced stops missing from GeoJSON |
| `translations.txt` | `stop_name_devanagari` (`mr`) + Marathi route long names | **Present** (59,304 rows) | 996 stops missing Devanagari name |
| `routes.txt` | `routeCode` → `route_id`; `route_type = 3` (Bus); `route_long_name` synthesized from origin–destination stop names | **Present** (18,789 rows) | Missing official service category (`Shivshahi`, `Ordinary`, etc.) |
| `trips.txt` | `tripCode` → `trip_id`; `route_code` → `route_id`; `service_id` from observed weekdays | **Present** (43,904 rows) | Missing Friday (13 trips) & Saturday (0 trips) |
| `stop_times.txt` | `origin departure_time` + cumulative `median_leg_sec` from `msrtc-trip-times.json` | **Present** (771,101 rows) | 22.50% of stop-to-stop segments had null durations in raw data (interpolated or dropped) |
| `calendar.txt` | Bitmask of observed `weekdays` (`monday`..`sunday`) | **Present** (34 distinct patterns) | Reflects crawl days, not official MSRTC holiday/festival calendars |
| `calendar_dates.txt` | Not available | **Missing** | Requires official holiday/cancellation feed |
| `shapes.txt` | `POST /path/getPathByRoute` (`linkSequence`, `pointSequence`, `lat`, `lng`) decoded from `msrtc-shapes.json` | **Present** (4,045,417 pts) | 553 routes lack shapes in raw JSON |
| `fare_attributes.txt` / `fare_rules.txt` | Not exposed by `msrtc-gtfs` | **Missing** | Must be sourced from official reservation/tariff tables |
| `transfers.txt` | Not exposed by MSRTC | **Missing** | Should be generated spatially (`ST_DWithin <= 200m`) for MahaTransit |

---

## 2. GTFS-Realtime Mapping (Target Architecture)

When an authorized MSRTC VTS-PIS feed is connected, live telemetry maps to three distinct GTFS-Realtime feeds:

1. **`VehiclePosition`**
   - `vehicle.id` ← Official vehicle/bus ID (never fabricated)
   - `trip.trip_id` ← Active `tripCode`
   - `position.latitude` / `position.longitude` ← AIS-140 GPS coordinates
   - `position.bearing` / `position.speed` ← Telemetry heading & speed
   - `timestamp` ← Device GPS timestamp (reject/flag stale positions > 120s)
2. **`TripUpdate`**
   - `trip.trip_id` ← `tripCode`
   - `stop_time_update[].stop_id` ← Upcoming `stop_id`
   - `stop_time_update[].arrival.time` / `delay` ← VTS-PIS predicted ETA or MahaTransit ETA fallback
3. **`Alert`**
   - `informed_entity[].route_id` / `stop_id` ← Affected route or bus stand
   - `header_text` / `description_text` ← Official MSRTC cancellations, diversions, and notices (EN + MR)
