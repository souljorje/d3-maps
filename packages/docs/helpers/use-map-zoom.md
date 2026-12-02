---
description: Helper for programmatic zoom commands with a MapZoom component ref or handle in React, Vue, Svelte and Solid
---

# useMapZoom

Creates a stable set of programmatic zoom commands from a [MapZoom](/components/map-zoom) ref or handle

## Return value

| Method | Description |
| --- | --- |
| `transform(transform, transition?, point?)` | Apply a native D3 `ZoomTransform` |
| `translateBy(x, y, transition?)` | Translate by x and y using D3 `translateBy` |
| `translateTo(x, y, transition?, point?)` | Translate to x and y using D3 `translateTo` |
| `scaleBy(scale, transition?, point?)` | Multiply scale using D3 `scaleBy` |
| `scaleTo(scale, transition?, point?)` | Apply an absolute scale using D3 `scaleTo` |
| `scaleWith(delta, transition?, point?)` | Add or subtract from the current zoom scale |
| `zoomToFeature(feature, padding?, transition?)` | Zoom to a GeoJSON feature |
| `reset(transition?)` | Reset to `zoomIdentity`, including after remounting on the same SVG |

> Methods are available directly without `ref.current?.` / `ref.value?.`

`scaleWith`, `zoomToFeature` and `reset` are custom helpers, rest are handy wrappers around native [d3-zoom methods](https://d3js.org/d3-zoom) with automatic selection and transition handling.

See [ZoomCommands API](/api/core/zoom#zoomcommands)

### transition

Can be an object for one step or an array for chained transition steps.  
See [ZoomTransitionStep API](/api/core/zoom#zoomtransitionstep) and [d3-transition docs](https://d3js.org/d3-transition/timing#timing).

## Parameters

:::tabs key:framework

== Vue

| Parameter | Type | Default | Description |
| --- | --- | --- | --- |
| `ref` | `string \| Ref<MapZoomRef \| null>` | — | `MapZoom` template ref key or instance ref |

== React

| Parameter | Type | Default | Description |
| --- | --- | --- | --- |
| `ref` | `RefObject<MapZoomRef \| null>` | — | `MapZoom` instance ref |

== Svelte

| Parameter | Type | Default | Description |
| --- | --- | --- | --- |
| `target?` | `() => ZoomCommandTarget` | Nearest `MapZoom` context | Getter for a bound `MapZoomHandle` or another command target |

Call `useMapZoom()` during initialization of a descendant component to use zoom from context. Pass a getter to control a `MapZoom` bound with `bind:this`.

== Solid

| Parameter | Type | Default | Description |
| --- | --- | --- | --- |
| `target?` | `Accessor<ZoomCommandTarget>` | Nearest `MapZoom` | Read the handle supplied by `onReady` when calling outside `MapZoom` |

Inside `MapZoom`, call `useMapZoom()` to read the nearest zoom commands.

:::

## Usage

:::tabs key:framework

== Vue

```vue
<script setup lang="ts">
import { useMapZoom } from '@d3-maps/vue'
import { easeCubicOut } from 'd3-ease'

const zoom = useMapZoom('zoomRef')
const transition = [
  // Wait first
  { delay: 150 },
  // Then animate the zoom
  { ease: easeCubicOut, duration: 500 },
]

function zoomIn() {
  zoom.scaleWith(0.5)
}

function zoomToCenter() {
  zoom.translateTo(0, 0, transition)
}

function resetZoom() {
  zoom.reset(transition)
}
</script>

<template>
  <button @click="zoomIn">
    Zoom in
  </button>
  <button @click="zoomToCenter">
    Center
  </button>
  <button @click="resetZoom">
    Reset
  </button>

  <MapZoom ref="zoomRef">
    <MapFeatures />
  </MapZoom>
</template>
```

== React

```tsx
import { MapZoom, MapFeatures, type MapZoomRef, useMapZoom } from '@d3-maps/react'
import { easeCubicOut } from 'd3-ease'
import { useRef } from 'react'

export function Example() {
  const zoomRef = useRef<MapZoomRef | null>(null)
  const zoom = useMapZoom(zoomRef)
  const transition = [
    // Wait first
    { delay: 150 },
    // Then animate the zoom
    { ease: easeCubicOut, duration: 500 },
  ]

  function zoomIn() {
    zoom.scaleWith(0.5)
  }

  function zoomToCenter() {
    zoom.translateTo(0, 0, transition)
  }

  function resetZoom() {
    zoom.reset(transition)
  }

  return (
    <>
      <button onClick={zoomIn}>
        Zoom in
      </button>
      <button onClick={zoomToCenter}>
        Center
      </button>
      <button onClick={resetZoom}>
        Reset
      </button>

      <MapZoom ref={zoomRef}>
        <MapFeatures />
      </MapZoom>
    </>
  )
}
```

== Svelte

```svelte
<script lang="ts">
  import { MapBase, MapFeatures, MapZoom, type MapData, type MapZoomHandle, useMapZoom } from '@d3-maps/svelte'
  import { easeCubicOut } from 'd3-ease'

  let { data }: { data: MapData } = $props()
  let zoomRef = $state<MapZoomHandle>()
  const zoom = useMapZoom(() => zoomRef)
  const transition = [
    // Wait first
    { delay: 150 },
    // Then animate the zoom
    { ease: easeCubicOut, duration: 500 },
  ]

  function zoomIn() {
    zoom.scaleWith(0.5)
  }

  function zoomToCenter() {
    zoom.translateTo(0, 0, transition)
  }

  function resetZoom() {
    zoom.reset(transition)
  }
</script>

<button type="button" onclick={zoomIn}>Zoom in</button>
<button type="button" onclick={zoomToCenter}>Center</button>
<button type="button" onclick={resetZoom}>Reset</button>

<MapBase>
  <MapZoom bind:this={zoomRef}>
    <MapFeatures {data} />
  </MapZoom>
</MapBase>
```

== Solid

```tsx
import { MapBase, MapFeatures, MapZoom, type MapData, type MapZoomHandle, useMapZoom } from '@d3-maps/solid'
import { easeCubicOut } from 'd3-ease'
import { createSignal } from 'solid-js'

export function Example(props: { data: MapData }) {
  const [zoomHandle, setZoomHandle] = createSignal<MapZoomHandle>()
  const zoom = useMapZoom(zoomHandle)
  const transition = [
    // Wait first
    { delay: 150 },
    // Then animate the zoom
    { ease: easeCubicOut, duration: 500 },
  ]

  function zoomIn() {
    zoom.scaleWith(0.5)
  }

  function zoomToCenter() {
    zoom.translateTo(0, 0, transition)
  }

  function resetZoom() {
    zoom.reset(transition)
  }

  return (
    <>
      <button onClick={zoomIn}>
        Zoom in
      </button>
      <button onClick={zoomToCenter}>
        Center
      </button>
      <button onClick={resetZoom}>
        Reset
      </button>

      <MapBase>
        <MapZoom onReady={setZoomHandle}>
          <MapFeatures data={props.data} />
        </MapZoom>
      </MapBase>
    </>
  )
}
```

:::

## Best Practice

- Use [MapZoom](/components/map-zoom) `transition` for a shared default command transition

## Examples

- [Programmatic Zoom](/examples/programmatic-zoom)
