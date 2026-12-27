import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'com.sculptron.curiouscat',
  appName: 'Curious Cat',
  webDir: 'dist-android',
  backgroundColor: '#EE9F6E',
  plugins: {
    // Routes fetch() through native HTTP. The app's pages are served from
    // https://localhost inside the WebView, so a plain browser fetch to the
    // Vercel API would be blocked by CORS (the endpoints send no CORS headers).
    CapacitorHttp: { enabled: true },
    SystemBars: { insetsHandling: 'css', style: 'LIGHT' },
  },
}

export default config
