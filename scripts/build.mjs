import { build } from 'esbuild'
import { cp, mkdir, readFile, writeFile, readdir } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import sharp from 'sharp'

await mkdir('dist', { recursive: true })
await cp('web', 'dist', { recursive: true })
// Binary assets may be stored as base64 text (*.b64) when binary files
// cannot be pushed; decode them back during build.
import { rm } from 'node:fs/promises'
for (const dir of ['dist/art', 'dist/audio']) {
  for (const name of await readdir(dir)) {
    if (name.endsWith('.b64')) {
      const b64 = await readFile(dir + '/' + name, 'utf8')
      await writeFile(dir + '/' + name.slice(0, -4), Buffer.from(b64, 'base64'))
      await rm(dir + '/' + name)
    }
  }
}
try {
  const b64 = await readFile('dist/vazir.woff2.b64', 'utf8')
  await writeFile('dist/vazir.woff2', Buffer.from(b64, 'base64'))
  await rm('dist/vazir.woff2.b64')
} catch {}
await Promise.all(
  [512, 192].map((w) =>
    sharp('web/crown.svg', { density: 320 })
      .resize(w)
      .png()
      .toFile(w === 512 ? 'dist/icon.png' : 'dist/small.png'),
  ),
)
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
  ...(await readdir('web/audio')).map((v) => 'audio/' + v.replace(/\.b64$/, '')),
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
 await store.addAll(${JSON.stringify(list.filter((f) => f !== 'art/night.webp'))})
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
  const cached=await store.match(e.request,{ignoreSearch:true})
  if(cached)return cached
  if(new URL(e.request.url).pathname.endsWith('/art/night.webp')){
    try{const img=await fetch(e.request);if(img.ok){await store.put(e.request,img.clone());return img}}catch{}
    return store.match('art/iranstreet.webp')
  }
  return fetch(e.request)
 })())
})
`,
)
console.log('Web assets ready in dist/')
