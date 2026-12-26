import { type KeyboardEvent, useEffect, useRef, useState } from 'react'
import { t } from './i18n/en.ts'
import { entryHref, navigate } from './router.ts'
import type { SearchProvider } from './search.ts'

export function Palette({ provider, onClose }: { provider: SearchProvider; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const hits = provider.search(query).slice(0, 8)

  useEffect(() => {
    if (!dialog.current!.open) dialog.current!.showModal()
  }, [])

  function open(index: number) {
    if (!hits[index]) return
    dialog.current!.close()
    navigate(entryHref(hits[index].entry))
  }

  function onKeyDown(event: KeyboardEvent) {
    if (event.nativeEvent.isComposing) return
    if (event.key === 'Enter') open(active)
    else if (event.key === 'ArrowDown') setActive((active + 1) % Math.max(hits.length, 1))
    else if (event.key === 'ArrowUp') setActive((active - 1 + hits.length) % Math.max(hits.length, 1))
    else return
    event.preventDefault()
  }

  return (
    <dialog
      ref={dialog}
      className="palette"
      aria-label={t.searchLabel}
      onClose={onClose}
      onClick={(event) => event.target === dialog.current && dialog.current.close()}
    >
      <div className="palette-input">
        <span aria-hidden="true">⌕</span>
        <input
          autoFocus
          role="combobox"
          aria-expanded="true"
          aria-controls="palette-list"
          aria-activedescendant={hits.length ? `palette-${active}` : undefined}
          aria-label={t.searchLabel}
          placeholder={t.palettePlaceholder}
          value={query}
          onChange={(event) => {
            setQuery(event.target.value)
            setActive(0)
          }}
          onKeyDown={onKeyDown}
        />
        <button type="button" className="tag" onClick={() => dialog.current!.close()} aria-label={`ESC: ${t.close}`}>ESC</button>
      </div>
      <ul id="palette-list" role="listbox" aria-label={t.searchLabel}>
        {hits.map(({ entry }, i) => (
          <li
            key={entry.id}
            id={`palette-${i}`}
            role="option"
            aria-selected={i === active}
            data-kind={entry.kind}
            onMouseMove={() => setActive(i)}
            onClick={() => open(i)}
          >
            <span className="dot" />
            <span className="ellipsis">{entry.displayName}{entry.kind !== 'plugin' && <span className="faint small"> · {entry.plugin}</span>}</span>
            <span className="mono faint">{t.kind[entry.kind]}</span>
          </li>
        ))}
      </ul>
      {!hits.length && <p className="palette-empty">{t.nothingFound}</p>}
    </dialog>
  )
}
