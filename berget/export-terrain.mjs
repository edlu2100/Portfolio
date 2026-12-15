import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'
import { createServer } from 'vite'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'

// Three's binary exporter uses FileReader in browsers.
globalThis.FileReader ??= class {
  readAsArrayBuffer(blob) {
    blob.arrayBuffer().then(buffer => { this.result = buffer; this.onloadend?.() }, error => this.onerror?.(error))
  }
}

const cacheDir = await mkdtemp(join(tmpdir(), 'berget-terrain-'))
const vite = await createServer({ configFile: false, cacheDir, optimizeDeps: { noDiscovery: true }, server: { middlewareMode: true, ws: false }, appType: 'custom' })
try {
  const { createTerrain } = await vite.ssrLoadModule('/src/mountain/terrain.ts')
  const terrain = createTerrain(9)
  terrain.name = 'Berget Terrain'
  const glb = await new GLTFExporter().parseAsync(terrain, { binary: true })
  const asset = gzipSync(Buffer.from(glb), { level: 9 })
  await writeFile(new URL('../public/berget-terrang.glb.gz', import.meta.url), asset)
  console.log(`Terrain exported as GLB (${asset.byteLength} bytes gzipped)`)
} finally {
  await vite.close()
  await rm(cacheDir, { recursive: true, force: true })
}
