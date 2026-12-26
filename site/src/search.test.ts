import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { Entry } from './catalog.ts'
import { applyFacets, keywordProvider } from './search.ts'

const entry = (kind: Entry['kind'], name: string, fields: Partial<Entry> = {}): Entry => ({
  id: `${kind}:${name}`, kind, name, displayName: name, description: '', plugin: 'p', author: 'A', keywords: [],
  installCommand: '', bodyText: '', ...fields,
})
const entries = [
  entry('skill', 'zod-forms', { bodyText: 'zod zod zod', keywords: ['forms'] }),
  entry('skill', 'zod', { description: 'Schema validation', keywords: ['types'], author: 'B' }),
  entry('agent', 'reviewer', { bodyText: 'Refactoring React code', keywords: ['types', 'forms'] }),
]
const { search } = keywordProvider(entries)
const names = (query: string) => search(query).map((hit) => hit.entry.name)
const filtered = (query: string) => applyFacets(search(''), new URLSearchParams(query)).map((hit) => hit.entry.name)

test('search: exact name first, prefixes, typos, body text, plain sentences', () => {
  assert.equal(names('zod')[0], 'zod')
  assert.deepEqual(names('valid'), ['zod'])
  assert.deepEqual(names('validaton'), ['zod'])
  assert.deepEqual(names('an agent for refactoring React'), ['reviewer'])
  assert.equal(names('  ').length, 3)
  assert.deepEqual(names('qqqqqq'), [])
})

test('facets: OR inside one, AND between them', () => {
  assert.deepEqual(filtered('keyword=forms&keyword=types'), ['zod-forms', 'zod', 'reviewer'])
  assert.deepEqual(filtered('keyword=types&kind=skill'), ['zod'])
  assert.deepEqual(filtered('author=B&kind=agent'), [])
})
