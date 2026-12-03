# Authorization, Legal & Access Requirements

## 1. Current Access Boundaries (Observed 2026-12-03)

| System / Host | Access Status | Observed Gate / Restriction | Required Authorization Route |
| :--- | :--- | :--- | :--- |
| `mobileapi.msrtcvtspis.com` | **Restricted (`403 Forbidden`)** | Requires `X-API-Key` (mobile app Integrity Token) | Official API partnership / sandbox key from MSRTC & Rosmerta Autotech Ltd. |
| `msrtc.maharashtra.gov.in` | **Public Website** | Informational portal; no open developer API | Publicly readable; respect `robots.txt` and rate limits |
| `npublic.msrtcors.com` | **Public Booking Web App** | Session/form/WAF-protected reservation engine | Official ticketing/aggregator partnership with MSRTC / Ebix |
| `croyla/msrtc-gtfs` | **Open-Source Seed Dataset** | Unofficial static snapshot (incomplete Fri/Sat) | Usable as development seed; verify licensing/attribution |

---

## 2. Compliance Rules for MahaTransit

1. **No Credential Extraction or Pinning Bypass:** Do not extract, decompile, or reuse private `X-API-Key` integrity tokens, signing keys, or `sessionToken`s from the official Android APK for production backend traffic.
2. **No Automated Booking Scraping:** Do not automate seat-blocking or ticket queries against `npublic.msrtcors.com` without written MSRTC authorization.
3. **Formal Data Request:** Before launching live GPS tracking or automated daily schedule syncs, submit an official API/GTFS-RT data-sharing request to MSRTC IT / VTS-PIS (`msrtcvtspis@gmail.com` / MSRTC Central Office, Mumbai).
