// Usage: pnpm optimize:images
// Creates WebP copies and keeps the originals until their references are updated.
import sharp from 'sharp'
import { readdirSync, statSync, existsSync } from 'node:fs'
import { join, extname } from 'node:path'

const DIRS = ['src/assets', 'public']
const MAX_WIDTH = 800
const QUALITY = 78

function* walk(dir) {
  if (!existsSync(dir)) return
  for (const name of readdirSync(dir)) {
    const full = join(dir, name)
    if (statSync(full).isDirectory()) yield* walk(full)
    else yield full
  }
}

let saved = 0
for (const dir of DIRS) {
  for (const file of walk(dir)) {
    if (!/\.(png|jpe?g)$/i.test(extname(file))) continue
    const out = file.replace(/\.\w+$/, '.webp')
    if (existsSync(out)) continue
    const info = await sharp(file).resize({ width: MAX_WIDTH, withoutEnlargement: true }).webp({ quality: QUALITY }).toFile(out)
    const before = statSync(file).size
    saved += before - info.size
    console.log(`${file} -> ${out}  ${(before / 1024).toFixed(0)}KB -> ${(info.size / 1024).toFixed(0)}KB`)
  }
}
console.log(`Saved ~${(saved / 1024).toFixed(0)} KiB`)
