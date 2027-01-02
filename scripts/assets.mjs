import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { build } from 'esbuild'
const outdir = 'public/assets'
await mkdir(outdir, { recursive: true })
const styles = ['global', 'home', 'academic', 'responsive', 'motion']
const parts = await Promise.all(
  styles.map((name) => readFile('src/styles/' + name + '.css', 'utf8')),
)
await writeFile(outdir + '/horizon.css', parts.join('\n'))
await build({
  entryPoints: { index: 'src/scripts/horizon/index.ts', cv: 'src/scripts/cv.ts' },
  bundle: true,
  format: 'esm',
  target: 'es2020',
  outdir,
  minifyWhitespace: true,
})
