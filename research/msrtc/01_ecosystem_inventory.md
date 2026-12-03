# MSRTC Digital Ecosystem Inventory

## 1. Platform & Ownership Matrix

| Platform | URL / Package ID | Ownership & Vendor | Type | Official Status | Public Functions | Auth / Restrictions |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **MSRTC Official Portal** | `https://msrtc.maharashtra.gov.in` | MSRTC (Govt. of Maharashtra) | Website | **Official** | Corporate info, notices, division/depot info, links to booking & tracking | Public read |
| **MSRTC Online Reservation** | `https://npublic.msrtcors.com` | MSRTC / **Ebix Inc.** | Web App | **Official** | Intercity bus search, seat layout, fares, ticket booking & cancellation | Session/WAF protected |
| **MSRTC Aapli ST** | `com.app.commuter` | MSRTC / **Rosmerta Autotech Ltd.** | Android App | **Official** | Live bus tracking, ETA/ETD, stop search, nearby stops, timetables | Play Store distribution |
| **MSRTC Bus Reservation** | `com.itms_consumer.msrtc.msrtc` | MSRTC / **Ebix Inc.** | Android App | **Official** | Mobile ticket booking & reservation | Play Store / App Store |
| **VTS-PIS Mobile API** | `https://mobileapi.msrtcvtspis.com` | MSRTC / **Rosmerta Autotech Ltd.** | REST API | **Official (Internal)** | Stop search, nearby stops, route stops, trip suggestions, shapes, trip status | `X-API-Key` required (`403` without) |
| **MSRTC Booking (3rd Party)** | `https://www.msrtcbooking.com` | Private third-party | Website | **Unofficial** | Third-party booking/info | Do **not** use as authoritative source |
| **MSRTC GIS Portal** | `https://msrtc.indiagis.org` | MSRTC / IndiaGIS | Web GIS | **Official** | GIS mapping of bus termini/stands | Linked from official portal |
| **MSRTC GTFS Project** | `https://github.com/croyla/msrtc-gtfs` | Open-source (`croyla`) | GitHub Repo | **Unofficial Seed** | Scrapers & partial GTFS (`gtfs.zip`, GeoJSON, JSONs) | Static snapshot (incomplete Fri/Sat) |

---

## 2. Key Verification Notes
- **`msrtcbooking.com` vs. `npublic.msrtcors.com`:** Verified via public sources that `msrtcbooking.com` is a third-party site, whereas `npublic.msrtcors.com` is the official MSRTC online reservation engine.
- **VTS-PIS Integration:** Rosmerta Autotech Ltd. operates the VTS-PIS backend (`msrtcvtspis.com`) and `MSRTC Aapli ST` (`com.app.commuter`), with support contact `msrtcvtspis@gmail.com`.
