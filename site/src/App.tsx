import { useEffect, useMemo, useRef, useState } from 'react'
import type { Catalog } from './catalog.ts'
import { t } from './i18n/en.ts'
import { Palette } from './Palette.tsx'
import { navigate, searchHref, useRoute } from './router.ts'
import { keywordProvider } from './search.ts'
import { ArtifactDetail, PluginDetail } from './screens/Detail.tsx'
import { Graph } from './screens/Graph.tsx'
import { Home } from './screens/Home.tsx'
import { CollectionDetail, Collections, GettingStarted, WhatsNew } from './screens/Pages.tsx'
import { Search } from './screens/Search.tsx'

export function App({ catalog }: { catalog: Catalog }) {
  const { screen, id, params } = useRoute()
  const provider = useMemo(() => keywordProvider(catalog.entries), [catalog])
  const [palette, setPalette] = useState(false)
  const main = useRef<HTMLElement>(null)
  const { repo, version } = catalog.marketplace
  const repoUrl = `https://github.com/${repo}`

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setPalette((open) => !open)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => {
    const heading = main.current!.querySelector('h1')?.textContent
    document.title = screen && heading ? `${heading} · ${t.siteTitle}` : t.siteTitle
    // Move screen readers and Tab to the new page, but never away from someone typing.
    if (!(document.activeElement instanceof HTMLInputElement)) main.current!.focus({ preventScroll: true })
  }, [screen, id])

  function toggleTheme() {
    const theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'
    document.documentElement.dataset.theme = theme
    localStorage.setItem('theme', theme)
  }

  function onSearch(query: string) {
    const searching = screen === 'search'
    const next = new URLSearchParams(searching ? params : undefined)
    next.set('q', query)
    navigate(searchHref(next), searching)
  }

  function page() {
    const entry = catalog.entries.find((item) => item.id === (screen === 'plugin' ? `plugin:${id}` : id))
    const collection = catalog.collections.find((item) => item.id === id)
    if (screen === '') return <Home catalog={catalog} />
    if (screen === 'search') return <Search catalog={catalog} provider={provider} params={params} />
    if (screen === 'plugin' && entry) return <PluginDetail key={id} catalog={catalog} plugin={entry} />
    if (screen === 'artifact' && entry && entry.kind !== 'plugin') return <ArtifactDetail key={id} catalog={catalog} entry={entry} />
    if (screen === 'collections' && !id) return <Collections catalog={catalog} />
    if (screen === 'collections' && collection) return <CollectionDetail catalog={catalog} collection={collection} />
    if (screen === 'graph') return <Graph catalog={catalog} focus={params.get('focus')} />
    if (screen === 'whats-new') return <WhatsNew catalog={catalog} />
    if (screen === 'getting-started') return <GettingStarted catalog={catalog} />
    return (
      <div className="page">
        <div className="empty">
          <h1>{t.notFound}</h1>
          <p>{t.notFoundText}</p>
          <a className="btn primary" href="#/search">{t.browse}</a>
        </div>
      </div>
    )
  }

  return (
    <>
      <button type="button" className="skip" onClick={() => main.current!.focus()}>{t.skipToContent}</button>
      <header className="topbar">
        <a className="brand" href="#/">
          <span className="logo" aria-hidden="true">◆</span>{t.brand}<span className="tag">dev-digest</span>
        </a>
        <div className="global-search">
          <span aria-hidden="true">⌕</span>
          <input
            type="search"
            aria-label={t.searchLabel}
            placeholder={t.searchPlaceholder}
            value={screen === 'search' ? params.get('q') ?? '' : ''}
            onChange={(event) => onSearch(event.target.value)}
          />
        </div>
        <button type="button" className="btn mono" aria-label={t.openPalette} title={t.openPalette} onClick={() => setPalette(true)}>⌘K</button>
        <button type="button" className="btn theme" aria-label={t.toggleTheme} title={t.toggleTheme} onClick={toggleTheme} />
        <a className="github" href={repoUrl} target="_blank" rel="noreferrer">GitHub ↗</a>
      </header>
      <main ref={main} tabIndex={-1}>{page()}</main>
      <footer>
        <a href="#/getting-started">{t.gettingStarted}</a>
        <a href="#/whats-new">{t.whatsNew}</a>
        <a href="#/collections">{t.collections}</a>
        <a href="#/graph">{t.graph}</a>
        <a href={repoUrl} target="_blank" rel="noreferrer">GitHub</a>
        <a href="feed.xml">RSS</a>
        <span className="mono faint">{t.version(version)}</span>
      </footer>
      {palette && <Palette provider={provider} onClose={() => setPalette(false)} />}
    </>
  )
}
