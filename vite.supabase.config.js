import { defineConfig, loadEnv, mergeConfig } from 'vite'
import { cwd } from 'node:process'
import { Readable } from 'node:stream'
import base from './vite.config.js'
import { origenApiMeaple as api } from './src/api/apiPublicada.js'

const origin = 'http://localhost:5174'

// Solo el servidor de desarrollo reenvía las solicitudes de esta aplicación a la API de producción.
function apiPublicada(server) {
  server.middlewares.use(async (req, res, next) => {
    if (!req.url.startsWith('/api/v1/')) return next()
    if (req.headers.host !== 'localhost:5174' ||
        (req.headers.origin && req.headers.origin !== origin) ||
        req.headers['sec-fetch-site'] === 'cross-site') {
      res.writeHead(403).end()
      return
    }
    const destino = new URL(api + req.url)
    if (destino.origin !== api || !destino.pathname.startsWith('/api/v1/')) {
      res.writeHead(400).end()
      return
    }
    const headers = new Headers()
    for (const key of ['authorization', 'content-type', 'accept', 'idempotency-key']) {
      if (req.headers[key]) headers.set(key, req.headers[key])
    }
    try {
      const upstream = await fetch(destino, {
        method: req.method,
        headers,
        body: ['GET', 'HEAD'].includes(req.method) ? undefined : req,
        duplex: 'half',
        redirect: 'error',
        signal: AbortSignal.timeout(120000),
      })
      res.statusCode = upstream.status
      res.setHeader('Cache-Control', 'no-store')
      for (const key of ['content-type', 'retry-after']) {
        if (upstream.headers.has(key)) res.setHeader(key, upstream.headers.get(key))
      }
      if (!upstream.body) return res.end()
      Readable.fromWeb(upstream.body).on('error', () => res.destroy()).pipe(res)
    } catch {
      res.writeHead(502, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify({ message: 'No se pudo conectar con la API publicada de Meaple.' }))
    }
  })
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, cwd())
  if (!env.VITE_SUPABASE_URL || !env.VITE_SUPABASE_ANON_KEY?.startsWith('sb_publishable_')) {
    throw new Error('Revisá la URL y la clave publicable en .env.supabase.local')
  }

  return mergeConfig(base, {
    define: { 'import.meta.env.VITE_API_URL': JSON.stringify('/api/v1') },
    server: { host: 'localhost', port: 5174, strictPort: true, cors: false },
    plugins: [{ name: 'meaple-api-publicada', configureServer: apiPublicada }],
  })
})
