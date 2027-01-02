import { env } from 'node:process'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import apkRelease from './src/data/apkRelease.json'
import { apkDownloadPlugin } from './scripts/vite-apk-download.js'

const isCapacitorBuild = env.CAPACITOR_BUILD === '1'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    !isCapacitorBuild && apkDownloadPlugin(apkRelease),
    !isCapacitorBuild && VitePWA({
      registerType: 'autoUpdate',
      workbox: {
        navigateFallbackDenylist: [/^\/downloads\//],
      },
      includeAssets: ['icon-192.png', 'icon-512.png'],
      manifest: {
        name: 'Meaple - Tu Directorio Local',
        short_name: 'Meaple',
        lang: 'es',
        description: 'Directorio y plataforma informativa local de Puntarenas',
        theme_color: '#E8621A',
        background_color: '#1a1a1a',
        display: 'standalone',
        start_url: '/',
        scope: '/',
        icons: [
          {
            src: '/icon-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any'
          },
          {
            src: '/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable'
          }
        ]
      }
    })
  ].filter(Boolean),
})
