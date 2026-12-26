# Plugin guidelines

## Structure

```text
plugins/<name>/
├── .claude-plugin/
│   └── plugin.json          # only the manifest goes here
├── README.md                # required
├── CHANGELOG.md             # required
├── skills/<skill>/SKILL.md
├── agents/<agent>.md        # optional
├── hooks/hooks.json         # optional
├── scripts/                 # optional, called by hooks
└── .mcp.json                # optional
```

- Keep one plugin to one purpose. Skill and agent descriptions that Claude can invoke on its own take up context in every session.
- Put instructions in a skill. A `CLAUDE.md` in the plugin root is not loaded.
- Use `scripts/`, not a top-level `bin/`: claude.ai and Cowork refuse plugins that have one.
- Don't store plugin files in Git LFS: users receive only pointer files.

## Manifest

```json
{
  "name": "<name>",
  "version": "0.1.0",
  "description": "What the plugin does",
  "author": { "name": "AI Dev Digest" },
  "license": "MIT"
}
```

- `name` is kebab-case and equals the folder name and the marketplace entry name. Don't start it with `claude-`, `anthropic-` or `cc-plugin-`.
- `version` is set only here, never in `marketplace.json`.

## Paths

An installed plugin is a copy in the user's cache, so it can't read files outside its folder.

- Bundled files: `"${CLAUDE_PLUGIN_ROOT}"/scripts/run.sh`, with the quotes.
- Files that must survive an update: `${CLAUDE_PLUGIN_DATA}`.

## Dependencies

- Prefer none. List required command-line tools in the plugin README, and make scripts fail with a clear message when one is missing.
- For npm packages, commit `package.json` and its lockfile in the plugin folder. Claude Code installs them with install scripts disabled, so packages that need `postinstall` won't work.
- For another plugin, use `dependencies` in `plugin.json`. A version range needs [release tags](RELEASES.md#tags).

## External plugins

An entry that points to another repository must pin a full commit `sha`. Review the code at that commit, and again on every change of `sha`.

## README

State what the plugin does, how to run it, what it requires, which hooks, scripts and MCP servers it adds, and what data it sends and where.

## Changelog

Every new version gets a section in `CHANGELOG.md`, newest first. Write what changed for the user, and mark breaking changes with **Breaking**.

```markdown
## 1.3.0

- Added the `summary` skill.
```
