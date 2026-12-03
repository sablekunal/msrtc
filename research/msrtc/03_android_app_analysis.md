# MSRTC Android Application Analysis

**Status:** Static & store-level intelligence verified via public sources and `croyla/msrtc-gtfs` documentation. Full binary decompilation (JADX/MobSF) and live emulator traffic capture were **not** performed here because no authorized APK binary or Android emulator session was provided in this environment.

---

## 1. Official Application Inventory

| Attribute | MSRTC Aapli ST (Live Tracking & PIS) | MSRTC Bus Reservation (Ticketing) |
| :--- | :--- | :--- |
| **App Name** | **MSRTC Aapli ST (आपली एसटी)** *(formerly MSRTC Commuter App)* | **MSRTC Bus Reservation** |
| **Package Name** | `com.app.commuter` | `com.itms_consumer.msrtc.msrtc` |
| **Publisher / Vendor** | MSRTC / **Rosmerta Autotech Ltd.** | MSRTC / **Ebix Inc.** (ITMS) |
| **Support Contact** | `msrtcvtspis@gmail.com` | Official MSRTC reservation support |
| **Primary Purpose** | Live bus tracking, ETA/ETD, stop search, nearby stops, route timetables | Online ticket booking, seat selection, cancellation |
| **Backend Host** | `https://mobileapi.msrtcvtspis.com` | `npublic.msrtcors.com` / ITMS reservation backend |

---

## 2. Known Network & Authentication Architecture (Verified via `msrtc-gtfs`)

1. **API Key / Integrity Token (`X-API-Key`):**
   - `msrtc-gtfs/README.md` and `scrape_stops.py` document that `mobileapi.msrtcvtspis.com` requires an `X-API-Key` header containing the mobile app's "Integrity Token".
   - Live unauthenticated probe (2026-12-03) confirmed all 6 known endpoints return `HTTP 403 Forbidden` (`{"status": 403, "error": "Forbidden", "message": "Access forbidden."}`) without a valid `X-API-Key`.
2. **Session Headers (Booking vs. Search):**
   - `scrape_stops.py` notes that app traffic also includes `Cookie`, `X-XSRF-TOKEN`, and `sessionToken` headers, which are **not** required for stop/route/trip search endpoints (likely used for authenticated/booking flows).
3. **Observed Mobile API Endpoints Used by App Workflows:**
   - **Stop Autocomplete:** `GET /stop/getMatchingStops/{query}` (min 3 chars, capped at 20 results)
   - **Nearby Stops:** `POST /stop/getNearbyStops` (`requestId`, `location: {latitude, longitude}`, `searchDistance`)
   - **Stop Timetable / Live Status:** `POST /app/travel/getCurrentTripStatusAtStop.json` (`stopId`)
   - **Route Stop Sequence:** `POST /stop/getStopByRoute` (`routeCode`)
   - **Trip Suggestions:** `POST /trip/suggestTripsBetweenStopsV2` (`startStopId`, `endStopId`)
   - **Route Polyline:** `POST /path/getPathByRoute` (`routeCode`)

---

## 3. Limitations & Next Steps for Authorized APK Inspection

- **Not Performed:** APK download from third-party mirrors was avoided per Research Quality Rules.
- **To Complete Full Reverse Engineering:** Obtain an authorized test APK / Play Store build in an Android Studio Emulator with `adb` and `jadx` to:
  1. Inspect `AndroidManifest.xml` (permissions, exported activities, network security config).
  2. Verify whether certificate pinning or Play Integrity / device attestation is enforced on live GPS tracking endpoints.
  3. Identify the exact live vehicle-tracking endpoint (if separate from `getCurrentTripStatusAtStop.json`) and its refresh interval.
