import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const API_PORT = process.env.API_PORT || 3001

// The API (server/index.js) listens on loopback only. changeOrigin must stay false so the
// browser's Host/Origin pair still matches when the API runs its same-origin (CSRF) check.
const apiProxy = {
  '/api': { target: `http://127.0.0.1:${API_PORT}`, changeOrigin: false },
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    host: '127.0.0.1',
    proxy: apiProxy,
  },
  preview: {
    host: '127.0.0.1',
    proxy: apiProxy,
  },
})
