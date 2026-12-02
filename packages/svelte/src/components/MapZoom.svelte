<script lang='ts'>
  import type { MapZoomHandle, MapZoomProps } from '../types.js'

  import { createMapZoom } from '@d3-maps/core'
  import { onMount, setContext, untrack } from 'svelte'

  import { MAP_ZOOM_CONTEXT, useMapContext } from '../context.js'

  const {
    minZoom,
    maxZoom,
    transition,
    config,
    onZoomStart,
    onZoom,
    onZoomEnd,
    onReady,
    children,
    class: className,
    ...attributes
  }: MapZoomProps = $props()
  let container: SVGGElement | undefined = $state()
  const context = useMapContext()
  const width = $derived(context().width)
  const height = $derived(context().height)
  const mapZoom = createMapZoom(context, () => ({
    minZoom,
    maxZoom,
    transition,
    config,
    onZoomStart,
    onZoom,
    onZoomEnd,
  }))
  const { commands } = mapZoom
  const handle: MapZoomHandle = { ...commands, getContainer, getZoomBehavior }
  setContext(MAP_ZOOM_CONTEXT, handle)

  export const transform = commands.transform
  export const translateBy = commands.translateBy
  export const translateTo = commands.translateTo
  export const scaleBy = commands.scaleBy
  export const scaleTo = commands.scaleTo
  export const scaleWith = commands.scaleWith
  export const zoomToFeature = commands.zoomToFeature
  export const reset = commands.reset
  export function getContainer() {
    return container ?? null
  }
  export function getZoomBehavior() {
    return mapZoom.behavior
  }

  $effect(() => {
    // Read nested reactive config values. Functions can stay as-is in the snapshot.
    // svelte-ignore state_snapshot_uncloneable
    $state.snapshot(config)
    untrack(mapZoom.configure)
  })

  $effect(() => {
    void [width, height, minZoom, maxZoom]
    untrack(mapZoom.update)
  })

  $effect(() => {
    if (container) return mapZoom.attach(container)
  })

  onMount(() => {
    onReady?.(handle)
  })
</script>

<g data-d3m='zoom' {...attributes} bind:this={container} class={['d3-map-zoom', className]}>
  {@render children?.()}
</g>
