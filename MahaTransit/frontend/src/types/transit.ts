export interface Stop {
  stop_id: string
  stop_code?: string | null
  stop_name: string
  stop_name_mr?: string | null
  stop_desc?: string | null
  location_type?: string | null
  is_terminal: boolean
  is_junction: boolean
  lat: number
  lon: number
}

export interface RouteDetail {
  route_id: string
  route_long_name?: string | null
  stops: Array<{
    stop_id: string
    stop_name: string
    stop_name_mr?: string | null
    lat: number
    lon: number
    stop_sequence: number
  }>
  shape: [number, number][]
}

export interface JourneyLeg {
  mode: 'BUS' | 'WALK'
  trip_id: string
  route_id: string
  route_name?: string | null
  from_stop_id: string
  from_stop_name?: string | null
  to_stop_id: string
  to_stop_name?: string | null
  dep_time: string
  arr_time: string
  source: 'scheduled' | 'estimated' | 'live_gps'
}

export interface JourneyPlanResponse {
  found: boolean
  algorithm: string
  arrival_time?: string | null
  total_duration_min?: number | null
  transfers: number
  compute_ms: number
  legs: JourneyLeg[]
  provenance_note: string
}

export interface LiveTripPosition {
  trip_id: string
  lat: number
  lon: number
  bearing?: number | null
  speed_kmh?: number | null
  age_seconds: number
  source: 'crowdsourced_live'
}

