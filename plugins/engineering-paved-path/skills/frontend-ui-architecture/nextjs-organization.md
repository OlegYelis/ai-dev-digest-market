# Next.js organization (App Router)

How to use the App Router's file system for *organization*. For rendering and
data-fetching mechanics (RSC, `"use client"` rules, caching, `loading`/`error` semantics) see
`next-best-practices`.

## Contents
- [`app/` is for routing](#app-is-for-routing)
- [Colocation and `_private` folders](#colocation-and-private-folders)
- [Route groups](#route-groups)
- [`src/` and project-level folders](#src-and-project-level-folders)
- [Thin `page.tsx`](#thin-pagetsx)
- [Where data and mutations go](#data-and-mutations)
- [Feature-driven layout with App Router](#feature-driven-layout)
- [Adding a route — checklist](#adding-a-route)

## `app/` is for routing

Every folder under `app/` is a URL segment; only `page.tsx` (or `route.ts`) makes it public.

A route folder contains `page.tsx`, optional route-level `constants.ts`/`helpers.ts`/`styles.ts`,
and `_components/`. Nothing app-wide lives under `app/`.

## Colocation and `_private` folders

Files next to `page.tsx` are safe to colocate — they don't become routes. The underscore prefix
(`_components/`) marks a folder as private: Next.js ignores it and its subfolders for routing.
Use `_components/` consistently for route-local UI, including nested
`_components/` inside a component for its private children.

Don't put routable-looking names (`page.tsx`, `layout.tsx`, `route.ts`) inside `_components`.

## Route groups

`(group)` folders organize routes without changing the URL — e.g. `app/(workspace)/orders/...`
and `app/(auth)/login` with different layouts. Introduce one only when
two sets of routes need different layouts, not for tidiness.

## `src/` and project-level folders

With `src/`, `app/` lives inside it and an alias such as `@/*` maps to `src/*`. Project
code that isn't a route lives beside `app/`, not inside it: `src/components`, `src/lib`,
`src/test`.

## Thin `page.tsx`

A page should: read params/search params, call `lib/hooks`, handle loading/error/not-found, and
compose `_components`. Derived values go to `helpers.ts`; multi-hook orchestration goes to a hook;
each tab/section is its own component.

URL-worthy UI state (tab, filters) is read from search params in the page and passed down.

Write new pages thin, and don't refactor old fat ones unasked.

## Data and mutations

Find out first where the project's backend lives, because it decides the rest.

**Separate backend** (Fastify, Nest, another service):

- reads and writes go through hooks in `src/lib/hooks/<domain>.ts` on one HTTP client;
- providers (query client, theme, toast) are mounted once from the root layout;
- don't add Server Actions or Route Handlers with business logic. They would be a second backend
  with its own auth, validation and contracts. If a Next-side endpoint is really needed (hiding a
  token, reshaping a third-party response), raise it with the user as an architecture decision.

**Next.js is the backend:**

- mutations live in `features/<domain>/actions.ts` or `app/<route>/actions.ts` with `"use server"`;
- data access lives in one layer, for example `src/lib/server/`, guarded by `server-only`. It checks
  authorization and returns only the fields the UI needs;
- pages read through that layer, not with inline queries.

If React Query data is prefetched on the server, prefetch in a Server Component →
`HydrationBoundary` → the same `lib/hooks` hook in the client component. The hook stays the single
owner of the query key.

## Feature-driven layout

If the app grows into feature folders (see the end of folder-structure.md), the App Router stays
thin: `app/<route>/page.tsx` imports from `features/<domain>` and composes; route-local
`_components` keep only glue that belongs to that one screen. Features never import from `app/`.

## Adding a route

- [ ] `app/<segment>/page.tsx`, thin; `"use client"` only if it calls hooks.
- [ ] Route-local UI in `app/<segment>/_components/<PascalName>/`.
- [ ] Data hooks in `src/lib/hooks/<domain>.ts` (new domain file if needed).
- [ ] UI strings where the project keeps them (for example `messages/en/<area>.json`).
- [ ] Reuse the project's UI kit and shared components for page chrome.
- [ ] Navigation entry added if the route is top-level.
