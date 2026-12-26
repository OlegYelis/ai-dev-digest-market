export const KINDS = ['plugin', 'skill', 'agent', 'command', 'hook', 'mcp'] as const
export type Kind = (typeof KINDS)[number]

// Written by scripts/build-index.mjs.
export interface Entry {
  id: string
  kind: Kind
  name: string
  displayName: string
  description: string
  plugin: string
  author: string
  keywords: string[]
  version?: string
  updated?: string
  installCommand: string
  githubUrl?: string
  bodyText: string
  bodyPath?: string
  // skill, agent, command
  invocation?: string
  tools?: string[]
  model?: string
  // plugin
  components?: Record<Exclude<Kind, 'plugin'>, number>
  dependencies?: { name: string; version?: string }[]
  compatibility?: string
}

export interface Release {
  plugin: string
  displayName: string
  version: string
  date?: string
  summary: string
  body: string
}

export interface Graph {
  nodes: { name: string; displayName: string }[]
  edges: { from: string; to: string }[]
}

export interface Collection {
  id: string
  title: string
  description: string
  items: string[]
}

export interface Catalog {
  marketplace: { name: string; repo: string; version: string }
  stats: Record<Kind, number>
  entries: Entry[]
  releases: Release[]
  graph: Graph
  collections: Collection[]
}

async function get(path: string) {
  const response = await fetch(path)
  if (!response.ok) throw new Error(`${path}: ${response.status}`)
  return response
}

export async function loadCatalog(): Promise<Catalog> {
  const [index, releases, graph, collections] = await Promise.all(
    ['index.json', 'releases.json', 'graph.json', 'collections.json'].map(async (path) => (await get(path)).json()),
  )
  return { ...index, releases, graph, collections }
}

export const loadBody = async (path: string) => (await get(encodeURI(path))).text()

export function topKeywords(entries: Entry[], limit: number) {
  const counts = new Map<string, number>()
  for (const keyword of entries.flatMap((entry) => entry.keywords)) counts.set(keyword, (counts.get(keyword) ?? 0) + 1)
  return [...counts].sort((a, b) => b[1] - a[1]).slice(0, limit).map(([keyword]) => keyword)
}
