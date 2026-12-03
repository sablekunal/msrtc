import type { JourneyPlanResponse, RouteDetail, Stop } from '../types/transit'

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
  getRoute: (routeId: string) =>
    requestJson<RouteDetail>(`/api/routes/${encodeURIComponent(routeId)}`),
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
}
