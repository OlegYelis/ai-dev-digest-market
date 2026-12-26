#!/usr/bin/env node
// Turns the marketplace into static files for the site, in site/public/:
//   node scripts/build-index.mjs [marketplace-root]
// A broken plugin is skipped with a warning. A broken marketplace.json fails the build.
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { basename, dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { t } from '../src/i18n/en.ts'

const KINDS = ['plugin', 'skill', 'agent', 'command', 'hook', 'mcp']
// shortcut: only the first characters of a body are searchable, raise it if searches miss text deep in long skills.
const BODY_TEXT_LIMIT = 4000

function scalar(raw) {
  const value = raw.trim()
  if (value.startsWith('"')) {
    try {
      return JSON.parse(/^"(?:[^"\\]|\\.)*"/.exec(value)?.[0])
    } catch {
      return value.replaceAll('"', '')
    }
  }
  if (value.startsWith("'")) return (/^'((?:[^']|'')*)'/.exec(value)?.[1] ?? value).replaceAll("''", "'")
  const plain = value.replace(/(^|\s)#.*$/, '').trim()
  if (/^\[.*\]$/.test(plain)) return plain.slice(1, -1).split(',').map(scalar).filter(Boolean)
  return plain
}

// shortcut: reads top-level strings and lists only, switch to a YAML package if nested values are ever needed.
export function parseFrontmatter(text) {
  const match = /^\uFEFF?---[ \t]*\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/.exec(text)
  if (!match) return { data: {}, body: text, broken: /^\uFEFF?---[ \t]*\r?\n/.test(text) }
  const data = {}
  const lines = match[1].split(/\r?\n/)
  for (let i = 0; i < lines.length; i++) {
    const pair = /^([\w-]+):(?:\s+(.*))?$/.exec(lines[i])
    if (!pair) continue
    const value = (pair[2] ?? '').trim()
    const block = []
    while (i + 1 < lines.length && /^(\s|- |$)/.test(lines[i + 1])) block.push(lines[++i].trim())
    if (/^[>|][+-]?$/.test(value)) data[pair[1]] = block.join(value[0] === '>' ? ' ' : '\n').trim()
    else if (!value && block[0]?.startsWith('- ')) {
      data[pair[1]] = block.filter((line) => line.startsWith('- ')).map((line) => scalar(line.slice(2)))
    } else data[pair[1]] = scalar([value, ...block].join(' '))
  }
  return { data, body: text.slice(match[0].length), broken: false }
}

const plainText = (markdown) =>
  markdown
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/^\s*>+/gm, '')
    .replace(/[`*#|]+/g, '')
    .replace(/\s+/g, ' ')
    .trim()

const firstParagraph = (markdown) =>
  plainText(markdown.split(/\r?\n\s*\r?\n/).find((part) => part.trim() && !part.trim().startsWith('#')) ?? '')

// Accepts "## 1.3.0", "## 1.3.0 — 2026-07-12" and "## [1.3.0] - 2026-07-12".
export function parseChangelog(text) {
  return text.split(/^## /m).slice(1).flatMap((section) => {
    const [heading, ...rest] = section.split(/\r?\n/)
    const version = /^\[?v?(\d+\.\d+\.\d+[^\]\s]*)/.exec(heading)?.[1]
    if (!version) return []
    const body = rest.join('\n').trim()
    const first = body.split(/\n(?=\s*[-*#]|\s*\n)/).find((part) => part.trim() && !part.trim().startsWith('#')) ?? ''
    return {
      version,
      date: /\d{4}-\d{2}-\d{2}/.exec(heading)?.[0],
      summary: plainText(first.trim().replace(/^[-*]\s+/, '')),
      body,
    }
  })
}

// "Bash(git log:*) Read, Write" -> three tools
const toolList = (value) =>
  value === undefined ? undefined : [value].flat().flatMap((item) => item.split(/[,\s]+(?![^(]*\))/)).filter(Boolean)

function compatibility(text) {
  const version = /Claude Code[^\n]*?(\d+\.\d+(?:\.\d+)?)/i.exec(text)?.[1]
  if (version) return `Claude Code ≥ ${version}`
  return plainText(/^[-*]\s+(.+)$/m.exec(text)?.[1] ?? firstParagraph(text)) || undefined
}

function externalUrl(source) {
  if (source.source === 'github') return `https://github.com/${source.repo}/tree/${source.sha ?? 'HEAD'}`
  if (source.source === 'npm') return `https://www.npmjs.com/package/${source.package}`
  return /^https:\/\//.test(source.url) ? source.url.replace(/\.git$/, '') : undefined
}

export function buildIndex(root, { repo, commit, collections = [] }) {
  const warnings = []
  const warn = (message) => warnings.push(message)
  const repoUrl = `https://github.com/${repo}`
  const read = (path) => (existsSync(join(root, path)) ? readFileSync(join(root, path), 'utf8') : undefined)
  const readJson = (path) => {
    const text = read(path)
    if (text === undefined) return undefined
    try {
      return JSON.parse(text)
    } catch (error) {
      throw new Error(`${path}: ${error.message}`)
    }
  }
  const markdownFiles = (dir) =>
    existsSync(join(root, dir))
      ? readdirSync(join(root, dir), { recursive: true })
          .map((file) => file.replaceAll('\\', '/'))
          .filter((file) => file.endsWith('.md'))
          .sort()
      : []

  // Changelogs here may leave out dates, so take the day the version's heading was committed.
  const commitDate = (path, version) => {
    try {
      const log = execFileSync('git', ['log', '--format=%cs', `-S## ${version}`, '--', path], {
        cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'],
      })
      return log.trim().split('\n').at(-1) || undefined
    } catch {
      return undefined
    }
  }

  let catalog = readJson('.claude-plugin/marketplace.json')
  if (!catalog) {
    warn('.claude-plugin/marketplace.json not found, building an empty catalog')
    catalog = { name: repo.split('/')[1], plugins: [] }
  }
  if (!Array.isArray(catalog.plugins)) throw new Error('marketplace.json: plugins must be an array')

  function buildPlugin(item) {
    const local = typeof item.source === 'string'
    const dir = local ? item.source.replace(/^\.\//, '').replace(/\/$/, '') : undefined
    const manifest = (local && readJson(`${dir}/.claude-plugin/plugin.json`)) || {}
    if (local && !manifest.name) throw new Error(`${dir}/.claude-plugin/plugin.json: missing file or name`)
    const { name } = item
    const displayName = manifest.displayName ?? item.displayName ?? name

    const changelogPath = `${dir}/CHANGELOG.md`
    const releases = parseChangelog((local && read(changelogPath)) || '').map((release) => ({
      plugin: name,
      displayName,
      ...release,
      date: release.date ?? commitDate(changelogPath, release.version),
    }))

    const author = manifest.author ?? item.author ?? catalog.owner
    const shared = {
      plugin: name,
      author: (typeof author === 'string' ? author : author?.name) ?? '',
      keywords: [manifest.keywords ?? item.keywords ?? item.tags ?? []].flat().map(String),
      version: manifest.version ?? item.version,
      updated: releases[0]?.date,
      installCommand: `/plugin install ${name}@${catalog.name}`,
    }
    const bodies = []
    const entry = (kind, entryName, sourcePath, body, fields) => {
      const id = kind === 'plugin' ? `plugin:${name}` : `${kind}:${name}/${entryName}`
      const bodyPath = body?.trim() ? `bodies/${kind}/${name}/${entryName}.md` : undefined
      if (bodyPath) bodies.push([bodyPath, body])
      return {
        id, kind, name: entryName, displayName: entryName, ...shared, sourcePath,
        githubUrl: `${repoUrl}/${kind === 'plugin' ? 'tree' : 'blob'}/HEAD/${sourcePath}`,
        bodyText: plainText(body ?? '').slice(0, BODY_TEXT_LIMIT), bodyPath, ...fields,
      }
    }
    // Skills, agents and commands: markdown with frontmatter.
    const fromMarkdown = (kind, entryName, path, invocation) => {
      const { data, body, broken } = parseFrontmatter(read(path))
      if (broken) warn(`${path}: frontmatter is not closed`)
      return entry(kind, entryName, path, body, {
        displayName: String(data.displayName ?? entryName),
        description: String(data.description ?? firstParagraph(body)),
        tools: toolList(data.tools ?? data['allowed-tools']),
        model: data.model,
        keywords: [data.keywords ?? data.tags ?? []].flat().flatMap((value) => value.split(',')).map((value) => value.trim()).filter(Boolean),
        invocation: data['user-invocable'] === 'false' ? undefined : invocation,
      })
    }
    const fromJson = (kind, entryName, path, config, description) =>
      entry(kind, entryName, path, `\`\`\`json\n${JSON.stringify(config, null, 2)}\n\`\`\``, { description, keywords: [] })

    const children = []
    if (local) {
      // shortcut: component folders are the ones PLUGIN-GUIDELINES.md fixes, custom paths in plugin.json are not read.
      for (const file of markdownFiles(`${dir}/skills`)) {
        const [skill, inner, ...deeper] = file.split('/')
        if (inner === 'SKILL.md' && !deeper.length) {
          children.push(fromMarkdown('skill', skill, `${dir}/skills/${file}`, `/${name}:${skill}`))
        }
      }
      for (const file of markdownFiles(`${dir}/agents`)) {
        const agent = file.slice(0, -3)
        children.push(fromMarkdown('agent', agent, `${dir}/agents/${file}`, `@agent-${name}:${agent.replaceAll('/', ':')}`))
      }
      for (const file of markdownFiles(`${dir}/commands`)) {
        const command = file.slice(0, -3)
        children.push(fromMarkdown('command', command, `${dir}/commands/${file}`, `/${name}:${command.replaceAll('/', ':')}`))
      }
      const manifestPath = `${dir}/.claude-plugin/plugin.json`
      const inline = (value) => (value && typeof value === 'object' && !Array.isArray(value) ? value : undefined)
      const hookSources = [[`${dir}/hooks/hooks.json`, readJson(`${dir}/hooks/hooks.json`)], [manifestPath, inline(manifest.hooks)]]
      const hooks = new Map()
      for (const [path, config] of hookSources) {
        for (const [event, groups] of Object.entries(config?.hooks ?? config ?? {})) {
          if (Array.isArray(groups)) hooks.set(event, { path, groups: [...(hooks.get(event)?.groups ?? []), ...groups] })
        }
      }
      for (const [event, { path, groups }] of hooks) {
        const matchers = groups.map((group) => group.matcher).filter(Boolean).join(', ')
        children.push(fromJson('hook', event, path, { [event]: groups }, t.hookDescription(event, matchers)))
      }
      const servers = new Map()
      for (const [path, config] of [[`${dir}/.mcp.json`, readJson(`${dir}/.mcp.json`)], [manifestPath, inline(manifest.mcpServers)]]) {
        for (const [server, value] of Object.entries(config?.mcpServers ?? config ?? {})) servers.set(server, { path, value })
      }
      for (const [server, { path, value }] of servers) {
        children.push(fromJson('mcp', server, path, value, t.mcpDescription(value.command ?? value.url ?? server)))
      }
    }

    const readme = local ? read(`${dir}/README.md`) : undefined
    if (local && readme === undefined) warn(`${dir}/README.md not found`)
    const plugin = entry('plugin', name, dir ?? '', readme, {
      displayName,
      description: manifest.description ?? item.description ?? '',
      components: Object.fromEntries(KINDS.slice(1).map((kind) => [kind, children.filter((child) => child.kind === kind).length])),
      dependencies: (manifest.dependencies ?? item.dependencies ?? []).map((dependency) =>
        typeof dependency === 'string' ? { name: dependency } : { name: dependency.name, version: dependency.version },
      ),
      compatibility: compatibility((local && read(`${dir}/COMPATIBILITY.md`)) || ''),
      sourceType: local ? 'path' : item.source.source,
      ...(!local && { githubUrl: externalUrl(item.source) }),
    })
    return { entries: [plugin, ...children], releases, bodies }
  }

  const built = catalog.plugins.flatMap((item) => {
    try {
      return [buildPlugin(item)]
    } catch (error) {
      warn(`plugin "${item?.name}" skipped: ${error.message}`)
      return []
    }
  })
  const entries = built.flatMap((plugin) => plugin.entries)
  const plugins = entries.filter((entry) => entry.kind === 'plugin')
  const ids = new Set(entries.map((entry) => entry.id))

  return {
    warnings,
    bodies: built.flatMap((plugin) => plugin.bodies),
    index: {
      marketplace: { name: catalog.name, repo, version: catalog.metadata?.version ?? catalog.version ?? commit?.slice(0, 7) ?? 'dev' },
      stats: Object.fromEntries(KINDS.map((kind) => [kind, entries.filter((entry) => entry.kind === kind).length])),
      entries,
    },
    // Dated releases first, newest on top. The sort is stable, so each changelog keeps its own order.
    releases: built.flatMap((plugin) => plugin.releases).sort((a, b) => (b.date ?? '').localeCompare(a.date ?? '')),
    graph: {
      nodes: plugins.map(({ name, displayName }) => ({ name, displayName })),
      edges: plugins.flatMap((plugin) =>
        plugin.dependencies
          .map((dependency) => ({ from: plugin.name, to: dependency.name.split(/[:@]/)[0] }))
          .filter((edge) => ids.has(`plugin:${edge.to}`)),
      ),
    },
    collections: collections.map((collection) => ({
      ...collection,
      items: collection.items.filter((id) => {
        if (!ids.has(id)) warn(`collections.json: "${collection.id}" lists unknown artifact "${id}"`)
        return ids.has(id)
      }),
    })),
  }
}

const escapeXml = (text) =>
  text.replace(/[<>&"]/g, (char) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' })[char])

export function buildFeeds(releases, { repo }) {
  const [owner, name] = repo.split('/')
  const siteUrl = `https://${owner.toLowerCase()}.github.io/${name}/`
  const items = releases.slice(0, 50).map((release) => ({
    id: `${release.plugin}@${release.version}`,
    url: `${siteUrl}#/plugin/${release.plugin}`,
    title: `${release.displayName} ${release.version}`,
    content_text: release.summary,
    date_published: release.date && `${release.date}T00:00:00Z`,
  }))
  const title = t.feedTitle(name)
  const rss = items.map((item) =>
    `<item><title>${escapeXml(item.title)}</title><link>${escapeXml(item.url)}</link>` +
    `<guid isPermaLink="false">${escapeXml(item.id)}</guid><description>${escapeXml(item.content_text)}</description>` +
    `${item.date_published ? `<pubDate>${new Date(item.date_published).toUTCString()}</pubDate>` : ''}</item>`)
  return {
    json: { version: 'https://jsonfeed.org/version/1.1', title, home_page_url: siteUrl, feed_url: `${siteUrl}feed.json`, items },
    xml: `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>${escapeXml(title)}</title>` +
      `<link>${siteUrl}</link><description>${escapeXml(t.feedDescription)}</description>${rss.join('')}</channel></rss>\n`,
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const site = join(dirname(fileURLToPath(import.meta.url)), '..')
  const root = resolve(process.argv[2] ?? join(site, '..'))
  const out = join(site, 'public')
  const repo = process.env.GITHUB_REPOSITORY ?? 'OlegYelis/ai-dev-digest-market'
  const { index, releases, graph, collections, bodies, warnings } = buildIndex(root, {
    repo,
    commit: process.env.GITHUB_SHA,
    collections: JSON.parse(readFileSync(join(site, 'collections.json'), 'utf8')),
  })
  const feeds = buildFeeds(releases, { repo })

  rmSync(out, { recursive: true, force: true })
  const write = (path, content) => {
    mkdirSync(dirname(join(out, path)), { recursive: true })
    writeFileSync(join(out, path), typeof content === 'string' ? content : JSON.stringify(content))
  }
  write('index.json', index)
  write('releases.json', releases)
  write('graph.json', graph)
  write('collections.json', collections)
  write('feed.json', feeds.json)
  write('feed.xml', feeds.xml)
  for (const [path, body] of bodies) write(path, body)

  for (const warning of warnings) console.warn(`WARNING: ${warning}`)
  console.log(`${basename(root)}: ${index.entries.length} artifact(s), ${releases.length} release(s)`)
}
