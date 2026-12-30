import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  base: '/' ,  // âœ… Relative paths for hosting (GoDaddy/Hostinger)
  plugins: [react()],
  optimizeDeps: {
    exclude: ['lucide-react'], // âš¡ avoid optimize errors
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
    manifest: true, // âœ… build output folder
    assetsDir: 'assets', // âœ… keep assets inside /dist/assets
  },
})
