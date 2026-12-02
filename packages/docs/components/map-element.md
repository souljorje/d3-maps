---
description: Low-level interactive SVG path or group primitive for custom D3 map layers in React, Vue, Svelte and Solid
---

# MapElement

Renders a single interactive SVG element.

Use it directly when you already have a path string or when you want to take full control over how features from `MapFeatures` are rendered.

## Props

| Parameter | Type | Default | Description |
| --- | --- | --- | --- |
| `d?` | `string` | — | Path data for the default `path` mode |
| `tag?` | `'path' \| 'g'` | `'path'` | Render a `path` or interactive `g` |
| `styles?` | [InteractionProps['styles']](/api/core/interaction#property-styles) | — | Interaction-state styles, see [styling guide](/guide/core-concepts/#styling) |

Use native SVG attrs like `fill`, `stroke`, `role`, `aria-label`, and `tabindex` / `tabIndex` directly on `MapElement`.

## Usage

:::tabs key:framework

== Vue

```vue
<template>
  <MapBase>
    <MapFeatures
      :data="mapData"
      #default="{ features }"
    >
      <MapElement
        v-for="feature in features"
        :key="feature.key"
        :d="feature.d"
        fill="darkorange"
        :styles="{
          default: { opacity: 0.9 },
          focus: { stroke: 'darkgreen' },
          hover: { opacity: 0.8 },
        }"
        role="button"
        :aria-label="String(feature.properties.name ?? 'Object')"
        tabindex="0"
      />
    </MapFeatures>
  </MapBase>
</template>
```

== React

```tsx
<MapBase>
  <MapFeatures data={mapData}>
    {({ features }) =>
      features.map((feature) => (
        <MapElement
          key={feature.key}
          d={feature.d}
          fill="darkorange"
          styles={{
            default: { opacity: 0.9 },
            focus: { stroke: 'darkgreen' },
            hover: { opacity: 0.8 },
          }}
          role="button"
          aria-label={String(feature.properties.name ?? 'Object')}
          tabIndex={0}
        />
      ))
    }
  </MapFeatures>
</MapBase>
```

== Svelte

```svelte
<MapBase>
  <MapFeatures data={mapData}>
    {#snippet children({ features })}
      {#each features as feature (feature.key)}
        <MapElement
          d={feature.d}
          fill="darkorange"
          styles={{
            default: 'opacity: 0.9',
            focus: 'stroke: darkgreen',
            hover: 'opacity: 0.8',
          }}
          role="button"
          aria-label={String(feature.properties.name ?? 'Object')}
          tabindex={0}
        />
      {/each}
    {/snippet}
  </MapFeatures>
</MapBase>
```

== Solid

```tsx
import { For } from 'solid-js'

<MapBase>
  <MapFeatures data={mapData}>
    {({ features }) => (
      <For each={features()} keyed={(feature) => feature.key}>
        {(feature) => (
          <MapElement
            d={feature().d}
            fill="darkorange"
            styles={{
              default: { opacity: 0.9 },
              focus: { stroke: 'darkgreen' },
              hover: { opacity: 0.8 },
            }}
            role="button"
            aria-label={String(feature().properties.name ?? 'Object')}
            tabindex={0}
          />
        )}
      </For>
    )}
  </MapFeatures>
</MapBase>
```

:::

## Helpers

- See [useInteraction](/helpers/use-interaction)
