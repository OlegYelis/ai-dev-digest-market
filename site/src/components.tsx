import { Fragment, lazy, type ReactNode, Suspense, useEffect, useRef, useState } from 'react'
import { type Entry, type Kind, KINDS, loadBody, type Release } from './catalog.ts'
import { t } from './i18n/en.ts'
import { entryHref, pluginHref } from './router.ts'

// Heavy and needed only on detail pages.
export const Markdown = lazy(() => import('./Markdown.tsx'))

export const KindBadge = ({ kind }: { kind: Kind }) => <span className="badge" data-kind={kind}>{t.kind[kind]}</span>

export function Highlight({ text, terms }: { text: string; terms: string[] }) {
  if (!terms.length) return text
  const words = terms.toSorted((a, b) => b.length - a.length).map((term) => term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  // split() with one capture group puts the matches at odd positions
  return text.split(new RegExp(`(${words.join('|')})`, 'gi')).map((part, i) =>
    i % 2 ? <mark key={i}>{part}</mark> : <Fragment key={i}>{part}</Fragment>,
  )
}

export function CopyButton({ text, label, className = 'btn', invocation }: {
  text: string
  label: string
  className?: string
  invocation?: string
}) {
  const [state, setState] = useState<'copied' | 'copyFailed'>()
  const timer = useRef<number>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])

  async function copy() {
    let next: typeof state = 'copied'
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      next = 'copyFailed'
    }
    setState(next)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setState(undefined), 2000)
  }

  return (
    <>
      <button type="button" className={className} onClick={copy} title={text}>{state ? t[state] : label}</button>
      <span role="status">
        {state === 'copied' && (
          <span className="toast"><b>✓</b> {invocation ? t.copiedToastRun(invocation) : t.copiedToast}</span>
        )}
      </span>
    </>
  )
}

export const Terminal = ({ command, children }: { command: string; children?: ReactNode }) => (
  <div className="terminal">
    <span aria-hidden="true">{command.startsWith('/') ? '>' : '$'}</span>
    <code>{command}</code>
    {children}
  </div>
)

export function Card({ entry, terms = [] }: { entry: Entry; terms?: string[] }) {
  const { components } = entry
  const contents = components && KINDS.flatMap((kind) =>
    kind !== 'plugin' && components[kind] ? t.countOf(kind, components[kind]) : [],
  ).join(' · ')
  return (
    <article className="card">
      <div className="card-main">
        <div className="card-top">
          <KindBadge kind={entry.kind} />
          {entry.version && <span className="mono faint">v{entry.version}</span>}
        </div>
        <h2><a href={entryHref(entry)}><Highlight text={entry.displayName} terms={terms} /></a></h2>
        <p className="clamp"><Highlight text={entry.description} terms={terms} /></p>
        {contents && <p className="faint small">{contents}</p>}
        <div className="card-keywords">
          {entry.keywords.slice(0, 3).map((keyword) => <span key={keyword}>#{keyword}</span>)}
        </div>
      </div>
      <div className="card-foot">
        <span className="ellipsis">{entry.kind === 'plugin' ? entry.author : `${entry.plugin} · ${entry.author}`}</span>
        <CopyButton className="btn small" text={entry.installCommand} label={t.copyInstall} invocation={entry.invocation} />
        <a className="btn small primary" href={entryHref(entry)} aria-label={`${t.open} ${entry.displayName}`}>{t.open}</a>
      </div>
    </article>
  )
}

export const ReleaseRow = ({ release }: { release: Release }) => (
  <a className="row" href={pluginHref(release.plugin)}>
    <span className="badge" data-kind="plugin">v{release.version}</span>
    <span className="row-main">
      <strong>{release.displayName}</strong>
      <span className="ellipsis dim">{release.summary}</span>
    </span>
    {release.date && <time className="mono faint" dateTime={release.date}>{release.date}</time>}
  </a>
)

export function Body({ entry }: { entry: Entry }) {
  const path = entry.bodyPath
  const [loaded, setLoaded] = useState<{ path: string; text?: string }>()
  useEffect(() => {
    if (!path) return
    let current = true
    loadBody(path).then(
      (text) => current && setLoaded({ path, text }),
      () => current && setLoaded({ path }),
    )
    return () => {
      current = false
    }
  }, [path])

  if (!path) return null
  let content = <p className="dim">{t.loading}</p>
  if (loaded?.path === path) {
    content = loaded.text === undefined
      ? <p className="dim">{t.bodyFailed}</p>
      : <Suspense fallback={content}><Markdown source={loaded.text} entry={entry} /></Suspense>
  }
  return (
    <section>
      <h2>{entry.kind === 'plugin' ? t.readme : t.documentation}</h2>
      <div className="panel">{content}</div>
    </section>
  )
}
