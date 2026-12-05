import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base matches the GitHub Pages repo name (see CLAUDE.md §12)
export default defineConfig({
  base: '/pebl-hrconnect-embed/',
  plugins: [react()],
})
