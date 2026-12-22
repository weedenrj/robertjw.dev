import { readdir, realpath } from 'node:fs/promises'
import { mkdirSync, watch } from 'node:fs'

const dev = Bun.argv.includes('--dev')
const root = await realpath(import.meta.dir + '/public')
const designs = import.meta.dir + '/designs'
const redirects = new Map([
  ['/index.html', '/'],
  ['/resume/index.html', '/resume/'],
  ['/assets/Robert Weeden Resume July 2024.pdf', '/assets/Robert-Weeden-Resume.pdf'],
])

async function masonry(req: Request, url: URL) {
  const headers = new Headers(req.headers)
  headers.set('x-forwarded-host', url.host)
  headers.set('x-forwarded-proto', 'https')
  headers.delete('accept-encoding')
  try {
    return await fetch('http://masonry-review.railway.internal:3000' + url.pathname + url.search, {
      method: req.method, headers, body: req.body, redirect: 'manual', decompress: false,
    })
  } catch {
    return new Response('Bad gateway', { status: 502 })
  }
}

const server = Bun.serve({
  hostname: dev ? '127.0.0.1' : '0.0.0.0',
  port: Number(process.env.PORT ?? (dev ? 8765 : 8080)),
  development: dev,
  async fetch(req, server) {
    const url = new URL(req.url)
    if (url.hostname === 'robertjw.dev') {
      return Response.redirect('https://www.robertjw.dev' + url.pathname + url.search, 308)
    }
    let path: string
    try {
      path = decodeURIComponent(url.pathname)
    } catch {
      return new Response('Bad request', { status: 400 })
    }
    const redirect = redirects.get(path)
    if (redirect) return Response.redirect(redirect, 308)
    if (['/masonry', '/csv', '/api/auth/callback/google'].includes(path) || path.startsWith('/masonry/')) {
      return masonry(req, url)
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      return new Response(null, { status: 405, headers: { Allow: 'GET, HEAD' } })
    }
    const key = process.env.INDEXNOW_KEY
    if (key && key.length >= 8 && path === '/' + key + '.txt') return new Response(key)
    if (dev && path === '/__dev.js') return new Response(Bun.file(import.meta.dir + '/dev.js'))
    if (dev && path === '/__updates' && req.headers.get('origin') === url.origin && server.upgrade(req)) return

    if (['/factorioio', '/factorioio/', '/factorioio/index.html', '/beltprint/'].includes(path)) {
      return Response.redirect('/beltprint' + url.search, 308)
    }
    if (dev && path === '/__designs') {
      const files = await readdir(designs, { withFileTypes: true })
      const names = files.filter(f => f.isFile() && /^[\w-]+\.txt$/.test(f.name))
        .map(f => f.name.slice(0, -4)).sort()
      return Response.json(names, { headers: { 'Cache-Control': 'no-store' } })
    }
    if (dev && /^\/__designs\/[\w-]+\.txt$/.test(path)) {
      const file = await realpath(designs + path.slice('/__designs'.length)).catch(() => null)
      if (file?.startsWith(designs + '/')) return new Response(Bun.file(file))
      return new Response('Design not found', { status: 404 })
    }
    if (path === '/beltprint') path = '/factorioio/index.html'
    if (path.endsWith('/')) path += 'index.html'
    const file = await realpath(root + path).catch(() => null)
    if (file?.startsWith(root + '/')) {
      const asset = Bun.file(file)
      if (await asset.exists()) {
        if (dev && path.endsWith('.html')) {
          return new Response((await asset.text()).replace('</head>', '<script src="/__dev.js"></script></head>'),
            { headers: { 'Content-Type': 'text/html; charset=utf-8' } })
        }
        const headers = new Headers({ 'Content-Type': asset.type || 'application/octet-stream' })
        if (!dev && asset.size > 512 && /^(text\/|image\/svg|application\/xml)/.test(asset.type)) {
          headers.set('Vary', 'Accept-Encoding')
          if (req.headers.get('accept-encoding')?.split(',').some(value => value.trim() === 'gzip')) {
            headers.set('Content-Encoding', 'gzip')
            return new Response(Bun.gzipSync(await asset.bytes()), { headers })
          }
        }
        return new Response(asset, { headers })
      }
      if (await Bun.file(file + '/index.html').exists() && !url.pathname.startsWith('//')) {
        return Response.redirect(url.pathname + '/' + url.search, 308)
      }
    }
    return new Response('Not found', { status: 404 })
  },
  websocket: {
    open(ws) { ws.subscribe('changes') },
    message() {},
  },
})

if (dev) {
  mkdirSync(designs, { recursive: true })
  watch(designs, (_, file) => {
    if (file?.endsWith('.txt')) server.publish('changes', '/__designs/' + file)
  })
  watch(root, { recursive: true }, (_, file) => {
    if (file) server.publish('changes', '/' + file)
  })
}
console.log(server.url.href)
