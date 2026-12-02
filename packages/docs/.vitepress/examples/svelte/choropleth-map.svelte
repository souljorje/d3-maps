<script lang='ts'>
  import type { MapData, MapFeatureTransformer } from '@d3-maps/svelte'

  import { MapBase, MapFeature, MapFeatures } from '@d3-maps/svelte'
  import { extent } from 'd3-array'
  import { scaleSqrt } from 'd3-scale'
  import { onMount } from 'svelte'

  interface CountryPopulation {
    id: string
    population: number
  }

  interface ChoroplethFeatureExtra {
    color: string
  }

  let mapData = $state<MapData>()
  let populations = $state<CountryPopulation[]>([])

  onMount(async () => {
    const [data, { default: world }] = await Promise.all([
      fetchData(),
      import('@d3-maps/atlas/world/countries/countries-110m'),
    ])
    populations = data
    mapData = world
  })

  async function fetchData(): Promise<CountryPopulation[]> {
    const response = await fetch('/api/countries')
    const data = await response.json()
    return data.map(
      ({ alpha3Code, population }: { alpha3Code: string, population: number }) => ({ id: alpha3Code, population }),
    )
  }

  const colorScale = $derived.by(() => {
    const [min = 0, max = 1] = extent(populations, (country) => country.population)
    return scaleSqrt<string>().domain([min, max]).range(['#ffefee', '#e04600'])
  })
  const populationByCode = $derived(new Map(populations.map((country) => [country.id, country.population])))

  const transformer: MapFeatureTransformer<ChoroplethFeatureExtra> = (features) => {
    return features.map((feature) => {
      const code = String(feature.properties.id)
      const population = populationByCode.get(code)

      return {
        ...feature,
        color: population == null || code === 'ATA' ? '#eee' : colorScale(population),
      }
    })
  }
</script>

{#if mapData}
  <MapBase>
    <MapFeatures data={mapData} {transformer}>
      {#snippet children({ features })}
        {#each features as feature (feature.key)}
          <MapFeature d={feature.d} fill={feature.color} stroke='#777' styles={{ hover: 'opacity: 0.8' }} />
        {/each}
      {/snippet}
    </MapFeatures>
  </MapBase>
{/if}
