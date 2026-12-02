import type {
  MapFeatureRendered,
  MapZoomHandle,
  ZoomEvent,
} from '@d3-maps/solid'
import type { JSX } from '@solidjs/web'

import {
  MapBase,
  MapFeature,
  MapFeatures,
  MapGraticule,
  MapMesh,
  MapSphere,
  MapZoom,
  useMapZoom,
} from '@d3-maps/solid'
import { createMemo, createSignal, For, Loading } from 'solid-js'

const initialZoom = 1
const maxZoom = 16
const zoomStep = 0.5
const zoomTransition = [{ duration: 600 }] as const
const dragOnlyZoomConfig = { filter: isDragOnlyFilter }
const featureButtonStyle = { cursor: 'pointer' }
const featureInteractionStyles = {
  focus: {
    fill: 'lightskyblue',
  },
}

function isDragOnlyFilter(event: Event): boolean {
  return event.type !== 'wheel' && event.type !== 'dblclick'
}

function getFeatureLabel(feature: MapFeatureRendered): string {
  return String(feature.properties.name ?? 'Country')
}

const mapDataPromise = import('@d3-maps/atlas/world/countries/countries-110m').then((m) => m.default)

export default function ProgrammaticZoomExample(): JSX.Element {
  const mapData = createMemo(() => mapDataPromise)
  const [zoomLevel, setZoomLevel] = createSignal(initialZoom)
  const defaultCountryLabel = 'World'
  const [activeCountryLabel, setActiveCountryLabel] = createSignal(defaultCountryLabel)
  const [renderedFeatures, setRenderedFeatures] = createSignal<MapFeatureRendered[]>([])
  let mapRoot: HTMLDivElement | undefined
  const [zoomHandle, setZoomHandle] = createSignal<MapZoomHandle>()
  const zoom = useMapZoom(zoomHandle)

  function zoomIn(): void {
    zoom.scaleWith(zoomStep, { duration: 100 })
  }

  function zoomOut(): void {
    zoom.scaleWith(-zoomStep, { duration: 100 })
  }

  function reset(): void {
    zoom.reset()
    setActiveCountryLabel(defaultCountryLabel)
  }

  function zoomToFeature(feature: MapFeatureRendered): void {
    const didFit = zoom.zoomToFeature(feature, 10)
    if (!didFit) return

    setActiveCountryLabel(getFeatureLabel(feature))
  }

  function zoomToRandomCountry(): void {
    const feature = renderedFeatures()[Math.floor(Math.random() * renderedFeatures().length)]
    if (!feature) return

    zoomToFeature(feature)
    focusFeatureByKey(feature.key)
  }

  function onZoom(event: ZoomEvent): void {
    setZoomLevel(event.transform.k)
  }

  function onFeatureKeyDown(
    feature: MapFeatureRendered,
    event: KeyboardEvent,
  ): void {
    if (event.key !== 'Enter' && event.key !== ' ') return
    event.preventDefault()
    zoomToFeature(feature)
  }

  function focusFeatureByKey(featureKey: string | number): void {
    const featureElement = mapRoot?.querySelector<SVGPathElement>(
      `[data-feature-key="${String(featureKey)}"]`,
    )

    featureElement?.focus({ preventScroll: true })
  }

  return (
    <Loading>
      <div
        ref={(element) => {
          mapRoot = element
        }}
        class="grid gap-3"
      >
        <div class="relative aspect-2/1">
          <MapBase>
            <MapZoom
              onReady={setZoomHandle}
              maxZoom={maxZoom}
              transition={zoomTransition}
              config={dragOnlyZoomConfig}
              onZoom={onZoom}
            >
              <MapSphere
                fill="var(--vp-c-bg-alt)"
                stroke="var(--vp-c-border)"
              >
                <MapGraticule pointer-events="none" />
                <MapFeatures
                  data={mapData()}
                  fill="var(--vp-c-neutral-inverse)"
                  onFeaturesChange={setRenderedFeatures}
                >
                  {({ features }) => (
                    <For each={features()} keyed={(feature) => feature.key}>
                      {(feature) => (
                        <MapFeature
                          d={feature().d}
                          data-feature-key={feature().key}
                          aria-label={getFeatureLabel(feature())}
                          role="button"
                          tabindex={0}
                          style={featureButtonStyle}
                          styles={featureInteractionStyles}
                          onClick={() => zoomToFeature(feature())}
                          onKeyDown={(event) => onFeatureKeyDown(feature(), event)}
                        />
                      )}
                    </For>
                  )}
                </MapFeatures>
                <MapMesh
                  data={mapData()}
                  pointer-events="none"
                />
              </MapSphere>
            </MapZoom>
          </MapBase>
        </div>
        <div class="flex flex-col justify-center items-center gap-2">
          <div>{activeCountryLabel()}</div>
          <div class="flex gap-2 flex-wrap justify-center">
            <button
              type="button"
              class="flex items-center justify-center rounded-full w-7 h-7 border!"
              onClick={zoomOut}
            >
              -
            </button>
            <div>
              {zoomLevel().toFixed(1)}
              x
            </div>
            <button
              type="button"
              class="flex items-center justify-center rounded-full w-7 h-7 border!"
              onClick={zoomIn}
            >
              +
            </button>
            <button
              type="button"
              class="flex rounded border! px-3! h-7"
              onClick={zoomToRandomCountry}
            >
              Random
            </button>
            <button
              type="button"
              class="flex rounded border! px-3! h-7"
              onClick={reset}
            >
              Reset
            </button>
          </div>
          <div class="text-sm text-(--vp-c-text-2)">
            Click any country to zoom to it. Drag enabled, wheel zoom disabled.
          </div>
        </div>
      </div>
    </Loading>
  )
}
