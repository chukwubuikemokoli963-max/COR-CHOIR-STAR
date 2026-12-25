import { routes } from './src/app/registry'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      injectRegister: 'script',
      manifest: {
        name: 'COR CHOIR',
        short_name: 'COR CHOIR',
        description: 'Chapel of Redemption Choir, UNIZIK Permanent Site',
        start_url: '/',
        display: 'standalone',
        theme_color: '#800020',
        background_color: '#FFFDF8',
        icons: [192, 512].map(size => ({
          src: '/note-' + size + '.png',
          sizes: size + 'x' + size,
          type: 'image/png',
        })),
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,woff2,png,svg,jpg,jpeg,webp}'],
        globIgnores: ['**/PdfScore-*.js'],
        navigateFallback: '/index.html',
        navigateFallbackAllowlist: routes.map(({ path }) => new RegExp("^" + path.replace(':scoreId', '[^/?]+') + "/?(?:[?].*)?$")),
        cleanupOutdatedCaches: true,
      },
    }),
  ],
})
