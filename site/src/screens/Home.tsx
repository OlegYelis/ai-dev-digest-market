import { type Catalog, KINDS, topKeywords } from '../catalog.ts'
import { ReleaseRow } from '../components.tsx'
import { t } from '../i18n/en.ts'
import { navigate, searchHref } from '../router.ts'

export function EmptyCatalog({ catalog }: { catalog: Catalog }) {
  return (
    <section className="empty">
      <div aria-hidden="true" className="empty-icon">📦</div>
      <h2>{t.emptyTitle}</h2>
      <p>{t.emptyText}</p>
      <div className="actions">
        <a className="btn primary" href="#/getting-started">{t.gettingStarted}</a>
        <a className="btn" href={`https://github.com/${catalog.marketplace.repo}/blob/HEAD/CONTRIBUTING.md`} target="_blank" rel="noreferrer">CONTRIBUTING.md</a>
      </div>
    </section>
  )
}

export function Home({ catalog }: { catalog: Catalog }) {
  const { entries, stats, releases } = catalog
  return (
    <div className="page wide">
      <section className="hero">
        <p className="kicker">{t.heroKicker}</p>
        <h1>{t.heroTitle[0]}<br />{t.heroTitle[1]}</h1>
        <p>{t.heroText}</p>
        <form role="search" action={(form) => navigate(searchHref({ q: String(form.get('q')) }))}>
          <span aria-hidden="true">⌕</span>
          <input name="q" type="search" aria-label={t.searchLabel} placeholder={t.heroPlaceholder} />
          <button className="btn primary">{t.heroSubmit}</button>
        </form>
        <div className="chips">
          {topKeywords(entries, 7).map((keyword) => <a key={keyword} className="chip" href={searchHref({ keyword })}>#{keyword}</a>)}
        </div>
      </section>

      {!entries.length ? <EmptyCatalog catalog={catalog} /> : (
        <>
          <section className="stats">
            {KINDS.filter((kind) => kind !== 'hook').map((kind) => (
              <a key={kind} href={searchHref({ kind })}><strong>{stats[kind]}</strong>{t.kinds[kind]}</a>
            ))}
          </section>
          {releases.length > 0 && (
            <section>
              <div className="section-head">
                <h2>{t.whatsNew}</h2>
                <a href="#/whats-new">{t.allReleases}</a>
              </div>
              <div className="stack">
                {releases.slice(0, 4).map((release) => <ReleaseRow key={`${release.plugin}@${release.version}`} release={release} />)}
              </div>
            </section>
          )}
          <section>
            <h2>{t.browseByType}</h2>
            <div className="browse">
              {KINDS.map((kind) => (
                <a key={kind} href={searchHref({ kind })} data-kind={kind}>
                  <span className="dot" />{t.kinds[kind]}<span className="mono faint">{stats[kind]}</span>
                </a>
              ))}
              <a href="#/collections">{t.collections} →</a>
              <a href="#/graph">{t.graph} →</a>
            </div>
          </section>
        </>
      )}
    </div>
  )
}
