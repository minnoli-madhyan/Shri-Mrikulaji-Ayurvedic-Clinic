import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import seo from './scripts/vite-plugin-seo.mjs'
import { fileURLToPath, URL } from 'node:url'
import fs from 'node:fs'

// virtual:hi-core — only the Hindi sections the English home page shows (bilingual headline,
// treatment names). The full Hindi file is loaded on demand by src/i18n/index.js.
const HI_CORE_KEYS = ['hero', 'services']
const hiCore = () => ({
  name: 'hi-core',
  resolveId: (id) => (id === 'virtual:hi-core' ? '\0hi-core' : null),
  load(id) {
    if (id !== '\0hi-core') return null
    const file = fileURLToPath(new URL('./src/locales/hi/translation.json', import.meta.url))
    this.addWatchFile(file)
    const all = JSON.parse(fs.readFileSync(file, 'utf8'))
    return 'export default ' + JSON.stringify(Object.fromEntries(HI_CORE_KEYS.map((k) => [k, all[k]])))
  },
})

export default defineConfig({
  plugins: [react(), hiCore(), seo()],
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
