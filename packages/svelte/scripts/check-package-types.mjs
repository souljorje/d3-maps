import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { execPath } from 'node:process'

const require = createRequire(import.meta.url)

function pack(directory, destination) {
  const { name, version } = JSON.parse(readFileSync(new URL('package.json', directory), 'utf8'))
  execFileSync('pnpm', ['pack', '--pack-destination', destination], { cwd: directory })
  return `file:./${name.slice(1).replace('/', '-')}-${version}.tgz`
}

const consumer = mkdtempSync(join(tmpdir(), 'd3-maps-package-types-'))
try {
  const core = pack(new URL('../../core/', import.meta.url), consumer)
  const svelte = pack(new URL('../', import.meta.url), consumer)
  writeFileSync(join(consumer, 'package.json'), JSON.stringify({
    private: true,
    type: 'module',
    dependencies: {
      '@d3-maps/core': core,
      '@d3-maps/svelte': svelte,
      svelte: require('svelte/package.json').version,
    },
  }))
  // Resolve the adapter's transitive core dependency from this build as well.
  writeFileSync(join(consumer, 'pnpm-workspace.yaml'), `overrides:\n  '@d3-maps/core': '${core}'\n`)
  execFileSync('pnpm', ['install', '--ignore-scripts', '--no-frozen-lockfile', '--prefer-offline'], {
    cwd: consumer,
    stdio: 'inherit',
  })

  writeFileSync(join(consumer, 'index.ts'), `
import type { ComponentProps } from 'svelte'
import { MapBase, MapZoom, useMapZoom } from '@d3-maps/svelte'

const mapProps: ComponentProps<typeof MapBase> = { width: 640 }
const zoomProps: ComponentProps<typeof MapZoom> = { minZoom: 1 }
// @ts-expect-error MapBase expects a numeric width.
const invalidMapProps: ComponentProps<typeof MapBase> = { width: '640' }
// @ts-expect-error MapZoom expects a numeric minimum scale.
const invalidZoomProps: ComponentProps<typeof MapZoom> = { minZoom: '1' }

const zoom = useMapZoom(() => undefined)
zoom.scaleTo(2, false)
// @ts-expect-error The zoom command expects a number or a scale callback.
zoom.scaleTo('2', false)
`)

  for (const [moduleResolution, module] of [['NodeNext', 'NodeNext'], ['Bundler', 'ESNext']]) {
    console.log(`Checking packed Svelte types with ${moduleResolution} resolution`)
    writeFileSync(join(consumer, 'tsconfig.json'), JSON.stringify({
      compilerOptions: { moduleResolution, module, target: 'ES2022', strict: true, skipLibCheck: false },
      files: ['index.ts'],
    }))
    execFileSync(execPath, [require.resolve('typescript/bin/tsc'), '--noEmit'], {
      cwd: consumer,
      stdio: 'inherit',
    })
    console.log(`Packed Svelte types passed with ${moduleResolution} resolution`)
  }
} finally {
  rmSync(consumer, { recursive: true, force: true })
}
