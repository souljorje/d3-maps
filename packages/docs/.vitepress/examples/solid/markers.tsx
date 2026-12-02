import type { JSX } from '@solidjs/web'

import {
  MapBase,
  MapFeatures,
  MapGraticule,
  MapMarker,
  MapMesh,
  MapSphere,
} from '@d3-maps/solid'
import { createMemo, For, Loading } from 'solid-js'

interface City {
  city: string
  lon: number
  lat: number
}

const cities: City[] = [
  { city: 'Minsk', lon: 27.34, lat: 53.54 },
  { city: 'Dili', lon: 125.36, lat: -8.35 },
  { city: 'Dushanbe', lon: 68.48, lat: 38.35 },
  { city: 'Njamena', lon: 12.1348, lat: 15.0557 },
  { city: 'Malabo', lon: 8.47, lat: 3.45 },
  { city: 'Tokyo', lon: 139.45, lat: 35.41 },
  { city: 'Georgetown', lon: -58.1, lat: 6.48 },
]

const mapDataPromise = import('@d3-maps/atlas/world/countries/countries-110m').then((m) => m.default)

export default function MarkersExample(): JSX.Element {
  const mapData = createMemo(() => mapDataPromise)

  return (
    <Loading>
      <MapBase>
        <MapSphere
          fill="var(--vp-c-bg-alt)"
          stroke="var(--vp-c-border)"
        >
          <MapGraticule />
          <MapFeatures data={mapData()} />
          <MapMesh data={mapData()} />
          <For each={cities}>
            {(item) => (
              <MapMarker
                coordinates={[item.lon, item.lat]}
              >
                <text
                  font-size="14"
                  y={-6}
                  text-anchor="middle"
                >
                  {item.city}
                </text>
                <circle r={3} />
              </MapMarker>
            )}
          </For>
        </MapSphere>
      </MapBase>
    </Loading>
  )
}
