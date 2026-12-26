import { useSyncExternalStore } from 'react'

const listeners = new Set<() => void>()
const notify = () => listeners.forEach((listener) => listener())

window.addEventListener('hashchange', () => {
  // A followed link has no state yet. Back and Forward do, and there the browser restores the scroll itself.
  if (history.state === null) {
    history.replaceState({ seen: true }, '')
    window.scrollTo(0, 0)
  }
  notify()
})

export function navigate(hash: string, replace = false) {
  history[replace ? 'replaceState' : 'pushState']({ seen: true }, '', hash)
  if (!replace) window.scrollTo(0, 0)
  notify()
}

export interface Route {
  screen: string
  id: string
  params: URLSearchParams
}

function decode(text: string) {
  try {
    return decodeURIComponent(text)
  } catch {
    return text
  }
}

export function useRoute(): Route {
  const hash = useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    () => location.hash,
  )
  const [path, query] = hash.replace(/^#\/?/, '').split('?')
  const [screen, ...rest] = path.split('/')
  return { screen, id: decode(rest.join('/')), params: new URLSearchParams(query) }
}

export const searchHref = (params: URLSearchParams | Record<string, string>) => `#/search?${new URLSearchParams(params)}`
export const pluginHref = (name: string) => `#/plugin/${encodeURIComponent(name)}`
export const entryHref = ({ kind, name, id }: { kind: string; name: string; id: string }) =>
  kind === 'plugin' ? pluginHref(name) : `#/artifact/${encodeURI(id)}`
