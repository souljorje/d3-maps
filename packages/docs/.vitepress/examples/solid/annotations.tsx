import type { JSX } from '@solidjs/web'

import {
  MapAnnotation,
  MapBase,
  MapFeatures,
  MapMarker,
} from '@d3-maps/solid'
import { createMemo, For, Loading } from 'solid-js'

interface City {
  name: string
  coordinates: [number, number]
  color: string
}

const cities: City[] = [
  {
    name: 'Paris',
    coordinates: [2.3522, 48.8566],
    color: '#ff6f26',
  },
  {
    name: 'New York',
    coordinates: [-73.935242, 40.73061],
    color: '#60a5fa',
  },
]

const mapDataPromise = import('@d3-maps/atlas/world/countries/countries-110m').then((m) => m.default)

export default function AnnotationExample(): JSX.Element {
  const mapData = createMemo(() => mapDataPromise)

  return (
    <Loading>
      <MapBase>
        <MapFeatures data={mapData()} />
        <For each={cities}>
          {(city) => (
            <MapAnnotation
              coordinates={city.coordinates}
              stroke={city.color}
              length={35}
              angle={-165}
              margin={2}
              midpoint={[0, -50]}
              stroke-width={2}
            >
              <text
                y={-6}
                text-anchor="middle"
                font-size="12"
                fill={city.color}
              >
                {city.name}
              </text>
            </MapAnnotation>
          )}
        </For>
        <For each={cities}>
          {(city) => (
            <MapMarker
              coordinates={city.coordinates}
            >
              <circle
                fill={city.color}
                r={3}
              />
            </MapMarker>
          )}
        </For>
      </MapBase>
    </Loading>
  )
}
