# Marketplace research

Notes behind the decisions in this repository. Collected on 2026-12-24 from the Claude Code documentation and public marketplaces.

| Decision | Why |
| :- | :- |
| Catalog in `.claude-plugin/marketplace.json`, plugins in `plugins/` with relative sources | One clone brings the catalog and all plugins. Relative paths resolve from the repository root |
| `version` only in `plugin.json` | If it is set in both files, `plugin.json` wins |
| CI requires a higher version for a changed plugin | Without a version change, users keep the old copy. Trail of Bits and wshobson/agents check this too |
| Own linter next to `claude plugin validate` | The built-in command passes when a `source` folder doesn't exist |
| External sources pinned by `sha` | A branch can change after review |
| `renames` kept forever | Claude Code follows the chain from the oldest name to migrate users |

## Known limits

- `marketplace.json` can't turn on auto-update. Each user does it, or an admin in managed settings.
- A public github.com repository can't be synced through claude.ai organization settings, which require a private or internal one.
- There is no "deprecated" state for a plugin: remove it and map its name to `null` in `renames`.

## Sources

- [Create a marketplace](https://code.claude.com/docs/en/plugin-marketplaces)
- [Host and maintain a marketplace](https://code.claude.com/docs/en/plugins/host-marketplace)
- [Marketplace reference](https://code.claude.com/docs/en/plugins/marketplace-reference)
- [Plugin manifest reference](https://code.claude.com/docs/en/plugins-reference)
- [Plugin dependencies](https://code.claude.com/docs/en/plugins/dependencies)
- [trailofbits/skills](https://github.com/trailofbits/skills), [wshobson/agents](https://github.com/wshobson/agents), [anthropics/claude-plugins-official](https://github.com/anthropics/claude-plugins-official)
