import type { Catalog } from '../catalog.ts'
import { Card, CopyButton, ReleaseRow, Terminal } from '../components.tsx'
import { t } from '../i18n/en.ts'

export const WhatsNew = ({ catalog }: { catalog: Catalog }) => (
  <div className="page">
    <a className="back" href="#/">{t.backHome}</a>
    <div className="section-head">
      <h1>{t.whatsNew}</h1>
      <span className="small">{t.subscribe}: <a href="feed.xml">{t.rss}</a> · <a href="feed.json">{t.json}</a></span>
    </div>
    {!catalog.releases.length && <p className="empty">{t.noReleases}</p>}
    <div className="stack">
      {catalog.releases.map((release) => <ReleaseRow key={`${release.plugin}@${release.version}`} release={release} />)}
    </div>
  </div>
)

export const Collections = ({ catalog }: { catalog: Catalog }) => (
  <div className="page">
    <a className="back" href="#/">{t.backHome}</a>
    <h1>{t.collections}</h1>
    {!catalog.collections.length && <p className="empty">{t.noCollections}</p>}
    <div className="stack">
      {catalog.collections.map((collection) => (
        <a key={collection.id} className="row" href={`#/collections/${encodeURIComponent(collection.id)}`}>
          <span className="row-main">
            <strong>{collection.title}</strong>
            <span className="dim">{collection.description}</span>
          </span>
          <span className="mono faint">{t.results(collection.items.length)}</span>
        </a>
      ))}
    </div>
  </div>
)

export const CollectionDetail = ({ catalog, collection }: { catalog: Catalog; collection: Catalog['collections'][number] }) => (
  <div className="page wide">
    <a className="back" href="#/collections">← {t.collections}</a>
    <h1>{collection.title}</h1>
    <p className="dim">{collection.description}</p>
    <div className="cards">
      {collection.items.map((id) => <Card key={id} entry={catalog.entries.find((entry) => entry.id === id)!} />)}
    </div>
  </div>
)

export function GettingStarted({ catalog }: { catalog: Catalog }) {
  const { name, repo } = catalog.marketplace
  const steps = [
    [t.steps.add, `/plugin marketplace add ${repo}`],
    [t.steps.install, `/plugin install <name>@${name}`],
    [t.steps.refresh, `/plugin marketplace update ${name}`],
    [t.steps.update, `claude plugin update <name>@${name}`],
  ] as const
  return (
    <div className="page">
      <a className="back" href="#/">{t.backHome}</a>
      <h1>{t.startTitle}</h1>
      <p className="dim">{t.startText}</p>
      <ol className="steps">
        {steps.map(([[title, text], command]) => (
          <li key={command}>
            <h2>{title}</h2>
            <p className="dim">{text}</p>
            <Terminal command={command}><CopyButton className="link" text={command} label={t.copy} /></Terminal>
          </li>
        ))}
      </ol>
      <p className="panel dim"><strong>{t.updateTerms}</strong> {t.updateText}</p>
    </div>
  )
}
