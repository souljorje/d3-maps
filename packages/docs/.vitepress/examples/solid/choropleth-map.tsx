import type { MapFeatureTransformer } from '@d3-maps/solid'
import type { JSX } from '@solidjs/web'

import { MapBase, MapFeature, MapFeatures } from '@d3-maps/solid'
import { extent } from 'd3-array'
import { scaleSqrt } from 'd3-scale'
import { createMemo, Errored, For, Loading } from 'solid-js'

interface CountryPopulation {
  id: string
  population: number
}

interface ChoroplethFeatureExtra {
  color: string
}

const mapDataPromise = import('@d3-maps/atlas/world/countries/countries-110m').then((m) => m.default)

export default function ChoroplethMapExample(): JSX.Element {
  const mapData = createMemo(() => mapDataPromise)
  const populations = createMemo(async (): Promise<CountryPopulation[]> => {
    const response = await fetch('/api/countries')
    const data: { alpha3Code: string, population: number }[] = await response.json()
    return data.map(({ alpha3Code, population }) => ({ id: alpha3Code, population }))
  })
  const colorScale = createMemo(() => {
    const [min, max] = extent(populations(), (country) => country.population)
    return scaleSqrt<string>()
      .domain([min ?? 0, max ?? 1])
      .range(['#ffefee', '#e04600'])
  })
  const populationByCode = createMemo(() => new Map(
    populations().map((country) => [country.id, country.population]),
  ))

  const transformer: MapFeatureTransformer<ChoroplethFeatureExtra> = (features) => {
    const populations = populationByCode()
    const scale = colorScale()
    return features.map((feature) => {
      const code = String(feature.properties.id)
      const population = populations.get(code)

      return {
        ...feature,
        color: population == null || code === 'ATA'
          ? '#eee'
          : scale(population),
      }
    })
  }

  return (
    <Errored fallback={() => null}>
      <Loading>
        <MapBase>
          <MapFeatures data={mapData()} transformer={transformer}>
            {({ features }) => (
              <For each={features()} keyed={(feature) => feature.key}>
                {(feature) => (
                  <MapFeature
                    d={feature().d}
                    fill={feature().color}
                    stroke="#777"
                    styles={{ hover: { opacity: 0.8 } }}
                  />
                )}
              </For>
            )}
          </MapFeatures>
        </MapBase>
      </Loading>
    </Errored>
  )
}
