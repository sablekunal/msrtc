import type {
  Departure,
  Depot,
  JourneyPlanResponse,
  LiveTripPosition,
  RouteDetail,
  Stop,
  TripEtaResponse,
} from '../types/transit'

const API_BASE = import.meta.env.VITE_API_URL || ''

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${url}`, init)
  if (!res.ok) {
    const text = await res.text()
    throw new Error(`HTTP ${res.status}: ${text}`)
  }
  return res.json() as Promise<T>
}

export const transitApi = {
  searchStops: (q: string) =>
    requestJson<Stop[]>(`/api/stops/search?q=${encodeURIComponent(q)}&limit=15`),
  getNearbyStops: (lat: number, lon: number, radiusKm = 5) =>
    requestJson<Stop[]>(`/api/stops/nearby?lat=${lat}&lon=${lon}&radius_km=${radiusKm}`),
  getStopDepartures: (stopId: string) =>
    requestJson<Departure[]>(`/api/stops/${encodeURIComponent(stopId)}/departures?limit=30`),
  getRoute: (routeId: string) =>
    requestJson<RouteDetail>(`/api/routes/${encodeURIComponent(routeId)}`),
  getTripEta: (tripId: string) =>
    requestJson<TripEtaResponse>(`/api/trips/${encodeURIComponent(tripId)}/eta`),
  getDepots: (q = '') =>
    requestJson<Depot[]>(`/api/depots?q=${encodeURIComponent(q)}`),
  planJourney: (body: {
    origin_stop_id: string
    destination_stop_id: string
    departure_time: string
    weekday: string
    max_transfers: number
    algorithm: 'raptor' | 'csa' | 'td_dijkstra'
  }) =>
    requestJson<JourneyPlanResponse>('/api/journey/plan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
  sendLivePing: (body: { trip_id: string; lat: number; lon: number; speed_kmh?: number }) =>
    requestJson<{ accepted: boolean; trip_id: string; source: string }>('/api/live/ping', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
  getActiveLiveTrips: () => requestJson<LiveTripPosition[]>('/api/live/active'),
}
