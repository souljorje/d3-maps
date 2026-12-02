## Mesh

[MapMesh](/components/map-mesh) renders shared borders as one `<path>`. This avoids double-stroked edges that appear when every feature draws its own border.

The mesh layer requires TopoJSON. This example passes the same topology to `MapFeatures` and `MapMesh`.

:::tabs key:framework

== Vue

```vue{9} [vue]
<template>
  <MapBase
    :projection="geoEquirectangular"
  >
    <MapFeatures
      :data="data"
      :transformer="transformer"
    />
    <MapMesh :data="data" stroke="#fff" />
  </MapBase>
</template>
```

== React

```tsx{8} [react]
<MapBase
  projection={geoEquirectangular}
>
  <MapFeatures
    data={data}
    transformer={transformer}
  />
  <MapMesh data={data} stroke="#fff" />
</MapBase>
```

== Svelte

```svelte{6} [svelte]
<MapBase projection={geoEquirectangular}>
  <MapFeatures
    {data}
    {transformer}
  />
  <MapMesh {data} stroke="#fff" />
</MapBase>
```

== Solid

```tsx{8} [solid]
<MapBase
  projection={geoEquirectangular}
>
  <MapFeatures
    data={data}
    transformer={transformer}
  />
  <MapMesh data={data} stroke="#fff" />
</MapBase>
```

:::
