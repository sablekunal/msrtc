import { useEffect, useState } from 'react'
import { transitApi } from './services/api'
import { TransitMap } from './components/TransitMap'
import type {
  Departure,
  Depot,
  JourneyPlanResponse,
  LiveTripPosition,
  RouteDetail,
  Stop,
  TripEtaResponse,
} from './types/transit'

type Tab = 'plan' | 'stopboard' | 'depots'
type Lang = 'en' | 'mr'

const COPY = {
  en: {
    subtitle: 'Maharashtra MSRTC Journey Planner · Live Crowd GPS',
    tabPlan: 'Plan Journey',
    tabBoard: 'Stop Board & Live',
    tabDepots: 'Depots & Helplines',
    origin: 'From Stop (EN / मराठी)',
    dest: 'To Stop (EN / मराठी)',
    nearMe: 'Near Me',
    now: 'Now',
    depart: 'Depart',
    day: 'Day',
    transfers: 'Transfers',
    planBtn: 'Find Buses',
    planning: 'Finding Buses...',
    trackTrip: 'Track / Stop ETA',
    shareGps: 'Share Ride GPS',
    stopBoardHint: 'Pick any ST stand or village stop to view upcoming buses:',
    depotHint: 'Search official MSRTC bus stands & depots (STD + Phone):',
  },
  mr: {
    subtitle: 'महाराष्ट्र एसटी प्रवास नियोजन · लाईव्ह जीपीएस',
    tabPlan: 'प्रवास नियोजन',
    tabBoard: 'थांबा वेळापत्रक',
    tabDepots: 'आगार व संपर्क',
    origin: 'कुठून (मराठी / EN)',
    dest: 'कुठे (मराठी / EN)',
    nearMe: 'जवळचे थांबे',
    now: 'आत्ता',
    depart: 'वेळ',
    day: 'वार',
    transfers: 'बदल (Transfers)',
    planBtn: 'बस शोधा',
    planning: 'बस शोधत आहे...',
    trackTrip: 'लाईव्ह / थांबा ETA',
    shareGps: 'प्रवास GPS शेअर करा',
    stopBoardHint: 'येणाऱ्या बस पाहण्यासाठी थांबा निवडा:',
    depotHint: 'अधिकृत एसटी आगार व बस स्थानक फोन नंबर शोधा:',
  },
}

export default function App() {
  const [lang, setLang] = useState<Lang>('en')
  const [tab, setTab] = useState<Tab>('plan')
  const t = COPY[lang]

  // Planner state
  const [originQuery, setOriginQuery] = useState('')
  const [destQuery, setDestQuery] = useState('')
  const [originResults, setOriginResults] = useState<Stop[]>([])
  const [destResults, setDestResults] = useState<Stop[]>([])
  const [origin, setOrigin] = useState<Stop | null>(null)
  const [destination, setDestination] = useState<Stop | null>(null)
  const [depTime, setDepTime] = useState('06:00')
  const [weekday, setWeekday] = useState('monday')
  const [maxTransfers, setMaxTransfers] = useState(2)
  const [showAdvanced, setShowAdvanced] = useState(false)
  const [algorithm, setAlgorithm] = useState<'raptor' | 'csa' | 'td_dijkstra'>('raptor')
  const [plan, setPlan] = useState<JourneyPlanResponse | null>(null)
  const [routes, setRoutes] = useState<RouteDetail[]>([])

  // Stop Board & Live ETA state
  const [boardQuery, setBoardQuery] = useState('')
  const [boardResults, setBoardResults] = useState<Stop[]>([])
  const [boardStop, setBoardStop] = useState<Stop | null>(null)
  const [departures, setDepartures] = useState<Departure[]>([])
  const [nearbyStops, setNearbyStops] = useState<Stop[]>([])
  const [activeEta, setActiveEta] = useState<TripEtaResponse | null>(null)
  const [liveTrips, setLiveTrips] = useState<LiveTripPosition[]>([])
  const [sharingTripId, setSharingTripId] = useState<string | null>(null)

  // Depots state
  const [depotQuery, setDepotQuery] = useState('')
  const [depots, setDepots] = useState<Depot[]>([])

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

  useEffect(() => {
    if (tab === 'depots' && depots.length === 0) {
      transitApi.getDepots('').then(setDepots).catch((e) => setError((e as Error).message))
    }
  }, [tab, depots.length])

  const searchStop = async (q: string, target: 'origin' | 'dest' | 'board') => {
    if (target === 'origin') setOriginQuery(q)
    else if (target === 'dest') setDestQuery(q)
    else setBoardQuery(q)

    if (q.trim().length < 2) {
      if (target === 'origin') setOriginResults([])
      else if (target === 'dest') setDestResults([])
      else setBoardResults([])
      return
    }
    try {
      const res = await transitApi.searchStops(q)
      if (target === 'origin') setOriginResults(res)
      else if (target === 'dest') setDestResults(res)
      else setBoardResults(res)
    } catch (e) {
      setError((e as Error).message)
    }
  }

  const handleNearMe = (target: 'origin' | 'board') => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by your browser.')
      return
    }
    setError(null)
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const found = await transitApi.getNearbyStops(pos.coords.latitude, pos.coords.longitude, 10)
          setNearbyStops(found)
          if (found.length === 0) {
            setError('No MSRTC stops found within 10 km of your location.')
            return
          }
          if (target === 'origin') setOriginResults(found)
          else setBoardResults(found)
        } catch (e) {
          setError((e as Error).message)
        }
      },
      (err) => setError(`Location error: ${err.message}`),
      { enableHighAccuracy: true },
    )
  }

  const handleSwap = () => {
    const prevO = origin
    const prevOQ = originQuery
    setOrigin(destination)
    setOriginQuery(destQuery)
    setDestination(prevO)
    setDestQuery(prevOQ)
  }

  const handleSetNow = () => {
    const now = new Date()
    const hh = String(now.getHours()).padStart(2, '0')
    const mm = String(now.getMinutes()).padStart(2, '0')
    setDepTime(`${hh}:${mm}`)
  }

  const handlePlan = async () => {
    if (!origin || !destination) return
    setLoading(true)
    setError(null)
    setActiveEta(null)
    try {
      const res = await transitApi.planJourney({
        origin_stop_id: origin.stop_id,
        destination_stop_id: destination.stop_id,
        departure_time: `${depTime}:00`,
        weekday,
        max_transfers: maxTransfers,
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

  const loadStopBoard = async (s: Stop) => {
    setBoardStop(s)
    setBoardQuery(`${s.stop_name}${s.stop_name_mr ? ` (${s.stop_name_mr})` : ''}`)
    setBoardResults([])
    setOrigin(s)
    try {
      const deps = await transitApi.getStopDepartures(s.stop_id)
      setDepartures(deps)
    } catch (e) {
      setError((e as Error).message)
    }
  }

  const openTripEta = async (tripId: string, routeId?: string) => {
    try {
      const eta = await transitApi.getTripEta(tripId)
      setActiveEta(eta)
      if (routeId) {
        const detail = await transitApi.getRoute(routeId)
        setRoutes([detail])
      }
    } catch (e) {
      setError((e as Error).message)
    }
  }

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
          setLiveTrips(await transitApi.getActiveLiveTrips())
          if (activeEta?.trip_id === tripId) {
            setActiveEta(await transitApi.getTripEta(tripId))
          }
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

  const renderStopDropdown = (items: Stop[], onPick: (s: Stop) => void) =>
    items.length > 0 && (
      <ul className="absolute z-20 mt-1 w-full max-h-56 overflow-auto rounded-lg bg-slate-900 border border-slate-700 shadow-xl">
        {items.map((s) => (
          <li
            key={s.stop_id}
            onClick={() => onPick(s)}
            className="px-3 py-2 text-xs hover:bg-slate-800 cursor-pointer border-b border-slate-800/60"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-medium text-slate-100">{s.stop_name}</span>
              <span className="flex gap-1 shrink-0">
                {s.stop_code && <span className="px-1.5 py-0.5 rounded bg-slate-800 text-[10px] text-slate-300">{s.stop_code}</span>}
                {s.is_terminal && <span className="px-1.5 py-0.5 rounded bg-emerald-950 text-[10px] text-emerald-300 border border-emerald-800">Stand</span>}
                {s.is_junction && !s.is_terminal && <span className="px-1.5 py-0.5 rounded bg-amber-950 text-[10px] text-amber-300 border border-amber-800">Phata</span>}
              </span>
            </div>
            <div className="flex justify-between text-slate-400 mt-0.5">
              <span>{s.stop_name_mr || ''}</span>
              {s.distance_km !== undefined && <span>{s.distance_km} km</span>}
            </div>
          </li>
        ))}
      </ul>
    )

  return (
    <div className="min-h-screen flex flex-col bg-slate-950 text-slate-100">
      <header className="border-b border-slate-800 bg-slate-900/90 px-4 lg:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-orange-400">MahaTransit</h1>
          <p className="text-xs text-slate-400">{t.subtitle}</p>
        </div>

        <nav className="flex items-center gap-1.5 bg-slate-950 p-1 rounded-lg border border-slate-800">
          {([
            ['plan', t.tabPlan],
            ['stopboard', t.tabBoard],
            ['depots', t.tabDepots],
          ] as [Tab, string][]).map(([id, label]) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition ${
                tab === id ? 'bg-orange-500 text-slate-950' : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              {label}
            </button>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <span className="text-xs px-2.5 py-1 rounded-full bg-sky-950/70 text-sky-300 border border-sky-800">
            {liveTrips.length} Live Bus{liveTrips.length === 1 ? '' : 'es'}
          </span>
          <button
            onClick={() => setLang(lang === 'en' ? 'mr' : 'en')}
            className="text-xs px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700"
          >
            {lang === 'en' ? 'मराठी' : 'English'}
          </button>
        </div>
      </header>

      <main className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-4 p-4">
        <section className="lg:col-span-5 xl:col-span-4 space-y-4 bg-slate-900/60 p-4 rounded-xl border border-slate-800 max-h-[85vh] overflow-y-auto">
          {error && <div className="p-2.5 rounded-lg bg-red-950/60 border border-red-700 text-xs text-red-200">{error}</div>}

          {tab === 'plan' && (
            <>
              <div className="relative">
                <div className="flex justify-between items-center mb-1">
                  <label className="text-xs font-medium text-slate-400">{t.origin}</label>
                  <button onClick={() => handleNearMe('origin')} className="text-[11px] text-orange-400 hover:underline">
                    📍 {t.nearMe}
                  </button>
                </div>
                <input
                  value={originQuery}
                  onChange={(e) => searchStop(e.target.value, 'origin')}
                  placeholder="Swargate, Baramati, पुणे..."
                  className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-sm focus:outline-none focus:border-orange-500"
                />
                {renderStopDropdown(originResults, (s) => {
                  setOrigin(s)
                  setOriginQuery(`${s.stop_name}${s.stop_name_mr ? ` (${s.stop_name_mr})` : ''}`)
                  setOriginResults([])
                })}
              </div>

              <div className="flex justify-center -my-2">
                <button
                  onClick={handleSwap}
                  title="Swap Origin and Destination"
                  className="px-2.5 py-1 rounded-full bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs text-slate-200"
                >
                  ⇅ Swap
                </button>
              </div>

              <div className="relative">
                <label className="block text-xs font-medium text-slate-400 mb-1">{t.dest}</label>
                <input
                  value={destQuery}
                  onChange={(e) => searchStop(e.target.value, 'dest')}
                  placeholder="Mumbai, Nashik, नाशिक..."
                  className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-sm focus:outline-none focus:border-orange-500"
                />
                {renderStopDropdown(destResults, (s) => {
                  setDestination(s)
                  setDestQuery(`${s.stop_name}${s.stop_name_mr ? ` (${s.stop_name_mr})` : ''}`)
                  setDestResults([])
                })}
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <div className="flex justify-between items-center mb-1">
                    <label className="text-xs text-slate-400">{t.depart}</label>
                    <button onClick={handleSetNow} className="text-[10px] text-orange-400 hover:underline">{t.now}</button>
                  </div>
                  <input type="time" value={depTime} onChange={(e) => setDepTime(e.target.value)} className="w-full rounded-lg bg-slate-950 border border-slate-700 px-2 py-1.5 text-xs" />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">{t.day}</label>
                  <select value={weekday} onChange={(e) => setWeekday(e.target.value)} className="w-full rounded-lg bg-slate-950 border border-slate-700 px-2 py-1.5 text-xs">
                    <option value="monday">Monday</option>
                    <option value="tuesday">Tuesday</option>
                    <option value="wednesday">Wednesday</option>
                    <option value="thursday">Thursday</option>
                    <option value="friday">Friday (partial)</option>
                    <option value="sunday">Sunday</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">{t.transfers}</label>
                  <select value={maxTransfers} onChange={(e) => setMaxTransfers(Number(e.target.value))} className="w-full rounded-lg bg-slate-950 border border-slate-700 px-2 py-1.5 text-xs">
                    <option value={0}>Direct only</option>
                    <option value={1}>Up to 1</option>
                    <option value={2}>Up to 2</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <button onClick={() => setShowAdvanced(!showAdvanced)} className="hover:text-slate-200">
                  {showAdvanced ? '▾ Hide Routing Engine' : '▸ Advanced Routing Engine'}
                </button>
                {showAdvanced && (
                  <select value={algorithm} onChange={(e) => setAlgorithm(e.target.value as 'raptor' | 'csa' | 'td_dijkstra')} className="rounded bg-slate-950 border border-slate-700 px-2 py-1 text-xs">
                    <option value="raptor">RAPTOR</option>
                    <option value="csa">CSA</option>
                    <option value="td_dijkstra">TD-Dijkstra</option>
                  </select>
                )}
              </div>

              <button
                onClick={handlePlan}
                disabled={!origin || !destination || loading}
                className="w-full py-2.5 rounded-lg bg-orange-500 hover:bg-orange-400 disabled:opacity-40 font-semibold text-sm text-slate-950 transition"
              >
                {loading ? t.planning : t.planBtn}
              </button>

              {plan && (
                <div className="space-y-3 pt-2 border-t border-slate-800">
                  {plan.found ? (
                    <>
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-emerald-400 font-semibold">Arrival {plan.arrival_time}</span>
                        <span className="text-slate-300">{plan.total_duration_min} min · {plan.transfers} transfer(s)</span>
                      </div>
                      <div className="space-y-2">
                        {plan.legs.map((leg, i) => (
                          <div key={i} className="p-3 rounded-lg bg-slate-950 border border-slate-800 text-xs space-y-1.5">
                            <div className="flex justify-between font-semibold text-orange-300">
                              <span>{leg.mode} · Route {leg.route_id}</span>
                              <span>{leg.dep_time} → {leg.arr_time}</span>
                            </div>
                            <div className="text-slate-300">{leg.from_stop_name || leg.from_stop_id} → {leg.to_stop_name || leg.to_stop_id}</div>
                            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                              <span className="text-[11px] text-slate-500">Trip {leg.trip_id} · {leg.source}</span>
                              {leg.trip_id && (
                                <div className="flex gap-1.5">
                                  <button
                                    onClick={() => openTripEta(leg.trip_id, leg.route_id)}
                                    className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-[11px]"
                                  >
                                    {t.trackTrip}
                                  </button>
                                  <button
                                    onClick={() => handleShareRideGps(leg.trip_id)}
                                    className="px-2 py-0.5 rounded bg-sky-900/60 hover:bg-sky-800 text-sky-300 border border-sky-700/60 text-[11px]"
                                  >
                                    {sharingTripId === leg.trip_id ? 'GPS Shared ✓' : t.shareGps}
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                      <p className="text-[11px] text-slate-500">{plan.provenance_note}</p>
                    </>
                  ) : (
                    <p className="text-xs text-amber-400">No connecting trip found in the 12h window for {weekday}. Try allowing transfers or another day.</p>
                  )}
                </div>
              )}
            </>
          )}

          {tab === 'stopboard' && (
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <p className="text-xs text-slate-400">{t.stopBoardHint}</p>
                <button onClick={() => handleNearMe('board')} className="text-[11px] text-orange-400 hover:underline shrink-0">
                  📍 {t.nearMe}
                </button>
              </div>
              <div className="relative">
                <input
                  value={boardQuery}
                  onChange={(e) => searchStop(e.target.value, 'board')}
                  placeholder="Search ST stand or village stop..."
                  className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-sm focus:outline-none focus:border-orange-500"
                />
                {renderStopDropdown(boardResults, loadStopBoard)}
              </div>

              {boardStop && (
                <div className="space-y-2 pt-2 border-t border-slate-800">
                  <div className="text-xs font-semibold text-orange-300">{boardStop.stop_name} — Upcoming Departures</div>
                  {departures.length === 0 ? (
                    <p className="text-xs text-slate-400">No departures recorded in seed GTFS for this stop.</p>
                  ) : (
                    <div className="space-y-1.5">
                      {departures.map((d) => (
                        <div
                          key={`${d.trip_id}-${d.stop_sequence}`}
                          onClick={() => openTripEta(d.trip_id, d.route_id)}
                          className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 hover:border-orange-500/60 cursor-pointer text-xs flex justify-between items-center"
                        >
                          <div>
                            <div className="font-medium text-slate-100">{d.route_long_name || `Route ${d.route_id}`}</div>
                            <div className="text-[11px] text-slate-500">Trip {d.trip_id} · {d.source}</div>
                          </div>
                          <span className="font-mono text-emerald-400 font-semibold">{d.departure_time.slice(0, 5)}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {tab === 'depots' && (
            <div className="space-y-3">
              <p className="text-xs text-slate-400">{t.depotHint}</p>
              <input
                value={depotQuery}
                onChange={(e) => {
                  setDepotQuery(e.target.value)
                  transitApi.getDepots(e.target.value).then(setDepots).catch((err) => setError((err as Error).message))
                }}
                placeholder="Search depot (e.g. Pune, Satara, Swargate)..."
                className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-sm focus:outline-none focus:border-orange-500"
              />
              <div className="space-y-1.5">
                {depots.map((d) => (
                  <div key={d.depot_id} className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 text-xs flex justify-between items-center">
                    <span className="font-medium text-slate-200">{d.stand_name}</span>
                    {d.phone && (
                      <a href={`tel:${d.std_code || ''}${d.phone}`} className="text-sky-400 hover:underline font-mono">
                        {d.std_code ? `${d.std_code}-` : ''}{d.phone}
                      </a>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeEta && (
            <div className="p-3 rounded-xl bg-slate-950 border border-sky-800/70 space-y-2">
              <div className="flex justify-between items-center text-xs">
                <span className="font-semibold text-sky-300">Trip {activeEta.trip_id} — Stop ETA</span>
                <button onClick={() => setActiveEta(null)} className="text-slate-400 hover:text-slate-200">✕</button>
              </div>
              <div className="text-[11px] text-slate-400">
                {activeEta.live_position
                  ? `Live crowdsourced GPS (${activeEta.live_position.age_seconds}s ago)`
                  : 'No live rider GPS yet — showing scheduled times'}
              </div>
              <div className="max-h-48 overflow-y-auto space-y-1 pr-1">
                {activeEta.stops.map((st) => (
                  <div
                    key={st.stop_sequence}
                    className={`flex justify-between text-[11px] px-2 py-1 rounded ${
                      st.is_live_nearest ? 'bg-sky-950/80 text-sky-200 border border-sky-700' : 'text-slate-300'
                    }`}
                  >
                    <span>{st.is_live_nearest ? '🚌 ' : ''}{st.stop_name}</span>
                    <span className="font-mono">{st.scheduled_departure.slice(0, 5)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        <section className="lg:col-span-7 xl:col-span-8 min-h-[540px]">
          <TransitMap origin={origin} destination={destination} routes={routes} liveTrips={liveTrips} nearbyStops={nearbyStops} />
        </section>
      </main>
    </div>
  )
}
