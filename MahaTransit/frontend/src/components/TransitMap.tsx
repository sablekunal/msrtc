import { useEffect, useRef } from 'react'
import maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import type { LiveTripPosition, RouteDetail, Stop } from '../types/transit'

interface Props {
  origin: Stop | null
  destination: Stop | null
  routes: RouteDetail[]
  liveTrips?: LiveTripPosition[]
  nearbyStops?: Stop[]
}

export function TransitMap({ origin, destination, routes, liveTrips = [], nearbyStops = [] }: Props) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const mapRef = useRef<maplibregl.Map | null>(null)

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return
    const map = new maplibregl.Map({
      container: containerRef.current,
      style: {
        version: 8,
        sources: {
          osm: {
            type: 'raster',
            tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
            tileSize: 256,
            attribution: '© OpenStreetMap contributors',
          },
        },
        layers: [{ id: 'osm', type: 'raster', source: 'osm' }],
      },
      center: [75.7139, 19.7515],
      zoom: 6.2,
    })
    map.addControl(new maplibregl.NavigationControl(), 'top-right')

    map.on('click', 'live-buses-circle', (e) => {
      const feat = e.features?.[0]
      if (!feat || feat.geometry.type !== 'Point') return
      const coords = feat.geometry.coordinates as [number, number]
      const props = feat.properties || {}
      new maplibregl.Popup({ closeButton: true })
        .setLngLat(coords)
        .setHTML(
          `<div style="color:#0f172a;font-size:12px;line-height:1.4">
            <strong>Trip ${props.trip_id}</strong><br/>
            Source: crowdsourced_live<br/>
            ${props.speed_kmh ? `Speed: ${props.speed_kmh} km/h<br/>` : ''}
            Updated ${props.age}s ago
          </div>`,
        )
        .addTo(map)
    })
    map.on('mouseenter', 'live-buses-circle', () => {
      map.getCanvas().style.cursor = 'pointer'
    })
    map.on('mouseleave', 'live-buses-circle', () => {
      map.getCanvas().style.cursor = ''
    })

    mapRef.current = map
    return () => {
      map.remove()
      mapRef.current = null
    }
  }, [])

  useEffect(() => {
    const map = mapRef.current
    if (!map) return

    const updateLayers = () => {
      const lineFeatures = routes
        .filter((r) => r.shape.length > 1 || r.stops.length > 1)
        .map((r) => ({
          type: 'Feature' as const,
          properties: { route_id: r.route_id },
          geometry: {
            type: 'LineString' as const,
            coordinates: r.shape.length > 1 ? r.shape : r.stops.map((s) => [s.lon, s.lat]),
          },
        }))

      const pointFeatures = [
        ...(origin ? [{ type: 'Feature' as const, properties: { label: origin.stop_name, kind: 'origin' }, geometry: { type: 'Point' as const, coordinates: [origin.lon, origin.lat] } }] : []),
        ...(destination ? [{ type: 'Feature' as const, properties: { label: destination.stop_name, kind: 'dest' }, geometry: { type: 'Point' as const, coordinates: [destination.lon, destination.lat] } }] : []),
      ]

      const nearbyFeatures = nearbyStops.map((s) => ({
        type: 'Feature' as const,
        properties: { label: s.stop_name },
        geometry: { type: 'Point' as const, coordinates: [s.lon, s.lat] },
      }))

      const liveFeatures = liveTrips.map((t) => ({
        type: 'Feature' as const,
        properties: { trip_id: t.trip_id, age: t.age_seconds, speed_kmh: t.speed_kmh ?? '' },
        geometry: { type: 'Point' as const, coordinates: [t.lon, t.lat] },
      }))

      const setOrAdd = (id: string, data: GeoJSON.FeatureCollection, layer: maplibregl.AddLayerObject) => {
        const src = map.getSource(id) as maplibregl.GeoJSONSource | undefined
        if (src) src.setData(data)
        else {
          map.addSource(id, { type: 'geojson', data })
          map.addLayer(layer)
        }
      }

      setOrAdd('routes', { type: 'FeatureCollection', features: lineFeatures }, {
        id: 'routes-line',
        type: 'line',
        source: 'routes',
        paint: { 'line-color': '#f97316', 'line-width': 4, 'line-opacity': 0.9 },
      })

      setOrAdd('nearby', { type: 'FeatureCollection', features: nearbyFeatures }, {
        id: 'nearby-circle',
        type: 'circle',
        source: 'nearby',
        paint: { 'circle-radius': 5, 'circle-color': '#facc15', 'circle-stroke-width': 1.5, 'circle-stroke-color': '#1e293b' },
      })

      setOrAdd('endpoints', { type: 'FeatureCollection', features: pointFeatures }, {
        id: 'endpoints-circle',
        type: 'circle',
        source: 'endpoints',
        paint: {
          'circle-radius': 8,
          'circle-color': ['match', ['get', 'kind'], 'origin', '#22c55e', '#ef4444'],
          'circle-stroke-width': 2,
          'circle-stroke-color': '#ffffff',
        },
      })

      setOrAdd('live-buses', { type: 'FeatureCollection', features: liveFeatures }, {
        id: 'live-buses-circle',
        type: 'circle',
        source: 'live-buses',
        paint: { 'circle-radius': 9, 'circle-color': '#38bdf8', 'circle-stroke-width': 3, 'circle-stroke-color': '#0284c7' },
      })

      const boundsPts = [
        ...pointFeatures.map((f) => f.geometry.coordinates as [number, number]),
        ...nearbyFeatures.map((f) => f.geometry.coordinates as [number, number]),
      ]
      if (boundsPts.length > 0 || lineFeatures.length > 0) {
        const bounds = new maplibregl.LngLatBounds()
        boundsPts.forEach((c) => bounds.extend(c))
        lineFeatures.forEach((f) => f.geometry.coordinates.forEach((c) => bounds.extend(c as [number, number])))
        map.fitBounds(bounds, { padding: 60, maxZoom: 13 })
      }
    }

    if (map.isStyleLoaded()) updateLayers()
    else map.once('load', updateLayers)
  }, [origin, destination, routes, liveTrips, nearbyStops])

  return <div ref={containerRef} className="h-full w-full rounded-xl overflow-hidden border border-slate-800" />
}
