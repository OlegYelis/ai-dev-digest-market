import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { buildFeeds, buildIndex, parseChangelog, parseFrontmatter } from './build-index.mjs'

const repo = 'Owner/market'

function build(t, files, options) {
  const root = mkdtempSync(join(tmpdir(), 'site-index-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true })
    writeFileSync(join(root, path), typeof content === 'string' ? content : JSON.stringify(content))
  }
  return buildIndex(root, { repo, ...options })
}

test('an empty or missing catalog gives an empty index', (t) => {
  const empty = build(t, { '.claude-plugin/marketplace.json': { name: 'market', plugins: [] } })
  assert.deepEqual(empty.index.entries, [])
  assert.equal(empty.index.stats.plugin, 0)
  assert.deepEqual(empty.warnings, [])
  assert.deepEqual(build(t, {}).index.entries, [])
})

test('a broken marketplace.json fails instead of publishing an empty catalog', (t) => {
  assert.throws(() => build(t, { '.claude-plugin/marketplace.json': '{' }), /marketplace\.json/)
})

test('indexes every kind of artifact and skips a broken plugin', (t) => {
  const { index, releases, graph, collections, bodies, warnings } = build(t, {
    '.claude-plugin/marketplace.json': {
      name: 'market',
      owner: { name: 'Team' },
      plugins: [
        { name: 'demo', source: './plugins/demo' },
        { name: 'base', source: './plugins/base' },
        { name: 'broken', source: './plugins/broken' },
        { name: 'remote', description: 'Elsewhere', source: { source: 'github', repo: 'a/b', sha: 'c'.repeat(40) } },
      ],
    },
    'plugins/broken/.claude-plugin/plugin.json': '{',
    'plugins/base/.claude-plugin/plugin.json': { name: 'base', version: '0.1.0' },
    'plugins/demo/.claude-plugin/plugin.json': {
      name: 'demo', version: '1.1.0', description: 'Demo', keywords: ['x'],
      dependencies: [{ name: 'base', version: '^0.1.0' }, 'missing:skill'],
    },
    'plugins/demo/README.md': '# Demo\n\nHello.',
    'plugins/demo/CHANGELOG.md': '# Changelog\n\n## 1.1.0 — 2026-02-01\n\n### Added\n- **New** thing\n\n## 1.0.0 - 2026-01-01\n\n- First',
    'plugins/demo/skills/one/SKILL.md': '---\ndescription: Does one\nkeywords: a, b\nallowed-tools: Bash(git log:*), Read\n---\nBody',
    'plugins/demo/skills/one/references/extra.md': 'not a skill',
    'plugins/demo/skills/two/SKILL.md': '---\ndescription: Two\nuser-invocable: false\n---\n',
    'plugins/demo/agents/bot.md': '---\nnever closed',
    'plugins/demo/commands/git/tidy.md': 'Tidy up.',
    'plugins/demo/hooks/hooks.json': { hooks: { PostToolUse: [{ matcher: 'Edit', hooks: [] }] } },
    'plugins/demo/.mcp.json': { mcpServers: { db: { command: 'db-server' } } },
  }, { collections: [{ id: 'start', title: 'Start', description: '', items: ['skill:demo/one', 'skill:demo/gone'] }] })

  const byId = Object.fromEntries(index.entries.map((entry) => [entry.id, entry]))
  assert.deepEqual(Object.keys(byId), [
    'plugin:demo', 'skill:demo/one', 'skill:demo/two', 'agent:demo/bot', 'command:demo/git/tidy',
    'hook:demo/PostToolUse', 'mcp:demo/db', 'plugin:base', 'plugin:remote',
  ])
  assert.deepEqual(byId['skill:demo/one'].tools, ['Bash(git log:*)', 'Read'])
  // The plugin's keywords describe the plugin, not everything in it.
  assert.deepEqual(['plugin:demo', 'skill:demo/one', 'skill:demo/two', 'mcp:demo/db'].map((id) => byId[id].keywords), [['x'], ['a', 'b'], [], []])
  assert.equal(byId['skill:demo/one'].invocation, '/demo:one')
  assert.equal(byId['skill:demo/two'].invocation, undefined)
  assert.equal(byId['command:demo/git/tidy'].invocation, '/demo:git:tidy')
  assert.equal(byId['plugin:demo'].installCommand, '/plugin install demo@market')
  assert.equal(byId['plugin:demo'].updated, '2026-02-01')
  assert.equal(byId['plugin:remote'].githubUrl, `https://github.com/a/b/tree/${'c'.repeat(40)}`)
  assert.deepEqual(releases.map((release) => [release.version, release.summary]), [['1.1.0', 'New thing'], ['1.0.0', 'First']])
  assert.deepEqual(graph.edges, [{ from: 'demo', to: 'base' }])
  assert.deepEqual(collections[0].items, ['skill:demo/one'])
  assert.ok(bodies.some(([path]) => path === 'bodies/skill/demo/one.md'))
  for (const expected of [/broken/, /bot\.md/, /base\/README/, /gone/]) {
    assert.ok(warnings.some((warning) => expected.test(warning)), String(expected))
  }
})

test('frontmatter: quotes, folded text, lists and comments', () => {
  const { data, body } = parseFrontmatter(
    '---\r\na: "say: \\"hi\\" # kept"\nb: >\n  one\n  two\nc:\n  - x:y  # note\n  - z\nd: [p, "q"]\ne: plain # note\nf: \'it\'\'s\'\n---\nBody',
  )
  assert.deepEqual(data, { a: 'say: "hi" # kept', b: 'one two', c: ['x:y', 'z'], d: ['p', 'q'], e: 'plain', f: "it's" })
  assert.equal(body, 'Body')
})

test('changelog: undated and bracketed headings, unreleased section ignored', () => {
  assert.deepEqual(
    parseChangelog('## Unreleased\n- x\n\n## 1.3.0\n\n- Added `<summary>`.\n\n## [1.2.0] - 2026-01-02\nText')
      .map(({ version, date, summary }) => [version, date, summary]),
    [['1.3.0', undefined, 'Added <summary>.'], ['1.2.0', '2026-01-02', 'Text']],
  )
})

test('RSS escapes markup', () => {
  const { xml } = buildFeeds([{ plugin: 'p', displayName: 'A & <B>', version: '1.0.0', summary: '', date: '2026-01-02' }], { repo })
  assert.match(xml, /A &amp; &lt;B&gt; 1\.0\.0/)
  assert.match(xml, /https:\/\/owner\.github\.io\/market\/#\/plugin\/p/)
})
