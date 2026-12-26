---
name: onion-architecture
version: "1.0.0"
description: "Onion Architecture for TypeScript backends (examples use Fastify, Zod and Drizzle): which ring a file belongs to, which imports are allowed, how routes, services, repositories, adapters and ports split responsibilities, where parsing happens, and how to add a module, endpoint, table access or external integration without leaking infrastructure into the core. Use when adding or changing a route, service, repository, adapter, helper or contract in a layered backend, wiring a DI container, integrating an external service, reviewing a backend change for structure, or asking 'where should this live?' — even if the user only says 'add an endpoint for X' or 'store Y in the DB'."
---

# Onion Architecture

One rule: **dependencies point inward.** Outer rings know inner rings; inner rings never
know outer ones. The domain does not know about HTTP, the database or a concrete vendor.
It describes what it needs as an interface (a *port*), and the outside plugs in an implementation
(an *adapter*).

This skill decides **placement and direction**. For how to write good code within each tool,
see the skills in the table at the end.

## First: map the rings to this project

The paths in this skill are an **example layout**, not a required one. Before you apply a rule:

1. Read the project's own architecture rules (`AGENTS.md`, `CLAUDE.md`, architecture docs). They
   win over this skill.
2. Find which folders play each role below by looking at existing modules. Follow their names.
3. If the project is not layered like this, don't restructure it as a side effect. Apply only the
   direction rule to new code, and propose anything bigger to the user.

| Ring | Role | Example path |
|---|---|---|
| Domain model | contracts, entities, pure business logic | `src/contracts/**`, `src/domain/**` |
| Domain services / ports | interfaces for the outside world, pure rules of one module | `src/ports/**`, `src/modules/<m>/helpers.ts`, `constants.ts` |
| Application | use-case orchestration | `src/modules/<m>/service.ts` |
| Infrastructure | database, SDKs, file system, queues | `src/modules/<m>/repository.ts`, `src/db/**`, `src/adapters/**`, `src/platform/**` |
| Presentation | HTTP, CLI or job entry points | `src/modules/<m>/routes.ts`, `src/app.ts` |
| Composition root | builds concrete objects and wires them | `src/platform/container.ts` |

Full import matrix and edge cases → [references/rings.md](references/rings.md).

## Seven rules

1. **Domain is pure.** It imports only itself and a schema library: no web framework, ORM, SDKs,
   `fs`, `child_process` or `process.env`. A side effect it needs arrives as an injected port.
2. **Services depend on ports, not tools.** A service gets its dependencies from outside and never
   imports the ORM, the database client, a concrete adapter or the web framework. It throws
   application errors and never touches the HTTP response.
3. **Routes are thin.** They parse input, call **their own** service and return a contract type.
   They contain no queries, repositories or business `if`s.
4. **Repositories own persistence.** Each one is the only place in its module that knows tables,
   operators and transactions. It returns contract types (or plain row types that stay in the
   module), never tables or query builders.
5. **Every external system is behind a port.** New integration: an interface in the inner ring, an
   implementation in the adapters folder, a fake for tests, and wiring in the composition root.
6. **Parse at the edges, trust inside.** Schemas run where data enters: HTTP input, LLM output,
   third-party responses, env and secrets, files. Inside the core, types are enough; don't re-parse.
7. **Modules don't reach into each other.** Cross-module access goes through the composition root
   or a public facade. Shared pure code moves inward. It does not move sideways.

## Where does it go: decide in order

1. **Data shape exchanged between modules, services or with a client?** → contract.
2. **Pure business logic, no I/O?** → domain.
3. **Pure rule or mapping for one module?** → the module's helpers (values → its constants).
4. **Talks to the database?** → the module's repository.
5. **Talks to anything else outside the process?** → port + adapter.
6. **Orchestrates steps of a use case?** → the module's service.
7. **HTTP shape, status or auth context?** → the module's routes.
8. **Process-wide infrastructure (queue, event bus, config, logger)?** → platform code, reached
   through the composition root.

## Workflow

1. Put each new file in a ring using the list above. If you can't place it, it is probably doing
   two jobs, so split it.
2. Write inside-out: contract → helper or domain logic → port → repository or adapter → service →
   route → wiring.
3. If the project has an import check (dependency-cruiser, `eslint-plugin-boundaries`, Nx module
   boundaries), run it. Never extend its list of known violations to silence a new one. If there is
   no check, compare the changed imports with [references/rings.md](references/rings.md).
4. If you touch a file that already breaks a rule, mention it in your reply. Fix it only if it's in
   scope or the user asks.

Playbooks for common tasks (new module, new endpoint, new adapter, moving a query out of a
route) → [references/playbooks.md](references/playbooks.md).

## Per-tool practices

| Tool | Reference |
|---|---|
| Fastify (routes, plugins, errors, encapsulation) | [references/fastify.md](references/fastify.md) |
| Drizzle + Postgres (repositories, transactions, row mapping) | [references/drizzle.md](references/drizzle.md) |
| Zod (contracts, boundary parsing, LLM output) | [references/zod-boundaries.md](references/zod-boundaries.md) |
| Ports & adapters, DI container, testing | [references/ports-adapters.md](references/ports-adapters.md) |
| Sources and further reading | [references/sources.md](references/sources.md) |

With another framework or ORM, keep the rules and translate the examples.

## What to avoid (YAGNI)

- A DI framework when a hand-written container and constructor arguments are enough.
- A generic `BaseRepository<T>`, Unit of Work or entity classes on top of schema contracts.
- Renaming folders to `domain/ application/ infrastructure/` when the rings already map onto the
  existing layout.
- An interface for a repository before a second implementation or a test fake needs one.

## Related skills

`fastify-best-practices` · `drizzle-orm-patterns` · `postgresql-table-design` · `zod` ·
`typescript-expert` · `security` (trust boundaries)
