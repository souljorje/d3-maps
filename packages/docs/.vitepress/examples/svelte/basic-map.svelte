<script lang='ts'>
  import data from '@d3-maps/atlas/world/countries/countries-110m'
  import { MapBase, MapFeatures, MapMesh } from '@d3-maps/svelte'
</script>

<MapBase>
  <MapFeatures {data} />
  <MapMesh {data} />
</MapBase>
