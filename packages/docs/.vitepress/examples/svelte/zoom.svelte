<script lang='ts'>
  import type { ZoomEvent } from '@d3-maps/svelte'

  import data from '@d3-maps/atlas/world/countries/countries-110m'
  import { getInverseZoomScale, MapBase, MapFeatures, MapGraticule, MapMarker, MapMesh, MapSphere, MapZoom } from '@d3-maps/svelte'
  import { geoNaturalEarth1 } from 'd3-geo'

  const cities = [
    { city: 'Minsk', lon: 27.34, lat: 53.54 },
    { city: 'Dili', lon: 125.36, lat: -8.35 },
    { city: 'Dushanbe', lon: 68.48, lat: 38.35 },
    { city: 'Guatemala City', lon: -90.31, lat: 14.37 },
    { city: 'Njamena', lon: 12.1348, lat: 15.0557 },
    { city: 'Tokyo', lon: 139.45, lat: 35.41 },
    { city: 'Georgetown', lon: -58.1, lat: 6.48 },
  ]
  let markerScale = $state(1)

  function updateMarkerScale(event: ZoomEvent) {
    markerScale = getInverseZoomScale(event)
  }
</script>

<MapBase projection={geoNaturalEarth1}>
  <MapZoom onZoom={updateMarkerScale}>
    <MapSphere fill='var(--vp-c-bg-alt)' stroke='var(--vp-c-border)'>
      <MapGraticule />
      <MapFeatures {data} />
      <MapMesh {data} />
      {#each cities as item (item.city)}
        <MapMarker coordinates={[item.lon, item.lat]}>
          <g transform={`scale(${markerScale})`}>
            <text font-size='14' y='-8' text-anchor='middle'>{item.city}</text>
            <circle r='3' />
          </g>
        </MapMarker>
      {/each}
    </MapSphere>
  </MapZoom>
</MapBase>
