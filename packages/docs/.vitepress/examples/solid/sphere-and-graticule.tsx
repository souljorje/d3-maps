import type { JSX } from '@solidjs/web'

import {
  MapBase,
  MapFeatures,
  MapGraticule,
  MapMesh,
  MapSphere,
} from '@d3-maps/solid'
import { createMemo, Loading } from 'solid-js'

const mapDataPromise = import('@d3-maps/atlas/world/countries/countries-110m').then((m) => m.default)

export default function SphereAndGraticuleExample(): JSX.Element {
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
        </MapSphere>
      </MapBase>
    </Loading>
  )
}
