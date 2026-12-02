import type { JSX } from '@solidjs/web'

import {
  MapBase,
  MapFeatures,
  MapLine,
  MapMarker,
} from '@d3-maps/solid'
import { curveBasis } from 'd3-shape'
import { createMemo, For, Loading } from 'solid-js'

interface City {
  name: string
  coordinates: [number, number]
}

const cities: City[] = [
  { name: 'San Francisco', coordinates: [-122.4194, 37.7749] },
  { name: 'New York', coordinates: [-73.935242, 40.73061] },
  { name: 'London', coordinates: [-0.1276, 51.5072] },
  { name: 'Tbilisi', coordinates: [44.793, 41.7151] },
  { name: 'Dubai ', coordinates: [55.2708, 25.2048] },
  { name: 'Tokyo', coordinates: [139.6503, 35.6762] },
]

const directFlights: [City, City][] = [
  [cities[0], cities[1]],
  [cities[1], cities[2]],
  [cities[2], cities[3]],
  [cities[5], cities[0]],
]

const transitFlight: [number, number][] = [
  cities[3].coordinates,
  cities[4].coordinates,
  cities[5].coordinates,
]

const returnFlight: [number, number][] = [
  cities[5].coordinates,
  cities[0].coordinates,
]

const mapDataPromise = import('@d3-maps/atlas/world/countries/countries-110m').then((m) => m.default)

export default function ConnectionsExample(): JSX.Element {
  const mapData = createMemo(() => mapDataPromise)

  return (
    <Loading>
      <MapBase>
        <MapFeatures data={mapData()} />

        <For each={cities}>
          {(city) => (
            <MapMarker
              coordinates={city.coordinates}
            >
              <circle r={3} />
              <text
                y={city.name === 'Tbilisi' ? -8 : 14}
                font-size="12"
                text-anchor="middle"
              >
                {city.name}
              </text>
            </MapMarker>
          )}
        </For>

        <For each={directFlights}>
          {([flightFrom, flightTo]) => (
            <MapLine
              coordinates={[flightFrom.coordinates, flightTo.coordinates]}
              stroke-width={1.5}
              marker-end="url(#connections-arrow)"
            />
          )}
        </For>

        <MapLine
          coordinates={transitFlight}
          stroke-width={1.5}
          stroke-dasharray="4 4"
          marker-end="url(#connections-arrow)"
        />

        <MapLine
          coordinates={returnFlight}
          custom
          curve={curveBasis}
          midpoint={[0, 25]}
          stroke-width={1.5}
          stroke-dasharray="2 2"
          marker-end="url(#connections-arrow)"
        />

        <defs>
          <marker
            id="connections-arrow"
            viewBox="0 0 10 10"
            refX={14}
            refY={5}
            markerWidth={5}
            markerHeight={5}
            orient="auto-start-reverse"
          >
            <path
              d="M 0 0 L 10 5 L 0 10 z"
              fill="var(--vp-c-brand-3)"
            />
          </marker>
        </defs>
      </MapBase>
    </Loading>
  )
}
