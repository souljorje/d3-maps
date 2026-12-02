# @d3-maps/solid <img src="https://raw.githubusercontent.com/souljorje/d3-maps/refs/heads/main/packages/docs/public/d3-maps-logo.svg" alt ="d3-maps logo" width="20" height="20"> [![CI](https://github.com/souljorje/d3-maps/actions/workflows/ci.yml/badge.svg)](https://github.com/souljorje/d3-maps/actions/workflows/ci.yml) [![Netlify Status](https://api.netlify.com/api/v1/badges/619b15fb-c666-48ed-9715-894474c88e35/deploy-status)](https://d3-maps.netlify.app) [![@d3-maps/solid bundle size](https://img.shields.io/bundlephobia/minzip/%40d3-maps%2Fsolid?color=%2360a5fa)](https://bundlephobia.com/package/@d3-maps/solid)

Interactive SVG maps toolkit for Solid 2, powered by D3.

[**Docs**](https://d3-maps.netlify.app/guide) · [**Examples**](https://d3-maps.netlify.app/examples)

## Features

✨ Drop-in components, powerful defaults\
🧩 Zoom, drag, lines, markers, and more\
⚛️ Reactive rendering\
📱 Responsive by default\
🪶 Lightweight and tree-shakable\
🧑‍💻 Fully typed\
🗄️ SSR friendly\
🗺️ Supports TopoJSON and GeoJSON

## Install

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

## Usage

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

## License

MIT licensed. Copyright © 2026 Georgii Bukharov. See [LICENCE](./LICENCE) for more details.
