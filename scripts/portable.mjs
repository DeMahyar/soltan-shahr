import { readFile, readdir, mkdir, writeFile } from 'node:fs/promises'
const read = (path, enc = 'utf8') => readFile('dist/' + path, enc)
const url = async (path, mime) => 'data:' + mime + ';base64,' + (await read(path, 'base64'))
const art = {}
for (const item of await readdir('dist/art')) {
  art[item.slice(0, -5)] = await url('art/' + item, 'image/webp')
}
const css = (await read('game.css')).replaceAll(
  'url(vazir.woff2)',
  'url(' + (await url('vazir.woff2', 'font/woff2')) + ')',
)
const game = await read('game.js')
const html = (await read('index.html'))
  .replace(/<link[^>]+>/g, '')
  .replace('</head>', () => '<link rel="icon" href="data:,"><style>' + css + '</style></head>')
  .replace(
    '<script src="./game.js" defer></script>',
    () => '<script>window.localArt=' + JSON.stringify(art) + ';' + game + '</script>',
  )
await mkdir('build', { recursive: true })
await writeFile('build/SoltanShahr.html', html + '\n<!--\n' + (await read('font-license.txt')) + '\n-->')
console.log('Portable single-file game ready')
