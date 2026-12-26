## What changes

<!-- In short: new plugin / change to an existing one / change to the catalog or docs -->

## Checklist

- [ ] `claude plugin validate --strict .` and `claude plugin validate --strict ./plugins/<name>` pass locally
- [ ] `node scripts/validate-marketplace.mjs origin/main` passes
- [ ] I tried the plugin locally
- [ ] If plugin files changed: `version` in `plugin.json` is raised by [SemVer](../blob/main/docs/RELEASES.md) and the plugin's `CHANGELOG.md` is updated
- [ ] The plugin README describes its hooks, scripts, MCP servers and where data is sent
- [ ] No [secrets](../blob/main/docs/SECURITY.md) or absolute paths; plugin files are referenced through `${CLAUDE_PLUGIN_ROOT}`
- [ ] References to other plugins' components are namespaced (`plugin:skill`)
- [ ] For a **new** plugin: added an entry in `.claude-plugin/marketplace.json`, a row in the README and an owner in `CODEOWNERS`
- [ ] For a **renamed or removed** plugin: updated `renames` in `.claude-plugin/marketplace.json`

## Notes for reviewers

<!-- New permissions, external services, breaking changes, etc. -->
