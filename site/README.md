# Catalog site

A static site for searching this marketplace. It is a separate project: nothing in `site/` is part of a plugin, and the marketplace doesn't depend on it.

Specification: [SITE-SPEC.md](https://github.com/ai-agentic-engineering-neo/dev-digest-ai-marketplace/blob/main/docs/SITE-SPEC.md).

## Run

Needs Node.js 22.18 or later. In `site/`:

```bash
npm ci
npm run dev     # builds the index, then starts the site
npm test
npm run build   # output in dist/
```

`scripts/build-index.mjs` reads `.claude-plugin/marketplace.json` and `plugins/` one level up and writes `public/`, which is not committed. To try the site on another marketplace, run `node scripts/build-index.mjs <path>` and then `npx vite`.

## Publish

[`.github/workflows/site.yml`](../.github/workflows/site.yml) checks the site on pull requests and publishes it on every push to `main` that changes the site or the catalog. It works after one setting: **Settings → Pages → Source: GitHub Actions**.

## Collections

`collections.json` is edited by hand. Unknown ids are dropped with a warning.

```json
[
  {
    "id": "react-starter",
    "title": "Starter pack for React",
    "description": "What to install first",
    "items": ["plugin:<name>", "skill:<plugin>/<skill>"]
  }
]
```

The id of an artifact is the last part of its address on the site: `#/artifact/<id>`.

## Interface texts

All in `src/i18n/en.ts`, including the texts of `index.html`, the feeds and the generated descriptions.
