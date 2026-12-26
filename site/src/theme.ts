// All sites under <owner>.github.io share one localStorage, so the key names this one.
const KEY = 'ai-dev-digest-market:theme'

export function initTheme() {
  const saved = localStorage.getItem(KEY)
  const system = matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'
  document.documentElement.dataset.theme = saved === 'light' || saved === 'dark' ? saved : system
}

export function toggleTheme() {
  const theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'
  document.documentElement.dataset.theme = theme
  localStorage.setItem(KEY, theme)
}
