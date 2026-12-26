import { useEffect, useState } from 'react'
import { type Catalog, type Kind, KINDS, topKeywords } from '../catalog.ts'
import { Card } from '../components.tsx'
import { t } from '../i18n/en.ts'
import { navigate, searchHref } from '../router.ts'
import { applyFacets, type Facet, FACETS, facetValues, type SearchProvider, sortHits } from '../search.ts'
import { EmptyCatalog } from './Home.tsx'

const KEYWORD_LIMIT = 24

export function Search({ catalog, provider, params }: { catalog: Catalog; provider: SearchProvider; params: URLSearchParams }) {
  const [drawer, setDrawer] = useState(false)
  useEffect(() => {
    if (!drawer) return
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && setDrawer(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [drawer])

  if (!catalog.entries.length) return <div className="page"><EmptyCatalog catalog={catalog} /></div>

  const query = params.get('q') ?? ''
  const hits = provider.search(query)
  const results = sortHits(applyFacets(hits, params), params.get('sort'))
  const filtered = FACETS.some((facet) => params.has(facet))

  function change(update: (next: URLSearchParams) => void) {
    const next = new URLSearchParams(params)
    update(next)
    navigate(searchHref(next))
  }
  const toggle = (facet: Facet, value: string) => change((next) =>
    next.has(facet, value) ? next.delete(facet, value) : next.append(facet, value))
  const reset = () => change((next) => FACETS.forEach((facet) => next.delete(facet)))

  function options(facet: Facet) {
    const counts = new Map(catalog.entries.flatMap((entry) => facetValues(entry, facet)).filter(Boolean).map((value) => [value, 0]))
    for (const { entry } of hits) for (const value of new Set(facetValues(entry, facet))) counts.set(value, (counts.get(value) ?? 0) + 1)
    const all = [...counts]
    if (facet === 'keyword') {
      // The most common ones, plus any selected ones so they can be switched off.
      return all
        .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
        .filter(([value], i) => i < KEYWORD_LIMIT || params.has(facet, value))
    }
    return facet === 'kind'
      ? all.sort((a, b) => KINDS.indexOf(a[0] as Kind) - KINDS.indexOf(b[0] as Kind))
      : all.sort((a, b) => a[0].localeCompare(b[0]))
  }

  return (
    <div className="page search">
      {drawer && <div className="backdrop" onClick={() => setDrawer(false)} />}
      <aside id="filters" className={drawer ? 'open' : ''} aria-label={t.filters}>
        <div className="section-head">
          <span className="label">{t.filters}</span>
          <button type="button" className="link" onClick={reset} disabled={!filtered}>{t.reset}</button>
          <button type="button" className="link mobile" onClick={() => setDrawer(false)}>{t.close}</button>
        </div>
        {FACETS.map((facet) => (
          <fieldset key={facet} className={facet === 'keyword' ? 'chips' : ''}>
            <legend>{t.facet[facet]}</legend>
            {options(facet).map(([value, count]) => (
              <button
                key={value}
                type="button"
                className={facet === 'keyword' ? 'chip' : 'facet'}
                data-kind={facet === 'kind' ? value : undefined}
                aria-pressed={params.has(facet, value)}
                onClick={() => toggle(facet, value)}
              >
                {facet === 'kind' && <span className="dot" />}
                <span className="ellipsis">{facet === 'kind' ? t.kinds[value as Kind] : value}</span>
                {facet !== 'keyword' && <span className="mono faint">{count}</span>}
              </button>
            ))}
          </fieldset>
        ))}
      </aside>

      <section>
        <div className="section-head">
          <div>
            <h1>{query ? t.resultsFor(query) : t.browse}</h1>
            <p className="dim" role="status">{t.results(results.length)}</p>
          </div>
          <button type="button" className="btn small mobile" aria-expanded={drawer} aria-controls="filters" onClick={() => setDrawer(true)}>{t.filters}</button>
          <label className="dim small">
            {t.sortBy}{' '}
            <select value={params.get('sort') ?? 'relevance'} onChange={(event) => change((next) => next.set('sort', event.target.value))}>
              {Object.entries(t.sort).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
        </div>
        {results.length ? (
          <div className="cards">{results.map(({ entry, terms }) => <Card key={entry.id} entry={entry} terms={terms} />)}</div>
        ) : (
          <div className="empty">
            <h2>{t.nothingFound}</h2>
            <p>{t.nothingFoundText}</p>
            {filtered && <button type="button" className="btn" onClick={reset}>{t.resetFilters}</button>}
            <div className="chips">
              {topKeywords(catalog.entries, 7).map((keyword) => <a key={keyword} className="chip" href={searchHref({ keyword })}>#{keyword}</a>)}
            </div>
          </div>
        )}
      </section>
    </div>
  )
}
