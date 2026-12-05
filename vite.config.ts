import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// GitHub Pages project site base path. Overridable for local/preview builds.
const base = process.env.VITE_BASE ?? '/Pymano/'

export default defineConfig({
  base,
  plugins: [react()],
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    sourcemap: false,
    chunkSizeWarningLimit: 1200,
  },
  // The sandbox proxies the dev server under a dynamic *.e2b.app host.
  server: { host: '0.0.0.0', port: 5173, allowedHosts: true },
  preview: { host: '0.0.0.0', port: 4173, allowedHosts: true },
} as never)
