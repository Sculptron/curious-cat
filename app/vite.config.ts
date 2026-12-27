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
        description: 'Ask anything. Learn it in a few minutes. Keep the card.',
        theme_color: '#EE9F6E',
        background_color: '#EE9F6E',
        display: 'standalone',
        icons: [192, 512].map((n) => ({ src: `icon-${n}.png`, sizes: `${n}x${n}`, type: 'image/png' })),
      },
    }),
  ],
}))
