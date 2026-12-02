import type { MapMeshProps, ZoomEvent } from '@d3-maps/solid'
import type { JSX } from '@solidjs/web'

import {
  getInverseZoomScale,
  MapBase,
  MapFeatures,
  MapMarker,
  MapMesh,
  MapZoom,
} from '@d3-maps/solid'
import { extent } from 'd3-array'
import { geoAlbersUsa } from 'd3-geo'
import { scaleLinear } from 'd3-scale'
import { createMemo, createSignal, For, Loading } from 'solid-js'
import { withBase } from 'vitepress'

interface City {
  city: string
  latitude: number
  longitude: number
  population: number
}

export default function BubbleMapExample(): JSX.Element {
  const mapData = createMemo(async (): Promise<MapMeshProps['data']> => {
    const response = await fetch(withBase('/example-data/states-10m.json'))
    return response.json()
  })
  const cities = createMemo(async (): Promise<City[]> => {
    const response = await fetch(withBase('/example-data/us-cities.json'))
    return response.json()
  })
  const [markerScale, setMarkerScale] = createSignal(1)

  const bubbleScale = createMemo(() => {
    const [min, max] = extent(cities(), (item) => Number(item.population))
    return scaleLinear()
      .domain([min ?? 0, max ?? 1])
      .range([3, 35])
  })

  function updateMarkerScale(event: ZoomEvent): void {
    setMarkerScale(getInverseZoomScale(event))
  }

  return (
    <Loading>
      <MapBase projection={geoAlbersUsa}>
        <MapZoom maxZoom={100} onZoom={updateMarkerScale}>
          <MapFeatures data={mapData()} />
          <g>
            <For each={cities()}>
              {(item) => (
                <MapMarker coordinates={[item.longitude, item.latitude]}>
                  <circle
                    fill="var(--vp-c-brand)"
                    style={{ opacity: 0.85 }}
                    r={bubbleScale()(item.population)}
                    transform={`scale(${markerScale()})`}
                  />
                </MapMarker>
              )}
            </For>
          </g>
          <MapMesh data={mapData()} />
        </MapZoom>
      </MapBase>
    </Loading>
  )
}
