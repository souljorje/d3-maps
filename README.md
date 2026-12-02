# d3-maps <img src="https://raw.githubusercontent.com/souljorje/d3-maps/refs/heads/main/packages/docs/public/d3-maps-logo.svg" alt ="d3-maps logo" width="20" height="20"> [![CI](https://github.com/souljorje/d3-maps/actions/workflows/ci.yml/badge.svg)](https://github.com/souljorje/d3-maps/actions/workflows/ci.yml) [![Netlify Status](https://api.netlify.com/api/v1/badges/619b15fb-c666-48ed-9715-894474c88e35/deploy-status)](https://d3-maps.netlify.app) [![@d3-maps/vue bundle size](https://img.shields.io/bundlephobia/minzip/%40d3-maps%2Fvue?color=%2342b883&label=%40d3-maps%2Fvue)](https://www.npmjs.com/package/@d3-maps/vue) [![@d3-maps/react bundle size](https://img.shields.io/bundlephobia/minzip/%40d3-maps%2Freact?color=%2358c4dc&label=%40d3-maps%2Freact)](https://www.npmjs.com/package/@d3-maps/react) [![@d3-maps/svelte bundle size](https://img.shields.io/bundlephobia/minzip/%40d3-maps%2Fsvelte?color=%23ff3e00&label=%40d3-maps%2Fsvelte)](https://www.npmjs.com/package/@d3-maps/svelte) [![@d3-maps/solid bundle size](https://img.shields.io/bundlephobia/minzip/%40d3-maps%2Fsolid?color=%2360a5fa&label=%40d3-maps%2Fsolid)](https://www.npmjs.com/package/@d3-maps/solid)

Interactive SVG maps toolkit for React 19, Vue 3, Svelte 5 and Solid 2.

Build choropleths, markers, routes, bubble and zoomable maps with components powered by D3.

[**Docs**](https://d3-maps.netlify.app/guide) · [**Examples**](https://d3-maps.netlify.app/examples) · [**Migrate from react-simple-maps**](https://d3-maps.netlify.app/guide/migration-from-react-simple-maps)

## Features

✨ Drop-in components, powerful defaults  
🧩 Zoom, drag, lines, markers, and more  
⚛️ Reactive rendering  
📱 Responsive by default  
🪶 Lightweight and tree-shakable  
🧑‍💻 Fully typed  
🗄️ SSR friendly  
📑 TopoJSON and GeoJSON support  
🌐 Ready-to-use geo files

## Get started

### Vue

```bash
npm install @d3-maps/vue
```

<details>
  <summary>pnpm, bun, CDN</summary>
  
  ```bash
  pnpm add @d3-maps/vue
  ```

  ```bash
  bun add @d3-maps/vue
  ```

  ```html
  <script type="module">
    import { MapBase, MapFeatures } from 'https://esm.sh/@d3-maps/vue'
    import 'https://esm.sh/@d3-maps/vue/style.css'
  </script>
  ```
</details>

```vue
<script setup lang="ts">
import { MapBase, MapFeatures, MapZoom } from '@d3-maps/vue'

const { default: data } = await import('@d3-maps/atlas/world/countries/countries-110m')
</script>

<template>
  <MapBase>
    <MapZoom>
      <MapFeatures :data="data" />
    </MapZoom>
  </MapBase>
</template>
```

### React

```bash
npm install @d3-maps/react
```

<details>
  <summary>pnpm, bun, CDN</summary>
  
  ```bash
  pnpm add @d3-maps/react
  ```

  ```bash
  bun add @d3-maps/react
  ```

  ```html
  <script type="module">
    import { MapBase, MapFeatures } from 'https://esm.sh/@d3-maps/react'
    import 'https://esm.sh/@d3-maps/react/style.css'
  </script>
  ```
</details>

```tsx
import { use } from 'react'
import { MapBase, MapFeatures, MapZoom } from '@d3-maps/react'

const worldPromise = import('@d3-maps/atlas/world/countries')
  .then((m) => m.default)

export function MapView() {
  const world = use(worldPromise)

  return (
    <MapBase>
      <MapZoom>
        <MapFeatures data={world} />
      </MapZoom>
    </MapBase>
  )
}
```

### Svelte

```bash
npm install @d3-maps/svelte
```

<details>
  <summary>pnpm, bun, CDN</summary>

  ```bash
  pnpm add @d3-maps/svelte
  ```

  ```bash
  bun add @d3-maps/svelte
  ```

  ```html
  <link rel="stylesheet" href="https://esm.sh/@d3-maps/svelte/style.css?raw">
  <script type="module">
    import { mount } from 'https://esm.sh/svelte@5'
    import { MapBase, MapFeatures } from 'https://esm.sh/@d3-maps/svelte?deps=svelte@5'
  </script>
  ```
</details>

The example uses map data from `@d3-maps/atlas`.

```svelte
<script lang="ts">
  import '@d3-maps/svelte/style.css'
  import data from '@d3-maps/atlas/world/countries/countries-110m'
  import { MapBase, MapFeatures, MapZoom } from '@d3-maps/svelte'
</script>

<MapBase>
  <MapZoom>
    <MapFeatures {data} />
  </MapZoom>
</MapBase>
```

### Solid

```bash
npm install @d3-maps/solid solid-js@^2 @solidjs/web@^2
```

<details>
  <summary>pnpm, bun, CDN</summary>

  ```bash
  pnpm add @d3-maps/solid solid-js@^2 @solidjs/web@^2
  ```

  ```bash
  bun add @d3-maps/solid solid-js@^2 @solidjs/web@^2
  ```

  ```html
  <link rel="stylesheet" href="https://esm.sh/@d3-maps/solid/style.css">
  <script type="importmap">
  {
    "imports": {
      "solid-js": "https://esm.sh/solid-js@2",
      "@solidjs/web": "https://esm.sh/@solidjs/web@2?external=solid-js",
      "@d3-maps/solid": "https://esm.sh/@d3-maps/solid?external=solid-js,@solidjs/web"
    }
  }
  </script>
  <script type="module">
    import { render } from '@solidjs/web'
    import { MapBase, MapFeatures } from '@d3-maps/solid'
  </script>
  ```
</details>

Install `@d3-maps/atlas` for the map data used in this example.

```tsx
import world from '@d3-maps/atlas/world/countries/countries-110m'
import { MapBase, MapFeatures, MapZoom } from '@d3-maps/solid'
import '@d3-maps/solid/style.css'

export function MapView() {
  return (
    <MapBase>
      <MapZoom>
        <MapFeatures data={world} />
      </MapZoom>
    </MapBase>
  )
}
```

## When to use

| Case | Support | Notes |
|---|:---:|---|
| Interactive SVG maps | ✅ | Choropleth, bubble, heatmap, etc |
| Components API | ✅ | React, Vue, Svelte and Solid packages |
| GeoJSON/TopoJSON rendering | ✅ | Geographic data to SVG |
| Markers, lines, annotations | ✅ | Framework-native components |
| Zoomable maps | ✅ | Mobile & desktop zoom and pan |
| Low-level map rendering | ⚠️ | Use D3.js for full control |
| Full chart workflow | ❌ | Use amCharts, Highcharts or Plot |
| Real-world map apps | ❌ | Use Leaflet or MapLibre |
| Data-heavy 3D maps | ❌ | Use MapLibre |

## Development

```bash
pnpm install
pnpm build
pnpm build:docs
pnpm dev
```

## Contributing

See the [Contributing Guide](CONTRIBUTING.md)

## Inspired by

[react-simple-maps](https://github.com/zcreativelabs/react-simple-maps)  
[Observable Plot](https://observablehq.com/plot/)

## License

MIT licensed. Copyright © 2026 Georgii Bukharov. See [LICENCE](./LICENCE) for more details.
