# Folder structure

Paths are relative to the frontend's `src/` and show an example layout. Follow the project's own
folder names when they differ.

## Contents
- [Structuring strategies](#structuring-strategies)
- [Colocation](#colocation)
- [Component folder anatomy](#component-folder-anatomy)
- [Naming](#naming)
- [Constants, helpers, utils — and the difference](#constants-helpers-utils)
- [Promotion ladder](#promotion-ladder)
- [Imports, public surfaces, barrels](#imports-public-surfaces-barrels)
- [When the app outgrows this](#when-the-app-outgrows-this)

## Structuring strategies

| Strategy | Shape | Good for | Breaks when |
|---|---|---|---|
| **Flat** | everything in `src/` or `components/` | prototypes, < ~15 files | you can't find anything |
| **By type** | `components/`, `hooks/`, `utils/`, `constants/` at the top | small apps, libraries | one change touches 5 top-level folders; global folders grow without owners |
| **By route / colocation** | `app/<route>/_components/...` + shared `components/`, `lib/` | Next.js apps where screens ≈ features | one domain spans many routes and scatters |
| **By feature** (Bulletproof React, feature-driven) | `features/<domain>/{api,components,hooks,utils}` + thin `app/` | medium/large apps, several domains | cross-feature imports creep in without lint rules |
| **Feature-Sliced Design** | layers `app/pages/widgets/features/entities/shared` × slices × segments | large apps, several teams | overhead for small teams |

**First identify the strategy the project already uses and follow it.** For a new Next.js App Router
project, start with route colocation: `src/components` for cross-route UI and `src/lib` for
cross-route logic and server state. Feature-first and FSD are the growth path, not the default —
see the last section. The rest of this file describes route colocation.

## Colocation

Put code as close as possible to where it's used: the component, its constants, helpers, styles,
hooks, child components and test share one folder. Benefits: deleting a feature deletes one
folder; reviewers see everything a change touches; nothing global accumulates without an owner.

Colocation applies to tests too: `Name.test.tsx` sits next to `Name.tsx` (helpers can be tested
from the component test or a `helpers.test.ts` next to them).

## Component folder anatomy

```
<PascalName>/
├── <PascalName>.tsx       JSX + event wiring
├── index.ts               public surface: export { X, X as default } from "./X";
├── constants.ts           named values, lookup maps, option lists, grid templates
├── helpers.ts             pure functions — no React, no I/O
├── styles.ts              export const s = { … } as const  (satisfies CSSProperties; functions for dynamic styles)
├── types.ts               local, non-contract types shared by several files (rare)
├── <PascalName>.test.tsx
├── hooks/use<Thing>.ts    component-local stateful logic (only if needed)
└── _components/<Child>/   children only this component renders — same anatomy
```

Files appear only when they have content; don't create empty ones for symmetry.

If the project uses style objects, a canonical `styles.ts` (with Tailwind or CSS Modules, follow
that instead):

```ts
import type { CSSProperties } from "react";

export const s = {
  toolbar: { display: "flex", alignItems: "center", gap: 10 } satisfies CSSProperties,
  pill: (c: string, active: boolean): CSSProperties => ({ border: `1px solid ${c}`, background: active ? c : "transparent" }),
} as const;
```

## Naming

| Thing | Convention | Example |
|---|---|---|
| Route-local component folder + file | PascalCase | `_components/OrdersPanel/OrdersPanel.tsx` |
| App-wide component folder | kebab-case; parts inside are PascalCase | `components/data-table/HeaderCell/` |
| Hook | `use` + PascalCase, camelCase file | `useGlobalShortcuts.ts`, `useOrders` |
| Server-state hook file | domain name | `lib/hooks/orders.ts` |
| Constant | SCREAMING_SNAKE_CASE, with a one-line doc comment saying what it means | `LOW_STOCK_THRESHOLD` |
| Helper | verb or noun phrase describing the result | `visibleOrders`, `latestPerCustomer`, `invoiceUrl` |
| Styles object | `s` | `s.toolbar` |
| Messages file | area name | `messages/en/orders.json` |

These are defaults. Follow the casing of the area you add to.

## Constants, helpers, utils

- **Constant** — a named *value*: threshold, enum-like map, option list, column layout, poll
  interval. Lives in `constants.ts` of its narrowest consumer. Names a magic literal so it can be
  changed in one place and explains itself.
- **Helper** — a pure *function tied to this domain or screen*: filter orders by status, group
  items by category, map a contract into view rows. Lives in `helpers.ts` next to its consumer.
  Knows the project's domain types.
- **Util** — a pure *function with no domain knowledge*: URL encoding, number formatting, date math.
  Could be copied into another project unchanged. These live in `src/lib/<name>.ts`
  (`format-money.ts`, `date-range.ts`). Name the file after what it does instead of growing a
  general `utils/` folder; if the project already has one, use it.

Rule of thumb: if the function imports a domain type, it's a helper and stays near the screen;
if it doesn't and two routes use it, it's a util in `src/lib`.

None of them contain React state, effects or I/O. Once a function needs `useState`, it's a hook;
once it needs the network, it belongs in `src/lib/hooks`.

## Promotion ladder

| Used by… | Lives in |
|---|---|
| one component | that component's folder |
| a component and its nested children | the parent's folder; children import `../../constants` |
| several components of one route | `<route>/constants.ts` / `helpers.ts` / `styles.ts`, or a shared child in `<route>/_components/` |
| two or more routes — UI | `src/components/<kebab-name>/` |
| two or more routes — logic, no JSX | `src/lib/<name>.ts`, or the helpers of the shared component it belongs to |
| client **and** server | the project's shared contracts package |

When promoting: move the tests with the code, update every import, leave no copy or re-export
shim in the old place.

## Imports, public surfaces, barrels

- Import a folder through its `index.ts`, not its internal files. `index.ts` defines what the
  folder promises to others (`components/data-table/index.ts` exports only `DataTable` and its
  `Column` type).
- A per-component `index.ts` is fine. Don't add **aggregate** barrels (an `index.ts`
  re-exporting every component in `_components/` or `components/`): they hide where a symbol comes
  from, invite import cycles and slow tooling.
- Use the project's alias (`@/…`) for anything outside the current component folder, `./` inside it.
  Don't spread long `../../../../` chains, and don't rewrite old ones unasked.
- Import contracts with `import type` unless the client really needs a runtime value, so that shared
  code doesn't end up in the bundle.

## When the app outgrows this

Signals: one domain (orders, customers) has UI in 3+ routes plus `src/components`, helpers split
across `src/lib` and several `helpers.ts`; `src/components` mixes generic and domain widgets;
`lib/hooks/<domain>.ts` passes a few hundred lines.

Next step — feature-first:

```
src/
├── app/                 routes only: page.tsx composes features
├── features/<domain>/
│   ├── api/             React Query hooks + keys (from lib/hooks/<domain>.ts)
│   ├── components/      domain UI
│   ├── helpers/         pure domain logic
│   ├── constants.ts
│   └── index.ts         the feature's public surface
├── components/          generic, domain-free UI only
└── lib/                 api client, providers, generic utils
```

`app → features → components/lib → vendor`; features don't import each other's internals.
Enforce with `eslint-plugin-boundaries` or `import/no-restricted-paths`. Migrate one domain at a
time, tests move with files, no shims.

FSD is the step after that and only pays off with several teams or dozens of domains.

Either migration is a separate, agreed change — propose it; never start it inside a feature task.
