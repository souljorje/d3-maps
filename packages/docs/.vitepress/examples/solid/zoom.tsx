import type { ZoomEvent } from '@d3-maps/solid'
import type { JSX } from '@solidjs/web'

import {
  MapBase,
  MapFeatures,
  MapGraticule,
  MapMarker,
  MapMesh,
  MapSphere,
  MapZoom,
} from '@d3-maps/solid'
import { geoNaturalEarth1 } from 'd3-geo'
import { createMemo, createSignal, For, Loading } from 'solid-js'

interface City {
  city: string
  lon: number
  lat: number
}

const initialCities: City[] = [
  { city: 'Minsk', lon: 27.34, lat: 53.54 },
  { city: 'Dili', lon: 125.36, lat: -8.35 },
  { city: 'Dushanbe', lon: 68.48, lat: 38.35 },
  { city: 'Guatemala City', lon: -90.31, lat: 14.37 },
  { city: 'Njamena', lon: 12.1348, lat: 15.0557 },
  { city: 'Tokyo', lon: 139.45, lat: 35.41 },
  { city: 'Georgetown', lon: -58.1, lat: 6.48 },
]

const mapDataPromise = import('@d3-maps/atlas/world/countries/countries-110m').then((m) => m.default)

export default function ZoomExample(): JSX.Element {
  const mapData = createMemo(() => mapDataPromise)
  const [markerScale, setMarkerScale] = createSignal(1)
  let currentZoom = 1

  function updateMarkerScale(event: ZoomEvent): void {
    if (currentZoom === event.transform.k) {
      return
    }

    currentZoom = event.transform.k
    setMarkerScale(1 / event.transform.k)
  }

  return (
    <Loading>
      <MapBase
        projection={geoNaturalEarth1}
      >
        <MapZoom onZoom={updateMarkerScale}>
          <MapSphere
            fill="var(--vp-c-bg-alt)"
            stroke="var(--vp-c-border)"
          >
            <MapGraticule />
            <MapFeatures data={mapData()} />
            <MapMesh data={mapData()} />
            <For each={initialCities}>
              {(item) => (
                <MapMarker
                  coordinates={[item.lon, item.lat]}
                >
                  <g transform={`scale(${markerScale()})`}>
                    <text
                      font-size="14"
                      y={-8}
                      text-anchor="middle"
                    >
                      {item.city}
                    </text>
                    <circle r={3} />
                  </g>
                </MapMarker>
              )}
            </For>
          </MapSphere>
        </MapZoom>
      </MapBase>
    </Loading>
  )
}
