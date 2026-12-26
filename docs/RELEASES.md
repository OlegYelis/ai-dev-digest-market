# Releases

Each plugin has its own version. Merging to `main` is the release: there is no separate publish step.

## SemVer

| Change | Raise | Example |
| :- | :- | :- |
| Fix, wording, docs | patch | 1.2.3 → 1.2.4 |
| New skill, agent or option | minor | 1.2.3 → 1.3.0 |
| Removed or renamed skill, new required tool or permission, changed behavior | major | 1.2.3 → 2.0.0 |

Before 1.0.0, breaking changes raise the minor version. CI fails when files in a plugin change and its version doesn't go up.

## Release

1. In the pull request, raise `version` in `plugin.json` and add a `## <version>` section to the plugin's `CHANGELOG.md`.
2. After the merge, tag the version:

   ```bash
   git switch main && git pull
   node scripts/release.mjs <name>
   ```

The script refuses to run on anything but the latest `main`, then runs `claude plugin tag --push`, which creates the tag `<name>--v<version>`. Never move or reuse a tag. Without a tag, a version can't be restored by the rollback script.

Tag before the next pull request that changes the same plugin is merged.

## How users update

Users get a new copy only when the version changes. Auto-update is off by default, so tell them about major changes and security fixes.

```bash
claude plugin marketplace update ai-dev-digest-market
claude plugin update <name>@ai-dev-digest-market
```

## Rollback

Users get a new copy only when the version changes, so a rollback ships the old files under a new, higher version. For example, 1.3.0 is broken and 1.2.4 was good: the 1.2.4 files are released as 1.3.1.

```bash
node scripts/rollback.mjs <name> <good-version>
```

The script creates a branch from the latest `main`, restores the files from the tag, raises the version and adds a changelog section. It commits and pushes nothing. Review the result, add the reason to `CHANGELOG.md`, open a pull request, and release it as usual.

The script restores only `plugins/<name>/`. If the broken release also changed the plugin's entry in `marketplace.json`, restore that by hand.
