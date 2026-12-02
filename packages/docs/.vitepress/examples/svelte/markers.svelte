<script lang='ts'>
  import data from '@d3-maps/atlas/world/countries/countries-110m'
  import { MapBase, MapFeatures, MapMarker } from '@d3-maps/svelte'

  interface City {
    city: string
    lon: number
    lat: number
  }

  const cities: City[] = [
    { city: 'Minsk', lon: 27.34, lat: 53.54 },
    { city: 'Dili', lon: 125.36, lat: -8.35 },
    { city: 'Dushanbe', lon: 68.48, lat: 38.35 },
    { city: 'Njamena', lon: 12.1348, lat: 15.0557 },
    { city: 'Malabo', lon: 8.47, lat: 3.45 },
    { city: 'Tokyo', lon: 139.45, lat: 35.41 },
    { city: 'Georgetown', lon: -58.1, lat: 6.48 },
  ]
</script>

<MapBase>
  <MapFeatures {data} />
  {#each cities as item (item.city)}
    <MapMarker coordinates={[item.lon, item.lat]}>
      <text font-size='12' y='-8' text-anchor='middle'>{item.city}</text>
      <circle r='3' />
    </MapMarker>
  {/each}
</MapBase>
