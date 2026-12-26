# Contributing

Every merge to `main` can reach users' machines, so all changes go through a pull request with a code owner's review.

## Add a plugin

1. Create `plugins/<name>/` as described in [Plugin guidelines](docs/PLUGIN-GUIDELINES.md).
2. Add an entry to `.claude-plugin/marketplace.json`:

   ```json
   {
     "name": "<name>",
     "source": "./plugins/<name>",
     "description": "What the plugin does"
   }
   ```

3. Add the plugin to the table in [README.md](README.md) and its owner to [CODEOWNERS](CODEOWNERS).
4. Check it, then open a pull request.

## Change a plugin

Raise `version` in its `plugin.json`, or users won't get the change, and describe the change in its `CHANGELOG.md`. See [Releases](docs/RELEASES.md).

## Rename or remove a plugin

The plugin `name` is stored in users' settings, so a plain rename breaks their installs.

- To change only the label users see, set `displayName`.
- To rename or remove, update `plugins` and add the old name to `renames`. Never delete old lines from `renames`.

  ```json
  "renames": {
    "old-name": "new-name",
    "removed-plugin": null
  }
  ```

Never change the marketplace `name`: it is part of every install id.

## Check locally

Needs Node.js 22 and Claude Code. Run from the repository root:

```bash
node scripts/validate-marketplace.mjs origin/main
claude plugin validate --strict .
claude plugin validate --strict plugins/<name>
```

To try the plugin without installing it:

```bash
claude --plugin-dir plugins/<name>
```

While the catalog is empty, leave out `--strict` for `.`: Claude Code warns about a marketplace without plugins.

After changing a script, run `node --test scripts/*.test.mjs`.
