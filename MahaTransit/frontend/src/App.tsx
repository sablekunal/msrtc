import { useEffect, useState } from 'react'
import { transitApi } from './services/api'
import { TransitMap } from './components/TransitMap'
import type { JourneyPlanResponse, LiveTripPosition, RouteDetail, Stop } from './types/transit'

export default function App() {
  const [originQuery, setOriginQuery] = useState('')
  const [destQuery, setDestQuery] = useState('')
  const [originResults, setOriginResults] = useState<Stop[]>([])
  const [destResults, setDestResults] = useState<Stop[]>([])
  const [origin, setOrigin] = useState<Stop | null>(null)
  const [destination, setDestination] = useState<Stop | null>(null)
  const [depTime, setDepTime] = useState('06:00')
  const [weekday, setWeekday] = useState('monday')
  const [algorithm, setAlgorithm] = useState<'raptor' | 'csa' | 'td_dijkstra'>('raptor')
  const [plan, setPlan] = useState<JourneyPlanResponse | null>(null)
  const [routes, setRoutes] = useState<RouteDetail[]>([])
  const [liveTrips, setLiveTrips] = useState<LiveTripPosition[]>([])
  const [sharingTripId, setSharingTripId] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchLive = () => {
      transitApi.getActiveLiveTrips().then(setLiveTrips).catch(() => {})
    }
    fetchLive()
    const id = setInterval(fetchLive, 15000)
    return () => clearInterval(id)
  }, [])

  const handleShareRideGps = (tripId: string) => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by your browser.')
      return
    }
    setSharingTripId(tripId)
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          await transitApi.sendLivePing({
            trip_id: tripId,
            lat: pos.coords.latitude,
            lon: pos.coords.longitude,
            speed_kmh: pos.coords.speed ? Math.round(pos.coords.speed * 3.6) : undefined,
          })
          const active = await transitApi.getActiveLiveTrips()
          setLiveTrips(active)
        } catch (e) {
          setError((e as Error).message)
        }
      },
      (err) => {
        setError(`GPS permission error: ${err.message}`)
        setSharingTripId(null)
      },
      { enableHighAccuracy: true },
    )
  }

  const handleSearchStop = async (q: string, target: 'origin' | 'dest') => {
    if (target === 'origin') setOriginQuery(q)
    else setDestQuery(q)
    if (q.trim().length < 2) {
      target === 'origin' ? setOriginResults([]) : setDestResults([])
      return
    }
    try {
      const res = await transitApi.searchStops(q)
      target === 'origin' ? setOriginResults(res) : setDestResults(res)
    } catch (e) {
      setError((e as Error).message)
    }
  }

  const handlePlan = async () => {
    if (!origin || !destination) return
    setLoading(true)
    setError(null)
    try {
      const res = await transitApi.planJourney({
        origin_stop_id: origin.stop_id,
        destination_stop_id: destination.stop_id,
        departure_time: `${depTime}:00`,
        weekday,
        max_transfers: 2,
        algorithm,
      })
      setPlan(res)
      const busRouteIds = Array.from(new Set(res.legs.filter((l) => l.route_id).map((l) => l.route_id)))
      const details = await Promise.all(busRouteIds.map((rid) => transitApi.getRoute(rid)))
      setRoutes(details)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-950 text-slate-100">
      <header className="border-b border-slate-800 bg-slate-900/80 px-6 py-4 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-orange-400">MahaTransit</h1>
          <p className="text-xs text-slate-400">Maharashtra MSRTC Journey Planner · English / मराठी</p>
        </div>
        <span className="text-xs px-2.5 py-1 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
          Scheduled GTFS Seed · 43,329 Stops
        </span>
      </header>

      <main className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-4 p-4">
        <section className="lg:col-span-4 space-y-4 bg-slate-900/60 p-4 rounded-xl border border-slate-800">
          <div className="relative">
            <label className="block text-xs font-medium text-slate-400 mb-1">Origin Stop (EN / मराठी)</label>
            <input
              value={originQuery}
              onChange={(e) => handleSearchStop(e.target.value, 'origin')}
              placeholder="e.g. Swargate, Baramati, पुणे..."
              className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-sm focus:outline-none focus:border-orange-500"
            />
            {originResults.length > 0 && (
              <ul className="absolute z-20 mt-1 w-full max-h-52 overflow-auto rounded-lg bg-slate-900 border border-slate-700 shadow-xl">
                {originResults.map((s) => (
                  <li
                    key={s.stop_id}
                    onClick={() => {
                      setOrigin(s)
                      setOriginQuery(`${s.stop_name}${s.stop_name_mr ? ` (${s.stop_name_mr})` : ''}`)
                      setOriginResults([])
                    }}
                    className="px-3 py-2 text-xs hover:bg-slate-800 cursor-pointer border-b border-slate-800/60"
                  >
                    <div className="font-medium text-slate-100">{s.stop_name}</div>
                    {s.stop_name_mr && <div className="text-slate-400">{s.stop_name_mr}</div>}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="relative">
            <label className="block text-xs font-medium text-slate-400 mb-1">Destination Stop (EN / मराठी)</label>
            <input
              value={destQuery}
              onChange={(e) => handleSearchStop(e.target.value, 'dest')}
              placeholder="e.g. Mumbai, Nashik, नाशिक..."
              className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-sm focus:outline-none focus:border-orange-500"
            />
            {destResults.length > 0 && (
              <ul className="absolute z-20 mt-1 w-full max-h-52 overflow-auto rounded-lg bg-slate-900 border border-slate-700 shadow-xl">
                {destResults.map((s) => (
                  <li
                    key={s.stop_id}
                    onClick={() => {
                      setDestination(s)
                      setDestQuery(`${s.stop_name}${s.stop_name_mr ? ` (${s.stop_name_mr})` : ''}`)
                      setDestResults([])
                    }}
                    className="px-3 py-2 text-xs hover:bg-slate-800 cursor-pointer border-b border-slate-800/60"
                  >
                    <div className="font-medium text-slate-100">{s.stop_name}</div>
                    {s.stop_name_mr && <div className="text-slate-400">{s.stop_name_mr}</div>}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block text-xs text-slate-400 mb-1">Departure</label>
              <input type="time" value={depTime} onChange={(e) => setDepTime(e.target.value)} className="w-full rounded-lg bg-slate-950 border border-slate-700 px-2 py-1.5 text-xs" />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Day</label>
              <select value={weekday} onChange={(e) => setWeekday(e.target.value)} className="w-full rounded-lg bg-slate-950 border border-slate-700 px-2 py-1.5 text-xs">
                <option value="monday">Monday</option>
                <option value="tuesday">Tuesday</option>
                <option value="wednesday">Wednesday</option>
                <option value="thursday">Thursday</option>
                <option value="sunday">Sunday</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Algorithm</label>
              <select value={algorithm} onChange={(e) => setAlgorithm(e.target.value as 'raptor' | 'csa' | 'td_dijkstra')} className="w-full rounded-lg bg-slate-950 border border-slate-700 px-2 py-1.5 text-xs">
                <option value="raptor">RAPTOR</option>
                <option value="csa">CSA</option>
                <option value="td_dijkstra">TD-Dijkstra</option>
              </select>
            </div>
          </div>

          <button
            onClick={handlePlan}
            disabled={!origin || !destination || loading}
            className="w-full py-2.5 rounded-lg bg-orange-500 hover:bg-orange-400 disabled:opacity-40 font-semibold text-sm text-slate-950 transition"
          >
            {loading ? 'Planning Journey...' : 'Plan MSRTC Journey'}
          </button>

          {error && <div className="p-3 rounded-lg bg-red-950/60 border border-red-700 text-xs text-red-200">{error}</div>}

          {plan && (
            <div className="space-y-3 pt-2 border-t border-slate-800">
              {plan.found ? (
                <>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-emerald-400 font-semibold">Arrival {plan.arrival_time}</span>
                    <span className="text-slate-300">{plan.total_duration_min} min · {plan.transfers} transfer(s) · {plan.compute_ms.toFixed(2)} ms</span>
                  </div>
                  <div className="space-y-2">
                    {plan.legs.map((leg, i) => (
                      <div key={i} className="p-3 rounded-lg bg-slate-950 border border-slate-800 text-xs space-y-1">
                        <div className="flex justify-between font-semibold text-orange-300">
                          <span>{leg.mode} · Route {leg.route_id}</span>
                          <span>{leg.dep_time} → {leg.arr_time}</span>
                        </div>
                        <div className="text-slate-300">{leg.from_stop_name || leg.from_stop_id} → {leg.to_stop_name || leg.to_stop_id}</div>
                        <div className="flex items-center justify-between pt-1">
                          <span className="text-[11px] text-slate-500">Trip {leg.trip_id} · {leg.source}</span>
                          {leg.trip_id && (
                            <button
                              onClick={() => handleShareRideGps(leg.trip_id)}
                              className="px-2 py-0.5 rounded bg-sky-900/60 hover:bg-sky-800 text-sky-300 border border-sky-700/60 text-[11px]"
                            >
                              {sharingTripId === leg.trip_id ? 'Live GPS Shared' : 'Share Ride GPS'}
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                  <p className="text-[11px] text-slate-500">{plan.provenance_note}</p>
                </>
              ) : (
                <p className="text-xs text-amber-400">No connecting trip found in the 12h window for {weekday}.</p>
              )}
            </div>
          )}
        </section>

        <section className="lg:col-span-8 min-h-[540px]">
          <TransitMap origin={origin} destination={destination} routes={routes} liveTrips={liveTrips} />
        </section>
      </main>
    </div>
  )
}
