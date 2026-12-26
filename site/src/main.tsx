import '@fontsource/ibm-plex-sans/400.css'
import '@fontsource/ibm-plex-sans/500.css'
import '@fontsource/ibm-plex-sans/600.css'
import '@fontsource/ibm-plex-sans/700.css'
import '@fontsource/ibm-plex-mono/400.css'
import '@fontsource/ibm-plex-mono/600.css'
import './styles.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App.tsx'
import { loadCatalog } from './catalog.ts'
import { t } from './i18n/en.ts'

document.documentElement.dataset.theme = localStorage.getItem('theme') ?? 'dark'

const root = createRoot(document.getElementById('root')!)
root.render(<p className="page dim">{t.loading}</p>)
loadCatalog().then(
  (catalog) => root.render(<StrictMode><App catalog={catalog} /></StrictMode>),
  (error) => {
    console.error(error)
    root.render(<p className="page" role="alert">{t.loadFailed}</p>)
  },
)
