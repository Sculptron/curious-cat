import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig(({ mode }) => ({
  // The Android build ships its files inside the APK, so it gets its own
  // output folder and no service worker.
  build: { outDir: mode === 'android' ? 'dist-android' : 'dist' },
  plugins: [
    react(),
    VitePWA({
      disable: mode === 'android',
      registerType: 'autoUpdate',
      manifest: {
        name: 'Curious Cat',
        short_name: 'Curious Cat',
        description: 'True stories you’ll want to tell someone, and a cabinet to keep what you find.',
        theme_color: '#4A2145',
        background_color: '#4A2145',
        id: '/',
        start_url: '/',
        display: 'standalone',
        icons: [
          ...[192, 512].map((n) => ({ src: `icon-${n}.png`, sizes: `${n}x${n}`, type: 'image/png' })),
          { src: 'icon-mask-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        navigateFallbackDenylist: [/^\/(api|j)\//],
        // The cabinet and the page of every story come along at once. Their pictures follow as they are needed.
        globPatterns: ['**/*.{js,css,html}', 'cab/{door,board,drawer,things,shadows}.webp', 'j/{fonts,k}/*', 'cat/*.webp', 'art/cat-{peek,waving,idle,asleep,present,thinking,delighted}.webp'],
        // Drawings, sounds and letters are there at once the second time, and without a connection.
        runtimeCaching: [{ urlPattern: ({ url, sameOrigin }) => sameOrigin && /^\/(art|sounds|assets|cab|cat|j)\//.test(url.pathname), handler: 'StaleWhileRevalidate', options: { cacheName: 'drawings' } }],
      },
    }),
  ],
}))
