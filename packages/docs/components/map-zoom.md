---
description: Component for D3 SVG map pan and zoom in React, Vue, Svelte and Solid
---

# MapZoom

Enables pan and zoom behavior using `d3-zoom`.

Wrap layers that should move together inside [MapZoom](/components/map-zoom).

A remounted `MapZoom` resumes the current zoom when it uses the same SVG. Call [reset()](/helpers/use-map-zoom#return-value) to start from the identity transform.

## Props

| Parameter | Type | Default | Description |
| --- | --- | --- | --- |
| `minZoom?` | `number` | `1` | Minimum zoom scale |
| `maxZoom?` | `number` | `8` | Maximum zoom scale |
| `transition?` | [ZoomTransition](/api/core/zoom#zoomtransition) | — | Transition step or ordered transition steps for programmatic zoom |
| `config?` | [ZoomModifiers](/api/core/zoom#zoommodifiers) | — | See the [guide](#config) below |

### config

Use `config` to call native `d3-zoom` methods.

Changing `config`, including in-place changes to a reactive config object, reapplies it and overrides imperative changes to the same settings. Size, `minZoom`, and `maxZoom` updates refresh only the extents omitted by `config`. All other settings you change directly on `zoomBehavior` persist.

`config.touchable` is read when `MapZoom` mounts. Changing it later takes effect after a remount.

<!--@include: ./_modifiers-args-shape.md-->

See available methods in [d3-zoom docs](https://d3js.org/d3-zoom).

## Ref

In React and Vue, the component ref exposes

- `container` — `<g>` wrapper
- `zoomBehavior` — stable [d3-zoom behavior](https://d3js.org/d3-zoom#zoom)
- programmatic zoom methods, see [useMapZoom](/helpers/use-map-zoom) for API and usage

In Svelte, `bind:this` and the `onReady` callback expose a `MapZoomHandle` with the zoom commands, `getContainer()`, and `getZoomBehavior()`. The behavior stays available before attachment and after detachment.

In Solid, `ref` receives the SVG group. `onReady` receives a `MapZoomHandle` with zoom commands, `getContainer()` and `getZoomBehavior()`. The behavior stays stable for the lifetime of the handle.

## Events

Lifecycle events forward the native D3 zoom event.

D3 consumes `mouseup` during a mouse pan, including the release that ends it.

:::tabs key:framework

== Vue

- `zoomStart(event: ZoomEvent)`
- `zoom(event: ZoomEvent)`
- `zoomEnd(event: ZoomEvent)`

Use `@click` for a press where the pointer stays still or `@zoom-end` for the end of a pan.

== React

- `onZoomStart(event: ZoomEvent)`
- `onZoom(event: ZoomEvent)`
- `onZoomEnd(event: ZoomEvent)`

Use `onClick` for a press where the pointer stays still or `onZoomEnd` for the end of a pan.

== Svelte

- `onZoomStart(event: ZoomEvent)`
- `onZoom(event: ZoomEvent)`
- `onZoomEnd(event: ZoomEvent)`

Use `onclick` for a press where the pointer stays still or `onZoomEnd` for the end of a pan.

== Solid

- `onZoomStart(event: ZoomEvent)`
- `onZoom(event: ZoomEvent)`
- `onZoomEnd(event: ZoomEvent)`
- `onReady(handle: MapZoomHandle)` after the zoom binding attaches

Use `onClick` for a press where the pointer stays still or `onZoomEnd` for the end of a pan.

:::

## Usage

:::tabs key:framework

== Vue

```vue
<script setup lang="ts">
import { useMapZoom } from '@d3-maps/vue'

const zoom = useMapZoom('zoomRef')
const transition = { duration: 600 }

function zoomIn() {
  zoom.scaleWith(0.5)
}
</script>

<template>
  <MapZoom
    ref="zoomRef"
    :min-zoom="1"
    :max-zoom="6"
    :transition="transition"
  >
    <MapFeatures />
  </MapZoom>
</template>
```

== React

```tsx
import { MapZoom, type MapZoomRef, useMapZoom } from '@d3-maps/react'
import { useRef } from 'react'

export function Example() {
  const zoomRef = useRef<MapZoomRef | null>(null)
  const zoom = useMapZoom(zoomRef)
  const transition = { duration: 600 }

  function zoomIn() {
    zoom.scaleWith(0.5)
  }

  return (
    <MapZoom
      ref={zoomRef}
      minZoom={1}
      maxZoom={6}
      transition={transition}
    >
      <MapFeatures />
    </MapZoom>
  )
}
```

== Svelte

```svelte
<script lang="ts">
  import { MapBase, MapFeatures, MapZoom, type MapData, type MapZoomHandle, useMapZoom } from '@d3-maps/svelte'

  let { data }: { data: MapData } = $props()
  let zoomRef = $state<MapZoomHandle>()
  const zoom = useMapZoom(() => zoomRef)
  const transition = { duration: 600 }

  function zoomIn() {
    zoom.scaleWith(0.5)
  }
</script>

<button type="button" onclick={zoomIn}>Zoom in</button>
<MapBase>
  <MapZoom bind:this={zoomRef} minZoom={1} maxZoom={6} {transition}>
    <MapFeatures {data} />
  </MapZoom>
</MapBase>
```

== Solid

```tsx
import { MapBase, MapFeatures, MapZoom, type MapData, type MapZoomHandle, useMapZoom } from '@d3-maps/solid'
import { createSignal } from 'solid-js'

export function Example(props: { data: MapData }) {
  const [zoomHandle, setZoomHandle] = createSignal<MapZoomHandle>()
  const zoom = useMapZoom(zoomHandle)
  const transition = { duration: 600 }

  function zoomIn() {
    zoom.scaleWith(0.5)
  }

  return (
    <>
      <button onClick={zoomIn}>Zoom in</button>
      <MapBase>
        <MapZoom
          onReady={setZoomHandle}
          minZoom={1}
          maxZoom={6}
          transition={transition}
        >
          <MapFeatures data={props.data} />
        </MapZoom>
      </MapBase>
    </>
  )
}
```

:::

## Examples

- [Zoom](/examples/zoom)
- [Programmatic Zoom](/examples/programmatic-zoom)
