import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

function normalizeBase(value?: string): string {
  const trimmed = (value ?? '/').trim();
  if (!trimmed || trimmed === '/') return '/';
  const withLeading = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  return withLeading.endsWith('/') ? withLeading : `${withLeading}/`;
}

// Supports root hosting (localhost, Vercel) by default and subpath hosting
// (e.g. GitHub Pages via VITE_BASE_PATH=/gfctesting/).
const base = normalizeBase(process.env.VITE_BASE_PATH);

// https://vitejs.dev/config/
export default defineConfig({
  base,
  plugins: [react()],
  optimizeDeps: {
    exclude: ['lucide-react'],
  },
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true,
      },
    },
  },
  build: {
    outDir: 'dist',
    manifest: true,
    assetsDir: 'assets',
    // Emit every imported asset into dist/assets and manifest.json so SSR
    // prerendering can map all assets consistently (avoids unmapped <=4KB files).
    assetsInlineLimit: 0,
  },
})
