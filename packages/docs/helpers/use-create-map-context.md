---
description: Helpers for creating and reusing shared D3 SVG map context outside the root map component with React, Vue, Svelte and Solid
---

# useCreateMapContext

Creates a reusable map context in the parent

Use it when `MapBase` and sibling UI should share the same resolved map state

## Return value

| Adapter | Type |
| --- | --- |
| `@d3-maps/vue` | `ComputedRef<`[MapContext](/api/core/map#mapcontext)`>` |
| `@d3-maps/react` | [MapContext](/api/core/map#mapcontext) |
| `@d3-maps/svelte` | [MapContext](/api/core/map#mapcontext) from `makeMapContext` |

See [MapContext API](/api/core/map#mapcontext)

## Parameters

| Parameter | Type | Default | Description |
| --- | --- | --- | --- |
| `config?` | [MapProps](/api/core/map#mapprops) | `—` | When `context` is not provided, has same props as [MapBase](/components/map-base) |
| `context?` | [MapContext](/api/core/map#mapcontext) | `—` | Optional existing context to reuse instead of creating a new one |

## Usage

Create the context once in the parent, pass it to sibling UI by prop, and pass the same object into `MapBase`

:::tabs key:framework

== Vue

```vue
<script setup lang="ts">
import { computed } from 'vue'
import {
  useCreateMapContext,
  type MapData,
} from '@d3-maps/vue'

const props = defineProps<{
  data: MapData
}>()

const context = useCreateMapContext(computed(() => ({
  width: 420,
})))
</script>

<template>
  <Toolbar :context="context" />
  <MapBase :context="context">
    <MapFeatures :data="props.data" />
  </MapBase>
</template>
```

== React

```tsx
import {
  MapBase,
  MapFeatures,
  useCreateMapContext,
  type MapData,
} from '@d3-maps/react'

export function Example({ data }: { data: MapData }) {
  const context = useCreateMapContext({
    width: 420,
  })

  return (
    <>
      <Toolbar context={context} />
      <MapBase context={context}>
        <MapFeatures data={data} />
      </MapBase>
    </>
  )
}
```

== Svelte

Svelte exports `makeMapContext` for this use case.

```svelte
<script lang="ts">
  import { makeMapContext, MapBase, MapFeatures, type MapData } from '@d3-maps/svelte'
  import Toolbar from './Toolbar.svelte'

  let { data }: { data: MapData } = $props()
  const context = makeMapContext({ width: 420 })
</script>

<Toolbar {context} />
<MapBase {context}>
  <MapFeatures {data} />
</MapBase>
```

== Solid

Solid exposes `makeMapContext` for this use case. Wrap it in `createMemo` when its inputs are reactive.

```tsx
import { makeMapContext, MapBase, MapFeatures, type MapData } from '@d3-maps/solid'

export function Example(props: { data: MapData }) {
  const context = makeMapContext({ width: 420 })

  return (
    <>
      <Toolbar context={context} />
      <MapBase context={context}>
        <MapFeatures data={props.data} />
      </MapBase>
    </>
  )
}
```

:::

If neither `config` nor `context` is provided, the helper creates a context from map defaults

## Best Practice

- Create the context in the parent when controls, toolbars, or other sibling UI need the same map context as `MapBase`
- Use [useMapContext](/helpers/use-map-context) inside custom layers rendered under `MapBase`
- Use `MapBase` slot, render-prop, or snippet context when that already gives you what you need

## Examples

- [Programmatic Zoom](/examples/programmatic-zoom)
