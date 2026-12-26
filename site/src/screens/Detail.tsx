import { Suspense } from 'react'
import { type Catalog, type Entry, KINDS } from '../catalog.ts'
import { Body, CopyButton, KindBadge, Markdown, Terminal } from '../components.tsx'
import { t } from '../i18n/en.ts'
import { entryHref, pluginHref } from '../router.ts'

const Install = ({ entry }: { entry: Entry }) => (
  <div className="install">
    <Terminal command={entry.installCommand} />
    <CopyButton className="btn primary" text={entry.installCommand} label={t.copyInstall} invocation={entry.invocation} />
    {entry.githubUrl && <a className="btn" href={entry.githubUrl} target="_blank" rel="noreferrer">{t.viewOnGithub}</a>}
  </div>
)

export function PluginDetail({ catalog, plugin }: { catalog: Catalog; plugin: Entry }) {
  const releases = catalog.releases.filter((release) => release.plugin === plugin.name)
  const known = new Set(catalog.graph.nodes.map((node) => node.name))
  return (
    <div className="page">
      <a className="back" href="#/search">{t.backToCatalog}</a>
      <header className="detail-head">
        <div className="plugin-icon" aria-hidden="true">◆</div>
        <div>
          <div className="title">
            <h1>{plugin.displayName}</h1>
            <KindBadge kind="plugin" />
            {plugin.version && <span className="badge" data-kind="plugin">v{plugin.version}</span>}
            {plugin.compatibility && <span className="badge ellipsis" data-kind="skill" title={plugin.compatibility}>✓ {plugin.compatibility}</span>}
          </div>
          <p className="dim">{plugin.description}</p>
          <p className="mono faint">{[plugin.author, plugin.updated && t.updated(plugin.updated)].filter(Boolean).join(' · ')}</p>
        </div>
      </header>
      <Install entry={plugin} />

      {catalog.entries.some((entry) => entry.plugin === plugin.name && entry !== plugin) && (
        <section>
          <h2>{t.contents}</h2>
          {KINDS.map((kind) => {
            const items = catalog.entries.filter((entry) => entry.plugin === plugin.name && entry.kind === kind && entry !== plugin)
            return items.length > 0 && (
              <div key={kind} className="contents" data-kind={kind}>
                <h3><span className="dot" />{t.kinds[kind]} <span className="mono faint">{items.length}</span></h3>
                <div className="tiles">
                  {items.map((item) => (
                    <a key={item.id} href={entryHref(item)}>
                      <strong>{item.displayName}</strong>
                      {item.invocation && <span className="mono ellipsis accent">{item.invocation}</span>}
                      <span className="ellipsis dim small">{item.description}</span>
                    </a>
                  ))}
                </div>
              </div>
            )
          })}
        </section>
      )}

      {plugin.dependencies!.length > 0 && (
        <section>
          <h2>{t.dependencies}</h2>
          <div className="browse">
            {plugin.dependencies!.map(({ name, version }) => {
              const target = name.split(/[:@]/)[0]
              const label = [name, version].filter(Boolean).join(' ')
              return known.has(target)
                ? <a key={name} className="mono" href={pluginHref(target)}>{label}</a>
                : <span key={name} className="mono">{label}</span>
            })}
            <a href={`#/graph?focus=${encodeURIComponent(plugin.name)}`}>{t.showInGraph} →</a>
          </div>
        </section>
      )}

      <Body entry={plugin} />

      {releases.length > 0 && (
        <section>
          <h2>{t.changelog}</h2>
          <div className="stack">
            {releases.map((release) => (
              <details key={release.version} className="release">
                <summary>
                  <span className="mono" data-kind="plugin">v{release.version}</span>
                  <time className="faint small" dateTime={release.date}>{release.date}</time>
                  <span className="ellipsis dim small">{release.summary}</span>
                </summary>
                <Suspense fallback={t.loading}><Markdown source={release.body} entry={plugin} /></Suspense>
              </details>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}

export function ArtifactDetail({ catalog, entry }: { catalog: Catalog; entry: Entry }) {
  const parent = catalog.entries.find((other) => other.id === `plugin:${entry.plugin}`)
  return (
    <div className="page">
      <nav className="back" aria-label={t.breadcrumb}>
        <a href="#/search">{t.brand}</a> / <a href={pluginHref(entry.plugin)}>{parent?.displayName ?? entry.plugin}</a> / {entry.name}
      </nav>
      <header>
        <div className="title">
          <KindBadge kind={entry.kind} />
          <h1>{entry.displayName}</h1>
          {entry.invocation && <code className="invocation">{entry.invocation}</code>}
        </div>
        <p className="dim">{entry.description}</p>
        {entry.model && <p className="mono faint">{t.model(entry.model)}</p>}
      </header>
      {entry.tools && entry.tools.length > 0 && (
        <section className="tools">
          <h2 className="label">{t.tools}</h2>
          <div className="browse">{entry.tools.map((tool) => <span key={tool} className="mono">{tool}</span>)}</div>
        </section>
      )}
      <Install entry={entry} />
      <Body entry={entry} />
    </div>
  )
}
