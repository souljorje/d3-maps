import { copyFile, readdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

import ts from 'typescript'

import { createTsDownConfig } from '../../tsdown.config.ts'

function hasNamedExports(file: string, source: string): boolean {
  const declaration = ts.createSourceFile(file, source, ts.ScriptTarget.Latest)
  return declaration.statements.some((statement) => {
    if (ts.isExportDeclaration(statement)) {
      const clause = statement.exportClause
      if (!clause) return true
      if (ts.isNamespaceExport(clause)) return clause.name.text !== 'default'
      return clause.elements.some(({ name }) => name.text !== 'default')
    }
    const modifiers = ts.canHaveModifiers(statement) ? ts.getModifiers(statement) : undefined
    return modifiers?.some(({ kind }) => kind === ts.SyntaxKind.ExportKeyword)
      && !modifiers.some(({ kind }) => kind === ts.SyntaxKind.DefaultKeyword)
  })
}

export default {
  ...createTsDownConfig({ tsconfig: './tsconfig.build.json', dts: false }),
  exports: false,
  entry: ['src/index.ts', 'src/context.ts'],
  unbundle: true,
  clean: false,
  deps: { neverBundle: [/\.svelte$/] },
  hooks: {
    'build:done': async () => {
      await copyFile('../core/src/style.css', 'dist/style.css')

      // NodeNext resolves .svelte imports in ESM declarations via .d.svelte.ts.
      // A .svelte.js specifier points TypeScript to the canonical .svelte.d.ts.
      const componentsDir = 'dist/components'
      for (const file of await readdir(componentsDir)) {
        if (!file.endsWith('.svelte.d.ts')) continue
        const nodeNextDeclaration = file.replace(/\.svelte\.d\.ts$/, '.d.svelte.ts')
        const specifier = JSON.stringify(`./${file.replace(/\.d\.ts$/, '.js')}`)
        const source = await readFile(join(componentsDir, file), 'utf8')
        const namedExports = hasNamedExports(file, source) ? ` export * from ${specifier};` : ''
        await writeFile(join(componentsDir, nodeNextDeclaration), `export { default } from ${specifier};${namedExports}\n`)
      }
    },
  },
}
