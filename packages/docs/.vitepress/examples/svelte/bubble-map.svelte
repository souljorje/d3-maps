<script lang='ts'>
  import type { MapMeshProps, ZoomEvent } from '@d3-maps/svelte'

  import { getInverseZoomScale, MapBase, MapFeatures, MapMarker, MapMesh, MapZoom } from '@d3-maps/svelte'
  import { extent } from 'd3-array'
  import { geoAlbersUsa } from 'd3-geo'
  import { scaleLinear } from 'd3-scale'
  import { onMount } from 'svelte'
  import { withBase } from 'vitepress'

  interface City {
    city: string
    latitude: number
    longitude: number
    population: number
  }

  let data = $state<MapMeshProps['data']>()
  let cities = $state<City[]>([])
  let markerScale = $state(1)

  onMount(async () => {
    const [mapData, citiesRaw] = await Promise.all([
      fetch(withBase('/example-data/states-10m.json')).then((response) => response.json()),
      fetch(withBase('/example-data/us-cities.json')).then((response) => response.json()),
    ]) as [MapMeshProps['data'], City[]]
    data = mapData
    cities = citiesRaw
  })

  const scale = $derived.by(() => {
    const [min = 0, max = 1] = extent(cities, (item) => Number(item.population))
    return scaleLinear().domain([min, max]).range([3, 35])
  })

  function updateMarkerScale(event: ZoomEvent) {
    markerScale = getInverseZoomScale(event)
  }
</script>

{#if data}
  <MapBase projection={geoAlbersUsa}>
    <MapZoom maxZoom={100} onZoom={updateMarkerScale}>
      <MapFeatures {data} />
      <g>
        {#each cities as item, index (index)}
          <MapMarker coordinates={[item.longitude, item.latitude]}>
            <circle
              fill='var(--vp-c-brand)'
              style='opacity: 0.85'
              r={scale(item.population)}
              transform={`scale(${markerScale})`}
            />
          </MapMarker>
        {/each}
      </g>
      <MapMesh {data} />
    </MapZoom>
  </MapBase>
{/if}
