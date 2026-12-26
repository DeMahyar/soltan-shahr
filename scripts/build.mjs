import { build } from 'esbuild'
import { cp, mkdir, copyFile, readFile, writeFile, readdir } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import sharp from 'sharp'

await mkdir('dist', { recursive: true })
await cp('web', 'dist', { recursive: true })
// Art may be stored as base64 text (web/art/*.webp.b64) when binary files
// cannot be pushed; decode those back to .webp for the build.
for (const name of await readdir('dist/art')) {
  if (name.endsWith('.webp.b64')) {
    const b64 = await readFile('dist/art/' + name, 'utf8')
    await writeFile('dist/art/' + name.slice(0, -4), Buffer.from(b64, 'base64'))
    await import('node:fs/promises').then((fs) => fs.rm('dist/art/' + name))
  }
}
await Promise.all(
  [512, 192].map((w) =>
    sharp('web/crown.svg', { density: 320 })
      .resize(w)
      .png()
      .toFile(w === 512 ? 'dist/icon.png' : 'dist/small.png'),
  ),
)
await copyFile(
  'node_modules/@fontsource-variable/vazirmatn/files/vazirmatn-arabic-wght-normal.woff2',
  'dist/vazir.woff2',
)
await copyFile('node_modules/@fontsource-variable/vazirmatn/LICENSE', 'dist/font-license.txt')
await build({
  entryPoints: ['src/main.js'],
  bundle: true,
  format: 'iife',
  target: 'chrome92',
  outfile: 'dist/game.js',
  minify: true,
})
const list = [
  './',
  'index.html',
  'game.js',
  'game.css',
  'manifest.webmanifest',
  'vazir.woff2',
  'icon.png',
  'small.png',
  ...(await readdir('web/art')).map((v) => 'art/' + v.replace(/\.b64$/, '')),
]
const hash = createHash('sha256')
for (const x of list.slice(1)) hash.update(await readFile('dist/' + x))
await writeFile(
  'dist/sw.js',
  `
const version='soltan-${hash.digest('hex').slice(0, 12)}'
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const store=await caches.open(version)
 await store.addAll(${JSON.stringify(list)})
 await self.skipWaiting()
})()))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 await Promise.all((await caches.keys()).filter(k=>k.startsWith('soltan-')&&k!==version).map(k=>caches.delete(k)))
 await self.clients.claim()
})()))
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return
 e.respondWith((async()=>{
  const store=await caches.open(version)
  return (await store.match(e.request,{ignoreSearch:true}))||fetch(e.request)
 })())
})
`,
)
console.log('Web assets ready in dist/')
