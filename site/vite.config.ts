import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  // Relative URLs work under https://<owner>.github.io/<repo>/ whatever the repo is called.
  base: './',
  plugins: [react()],
})
