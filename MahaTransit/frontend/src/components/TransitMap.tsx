import { useEffect, useRef } from 'react'
import maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import type { RouteDetail, Stop } from '../types/transit'

interface Props {
  origin: Stop | null
  destination: Stop | null
  routes: RouteDetail[]
}

export function TransitMap({ origin, destination, routes }: Props) {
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
      center: [75.7139, 19.7515], // Maharashtra center
      zoom: 6.2,
    })
    map.addControl(new maplibregl.NavigationControl(), 'top-right')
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

      const lineSrc = map.getSource('routes') as maplibregl.GeoJSONSource | undefined
      const lineData = { type: 'FeatureCollection' as const, features: lineFeatures }
      if (lineSrc) {
        lineSrc.setData(lineData)
      } else {
        map.addSource('routes', { type: 'geojson', data: lineData })
        map.addLayer({
          id: 'routes-line',
          type: 'line',
          source: 'routes',
          paint: { 'line-color': '#f97316', 'line-width': 4, 'line-opacity': 0.9 },
        })
      }

      const ptSrc = map.getSource('endpoints') as maplibregl.GeoJSONSource | undefined
      const ptData = { type: 'FeatureCollection' as const, features: pointFeatures }
      if (ptSrc) {
        ptSrc.setData(ptData)
      } else {
        map.addSource('endpoints', { type: 'geojson', data: ptData })
        map.addLayer({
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
      }

      if (pointFeatures.length > 0) {
        const bounds = new maplibregl.LngLatBounds()
        pointFeatures.forEach((f) => bounds.extend(f.geometry.coordinates as [number, number]))
        lineFeatures.forEach((f) => f.geometry.coordinates.forEach((c) => bounds.extend(c as [number, number])))
        map.fitBounds(bounds, { padding: 60, maxZoom: 12 })
      }
    }

    if (map.isStyleLoaded()) {
      updateLayers()
    } else {
      map.once('load', updateLayers)
    }
  }, [origin, destination, routes])

  return <div ref={containerRef} className="h-full w-full rounded-xl overflow-hidden border border-slate-800" />
}
