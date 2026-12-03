import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import seo from './scripts/vite-plugin-seo.mjs'
import { fileURLToPath, URL } from 'node:url'

export default defineConfig({
  plugins: [react(), seo()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          react: ['react', 'react-dom', 'react-router-dom'],
          motion: ['framer-motion'],
          supabase: ['@supabase/supabase-js'],
        },
      },
    },
  },
})
