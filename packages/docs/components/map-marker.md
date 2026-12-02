---
description: Component for D3 SVG map markers in React, Vue, Svelte and Solid
---

# MapMarker

Positions anything on the map based on coordinates

## Props

| Parameter | Type | Default | Description |
| --- | --- | --- | --- |
| `coordinates?` | `[number, number]` | — | Marker coordinates in `[longitude, latitude]` format. |
| `styles?` | [InteractionProps['styles']](/api/core/interaction#property-styles) | — | See [styling guide](/guide/core-concepts/#styling) |

## Usage

:::tabs key:framework

== Vue

```vue
<template>
  <MapBase>
    <MapFeatures :data="mapData" />
    <MapMarker
      v-for="item in cities"
      :key="item.city"
      :coordinates="[item.lon, item.lat]"
    >
      <text
        font-size="14"
        y="-8"
        text-anchor="middle"
        fill="darkorange"
      >{{ item.city }}</text>
      <circle
        fill="darkorange"
        r="3"
      />
    </MapMarker>
  </MapBase>
</template>
```

== React

```tsx
<MapBase>
  <MapFeatures data={mapData} />
  {cities.map((item) => (
    <MapMarker
      key={item.city}
      coordinates={[item.lon, item.lat]}
    >
      <text
        fontSize="16"
        y={-6}
        textAnchor="middle"
      >
        {item.city}
      </text>
      <circle
        fill="#ff6f26"
        r={3}
      />
    </MapMarker>
  ))}
</MapBase>
```

== Svelte

```svelte
<MapBase>
  <MapFeatures data={mapData} />
  {#each cities as item (item.city)}
    <MapMarker coordinates={[item.lon, item.lat]}>
      <text font-size="16" y="-6" text-anchor="middle">{item.city}</text>
      <circle fill="#ff6f26" r="3" />
    </MapMarker>
  {/each}
</MapBase>
```

== Solid

```tsx
import { For } from 'solid-js'

<MapBase>
  <MapFeatures data={mapData} />
  <For each={cities}>
    {(item) => (
      <MapMarker
        coordinates={[item.lon, item.lat]}
      >
        <text
          font-size="16"
          y={-6}
          text-anchor="middle"
        >
          {item.city}
        </text>
        <circle
          fill="#ff6f26"
          r={3}
        />
      </MapMarker>
    )}
  </For>
</MapBase>
```

:::

## Examples

- [Markers](/examples/markers)
- [Bubble Map](/examples/bubble-map)
