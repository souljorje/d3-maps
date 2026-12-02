<script lang='ts'>
  import type { MapFeatureRendered, MapZoomHandle, ZoomEvent } from '@d3-maps/svelte'

  import mapData from '@d3-maps/atlas/world/countries/countries-110m'
  import { MapBase, MapFeature, MapFeatures, MapGraticule, MapMesh, MapSphere, MapZoom, useMapZoom } from '@d3-maps/svelte'

  const maxZoom = 16
  const zoomStep = 0.5
  const zoomTransition = { duration: 600 }
  const dragOnlyZoomConfig = { filter: (event: Event) => event.type !== 'wheel' && event.type !== 'dblclick' }
  const defaultCountryLabel = 'World'

  let mapRoot = $state<HTMLDivElement>()
  let zoomRef = $state<MapZoomHandle>()
  let zoomLevel = $state(1)
  let activeCountryLabel = $state(defaultCountryLabel)
  let renderedFeatures = $state<MapFeatureRendered[]>([])
  const zoom = useMapZoom(() => zoomRef)

  function zoomIn() {
    zoom.scaleWith(zoomStep, { duration: 100 })
  }

  function zoomOut() {
    zoom.scaleWith(-zoomStep, { duration: 100 })
  }

  function reset() {
    zoom.reset()
    activeCountryLabel = defaultCountryLabel
  }

  function getFeatureLabel(feature: MapFeatureRendered) {
    return String(feature.properties.name ?? 'Country')
  }

  function zoomToFeature(feature: MapFeatureRendered) {
    if (zoom.zoomToFeature(feature, 10)) activeCountryLabel = getFeatureLabel(feature)
  }

  function zoomToRandomCountry() {
    const feature = renderedFeatures[Math.floor(Math.random() * renderedFeatures.length)]
    if (!feature) return

    zoomToFeature(feature)
    mapRoot?.querySelector<SVGPathElement>(`[data-feature-key="${String(feature.key)}"]`)?.focus({ preventScroll: true })
  }

  function onZoom(event: ZoomEvent) {
    zoomLevel = event.transform.k
  }

  function onFeatureKeyDown(feature: MapFeatureRendered, event: KeyboardEvent) {
    if (event.key !== 'Enter' && event.key !== ' ') return
    event.preventDefault()
    zoomToFeature(feature)
  }
</script>

<div bind:this={mapRoot} class='grid gap-3'>
  <div class='relative aspect-2/1'>
    <MapBase>
      <MapZoom
        bind:this={zoomRef}
        {maxZoom}
        transition={zoomTransition}
        config={dragOnlyZoomConfig}
        {onZoom}
      >
        <MapSphere fill='var(--vp-c-bg-alt)' stroke='var(--vp-c-border)'>
          <MapGraticule pointer-events='none' />
          <MapFeatures
            data={mapData}
            fill='var(--vp-c-neutral-inverse)'
            onFeaturesChange={(features) => {
              renderedFeatures = features
            }}
          >
            {#snippet children({ features })}
              {#each features as feature (feature.key)}
                <MapFeature
                  d={feature.d}
                  data-feature-key={String(feature.key)}
                  aria-label={getFeatureLabel(feature)}
                  styles={{ focus: 'fill: lightskyblue' }}
                  class='cursor-pointer'
                  role='button'
                  tabindex={0}
                  onclick={() => zoomToFeature(feature)}
                  onkeydown={(event) => onFeatureKeyDown(feature, event)}
                />
              {/each}
            {/snippet}
          </MapFeatures>
          <MapMesh data={mapData} pointer-events='none' />
        </MapSphere>
      </MapZoom>
    </MapBase>
  </div>
  <div class='flex flex-col justify-center items-center gap-2'>
    <div>{activeCountryLabel}</div>
    <div class='flex gap-2 flex-wrap justify-center'>
      <button type='button' class='flex items-center justify-center rounded-full w-7 h-7 border!' onclick={zoomOut}>
        -
      </button>
      <div>{zoomLevel.toFixed(1)}x</div>
      <button type='button' class='flex items-center justify-center rounded-full w-7 h-7 border!' onclick={zoomIn}>
        +
      </button>
      <button type='button' class='flex rounded border! px-3! h-7' onclick={zoomToRandomCountry}>
        Random
      </button>
      <button type='button' class='flex rounded border! px-3! h-7' onclick={reset}>
        Reset
      </button>
    </div>
    <div class='text-sm text-(--vp-c-text-2)'>
      Click any country to zoom to it. Drag enabled, wheel zoom disabled.
    </div>
  </div>
</div>
