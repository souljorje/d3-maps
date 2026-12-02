<script lang='ts'>
  import data from '@d3-maps/atlas/world/countries/countries-110m'
  import { MapBase, MapFeatures, MapGraticule, MapMesh, MapSphere } from '@d3-maps/svelte'
</script>

<MapBase>
  <MapSphere fill='var(--vp-c-bg-alt)' stroke='var(--vp-c-border)'>
    <MapGraticule />
    <MapFeatures {data} />
    <MapMesh {data} />
  </MapSphere>
</MapBase>
