import { fileURLToPath, URL } from 'node:url'

import tailwindcss from '@tailwindcss/vite'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [vue(), tailwindcss()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    // Listen on every interface inside the container; Compose publishes 3013.
    host: '0.0.0.0',
    port: 3013,
    strictPort: true,
    // The API is reached through this proxy, so the browser sees one origin (no CORS).
    // Keep the browser's Host header (localhost:3013): Rails' host authorization allows localhost.
    proxy: {
      '/api': {
        target: process.env.API_PROXY_TARGET ?? 'http://localhost:3000',
        changeOrigin: false,
      },
    },
  },
})
