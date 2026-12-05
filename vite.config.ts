import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';

// GitHub Pages project sites are served from /<repo>/ — the base path is injected by CI.
export default defineConfig({
  base: process.env.VITE_BASE ?? '/',
  plugins: [react()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
    chunkSizeWarningLimit: 1200,
    rollupOptions: {
      output: {
        manualChunks: {
          react: ['react', 'react-dom', 'react-router-dom'],
          supabase: ['@supabase/supabase-js'],
          docs: ['docx'],
        },
      },
    },
  },
  server: {
    host: '0.0.0.0',
    port: 5173,
    // The sandbox preview proxy serves the dev server from a *.e2b.app host.
    allowedHosts: true,
  },
});
