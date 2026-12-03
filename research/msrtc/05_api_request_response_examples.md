# MSRTC API Request & Response Examples

> **Research Quality Notice:** Per project rules, no response JSON is fabricated. Below are the exact request contracts documented in `croyla/msrtc-gtfs` and the **actual observed HTTP 403 responses** from our live unauthenticated verification on `2026-12-03`.

---

## 1. Live Unauthenticated Probe Result (All 6 Endpoints)

Every request sent to `https://mobileapi.msrtcvtspis.com` without `X-API-Key` returned:

```json
{
    "status": 403,
    "error": "Forbidden",
    "message": "Access forbidden."
}
```

---

## 2. Documented Request Contracts (`croyla/msrtc-gtfs`)

### A. `GET /stop/getMatchingStops/{query}`
- **Headers:** `Accept: */*`, `X-API-Key: <MSRTC_API_KEY>`
- **Example:** `GET https://mobileapi.msrtcvtspis.com/stop/getMatchingStops/pun`

### B. `POST /stop/getNearbyStops`
- **Headers:** `Accept: */*`, `Content-Type: application/json`, `X-API-Key: <MSRTC_API_KEY>`
- **Request Body:**
```json
{
  "requestId": "scrape_stops",
  "location": {
    "latitude": 18.5204,
    "longitude": 73.8567
  },
  "searchDistance": 5000
}
```

### C. `POST /app/travel/getCurrentTripStatusAtStop.json`
- **Request Body:**
```json
{
  "stopId": 87079
}
```
- **Known Response Fields (from `scrape_trip_times.py`):** `data[].tripCode`, `data[].arrivalTime`

### D. `POST /stop/getStopByRoute`
- **Request Body:**
```json
{
  "routeCode": "72721"
}
```
- **Known Response Fields (from `scrape_routes.py`):** Ordered stop list with `stopSequence`.

### E. `POST /trip/suggestTripsBetweenStopsV2`
- **Request Body:**
```json
{
  "startStopId": 87079,
  "endStopId": 21565
}
```

### F. `POST /path/getPathByRoute`
- **Request Body:**
```json
{
  "routeCode": "72721"
}
```
- **Known Response Fields (from `scrape_shapes.py`):** `count`, list of points with `linkSequence`, `pointSequence`, `lat`, `lng`.
