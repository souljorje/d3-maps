# @d3-maps/svelte <img src="https://raw.githubusercontent.com/souljorje/d3-maps/refs/heads/main/packages/docs/public/d3-maps-logo.svg" alt ="d3-maps logo" width="20" height="20"> [![CI](https://github.com/souljorje/d3-maps/actions/workflows/ci.yml/badge.svg)](https://github.com/souljorje/d3-maps/actions/workflows/ci.yml) [![Netlify Status](https://api.netlify.com/api/v1/badges/619b15fb-c666-48ed-9715-894474c88e35/deploy-status)](https://d3-maps.netlify.app) [![@d3-maps/svelte bundle size](https://img.shields.io/bundlephobia/minzip/%40d3-maps%2Fsvelte?color=%23ff3e00)](https://bundlephobia.com/package/@d3-maps/svelte)

Interactive SVG maps toolkit for Svelte 5, powered by D3. Requires Svelte 5.20 or later within Svelte 5.

[**Docs**](https://d3-maps.netlify.app/guide) · [**Examples**](https://d3-maps.netlify.app/examples)

## Features

- Drop-in components with defaults for interactive maps
- Zoom, drag, lines, markers, and annotations
- Reactive SVG rendering and responsive sizing
- Tree-shakable ESM and TypeScript declarations
- Server-side rendering and hydration
- TopoJSON and GeoJSON support

## Install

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

## Usage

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

## License

MIT licensed. Copyright © 2026 Georgii Bukharov. See [LICENCE](./LICENCE) for more details.
