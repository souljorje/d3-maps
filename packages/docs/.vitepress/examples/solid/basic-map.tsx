import type { JSX } from '@solidjs/web'

import {
  MapBase,
  MapFeatures,
  MapMesh,
} from '@d3-maps/solid'
import { createMemo, Loading } from 'solid-js'

const mapDataPromise = import('@d3-maps/atlas/world/countries/countries-110m').then((m) => m.default)

export default function BasicExample(): JSX.Element {
  const mapData = createMemo(() => mapDataPromise)

  return (
    <Loading>
      <MapBase>
        <MapFeatures data={mapData()} />
        <MapMesh data={mapData()} />
      </MapBase>
    </Loading>
  )
}
