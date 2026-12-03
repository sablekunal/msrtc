# GPS & MSRTC VTS-PIS Live Tracking Investigation

## 1. System Architecture & Vendor Identification
- **System Name:** MSRTC Vehicle Tracking System & Passenger Information System (**VTS-PIS**).
- **Technology Vendor:** **Rosmerta Autotech Ltd.** (contracted to deploy AIS-140 GPS/GSM hardware, panic buttons, station LED PIS boards, and the `MSRTC Aapli ST` mobile app `com.app.commuter`).
- **Backend Domain:** `https://mobileapi.msrtcvtspis.com` (live host; verified 2026-12-03).

---

## 2. Live Tracking Accessibility Findings

| Investigation Question | Verified Finding |
| :--- | :--- |
| **Do buses transmit GPS to MSRTC?** | **Yes** — MSRTC fleet buses (including Shivneri and state transport buses) are equipped with AIS-140 GPS/GSM units feeding the VTS-PIS command center. |
| **Is a public unauthenticated GPS feed available?** | **No** — Direct requests to `mobileapi.msrtcvtspis.com` without `X-API-Key` return `HTTP 403 Forbidden`. |
| **Is there a documented third-party GTFS-RT feed?** | **No** — No public GTFS-Realtime (`VehiclePosition`, `TripUpdate`, `Alert`) endpoint is documented by MSRTC. |
| **What does `getCurrentTripStatusAtStop.json` expose?** | According to `croyla/msrtc-gtfs`, it returns upcoming/active trips at a stop (~24h forward window) with `tripCode` and `arrivalTime`, used to infer schedules; raw vehicle lat/lon coordinates are not stored in `msrtc-gtfs`. |
| **Refresh frequency & timestamp freshness** | Target standard for GTFS-RT `VehiclePosition` is ≤30s; actual polling interval of `Aapli ST` requires authorized emulator traffic capture. |

---

## 3. GPS Research Decision Tree & Fallback Strategy

```
Official VTS-PIS GPS Feed (mobileapi.msrtcvtspis.com / Rosmerta)
  ├── [Accessible via Authorized Partnership / API Key]
  │     └── Ingest into GTFS-RT VehiclePosition & TripUpdate (reject stale >120s)
  └── [Restricted / 403 Forbidden without Official Authorization]
        ├── Action: Request official MSRTC data-sharing / sandbox access
        └── Fallback: Timetable + Historical Median Segment Travel Times
              (Display clearly as "Scheduled / Estimated Arrival" — NEVER fake GPS coordinates)
```

**Strict Rule:** MahaTransit must **never** synthesize or animate fake GPS coordinates along a route polyline and present them as live vehicle positions.
