import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    // El único chunk grande es el del club 3D (three.js), que solo se descarga al ir a reservar
    chunkSizeWarningLimit: 1000,
  },
  server: {
    // En desarrollo, las peticiones a /api se redirigen al backend (así no hace falta CORS)
    proxy: {
      '/api': 'http://localhost:8080',
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    css: false,
  },
})
