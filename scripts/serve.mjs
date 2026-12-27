import './build.mjs'
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname } from 'node:path'
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.mp3': 'audio/mpeg',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css',
  '.woff2': 'font/woff2',
  '.webmanifest': 'application/manifest+json',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain',
}
const port = Number(process.env.PORT || 3000)
createServer(async (req, res) => {
  try {
    const path = new URL(req.url, 'http://localhost').pathname
    const asset = path === '/' ? '/index.html' : path
    if (!/^\/((art|audio)\/)?[a-zA-Z0-9._-]+$/.test(asset) || !mime[extname(asset)]) throw new Error()
    const bytes = await readFile('dist' + asset)
    res.writeHead(200, {
      'Content-Type': mime[extname(asset)],
      'Cache-Control': 'no-cache',
      'X-Content-Type-Options': 'nosniff',
    })
    res.end(bytes)
  } catch {
    res.writeHead(404)
    res.end()
  }
}).listen(port, '0.0.0.0', () => console.log('Listening on ' + port))
