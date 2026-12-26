import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { t } from './src/i18n/en.ts'

export default defineConfig({
  // Relative URLs work under https://<owner>.github.io/<repo>/ whatever the repo is called.
  base: './',
  plugins: [
    react(),
    {
      name: 'html-texts',
      transformIndexHtml: (html) =>
        html.replace(/%(siteTitle|siteDescription|feedDescription|noScript)%/g, (_, key: 'siteTitle') => t[key]),
    },
  ],
})
