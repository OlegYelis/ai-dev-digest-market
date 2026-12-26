import MiniSearch from 'minisearch'
import type { Entry } from './catalog.ts'

export interface Hit {
  entry: Entry
  terms: string[] // words to highlight
}

// The seam for a future semantic search: the UI knows only this interface.
export interface SearchProvider {
  search(query: string): Hit[]
}

const STOP_WORDS = new Set(['a', 'an', 'and', 'for', 'i', 'in', 'need', 'of', 'that', 'the', 'to', 'with'])

export function keywordProvider(entries: Entry[]): SearchProvider {
  const index = new MiniSearch<Entry>({
    fields: ['name', 'displayName', 'keywords', 'description', 'kind', 'bodyText'],
    processTerm: (term) => {
      const word = term.toLowerCase()
      return STOP_WORDS.has(word) ? null : word
    },
    searchOptions: {
      boost: { name: 5, displayName: 5, keywords: 3, description: 2 },
      prefix: true,
      fuzzy: (term) => (term.length > 3 ? 0.2 : false),
      maxFuzzy: 2,
    },
  })
  index.addAll(entries)
  const byId = new Map(entries.map((entry) => [entry.id, entry]))

  return {
    search(query) {
      const text = query.trim().toLowerCase()
      if (!text) return entries.map((entry) => ({ entry, terms: [] }))
      // Every word has to match. If nothing has them all, show what matches some of them.
      let found = index.search(text, { combineWith: 'AND' })
      if (!found.length) found = index.search(text)
      const hits = found.map(({ id, terms }) => ({ entry: byId.get(id)!, terms }))
      const exact = ({ entry }: Hit) => Number(entry.name.toLowerCase() === text || entry.displayName.toLowerCase() === text)
      return hits.sort((a, b) => exact(b) - exact(a))
    },
  }
}

export const FACETS = ['kind', 'keyword', 'author', 'plugin'] as const
export type Facet = (typeof FACETS)[number]

export const facetValues = (entry: Entry, facet: Facet) => (facet === 'keyword' ? entry.keywords : [entry[facet]])

// OR inside one facet, AND between facets.
export const applyFacets = (hits: Hit[], params: URLSearchParams) =>
  hits.filter(({ entry }) =>
    FACETS.every((facet) => {
      const selected = params.getAll(facet)
      return !selected.length || facetValues(entry, facet).some((value) => selected.includes(value))
    }),
  )

export function sortHits(hits: Hit[], sort: string | null) {
  if (sort === 'name') return hits.toSorted((a, b) => a.entry.displayName.localeCompare(b.entry.displayName))
  if (sort === 'updated') return hits.toSorted((a, b) => (b.entry.updated ?? '').localeCompare(a.entry.updated ?? ''))
  return hits
}
