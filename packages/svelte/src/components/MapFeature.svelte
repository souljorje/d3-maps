<script lang='ts'>
  import type { MapFeatureProps } from '../types.js'

  import MapElement from './MapElement.svelte'

  const props: MapFeatureProps = $props()
</script>

<MapElement data-d3m='feature' {...props} />
