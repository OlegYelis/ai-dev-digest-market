# engineering-paved-path

Thirteen engineering skills for TypeScript web apps: React and Next.js on the front, Fastify, Drizzle and Postgres on the back, plus architecture, testing and security. Claude loads a skill when your task matches it, so its advice follows the same rules every time.

The skills aren't tied to any project. Where they show folder names, those are examples: your project's `AGENTS.md`, `CLAUDE.md` and existing structure win.

## Install

```text
/plugin marketplace add OlegYelis/ai-dev-digest-market
/plugin install engineering-paved-path@ai-dev-digest-market
```

## Skills

| Skill | Use it for |
| :- | :- |
| **Frontend** | |
| `react-best-practices` | Components, hooks, state, performance and common mistakes |
| `next-best-practices` | App Router, server and client components, data fetching, caching, metadata |
| `frontend-ui-architecture` | Where a component, hook, helper or constant should live, and how to split a large component |
| **Backend** | |
| `fastify-best-practices` | Routes, plugins, schemas, error handling, logging, deployment |
| `onion-architecture` | Which layer code belongs to, which imports are allowed, ports and adapters |
| `drizzle-orm-patterns` | Schema, queries, relations, transactions, migrations |
| `postgresql-table-design` | Tables, data types, constraints, indexes |
| **Testing** | |
| `unit-testing` | Vitest unit tests: fixed clock, cleanup, mocks only at I/O boundaries |
| `react-testing-library` | Component and hook tests |
| **Everywhere** | |
| `typescript-expert` | Types, compiler performance, tooling, migrations |
| `zod` | Schemas, parsing, error messages, type inference |
| `security` | OWASP Top 10:2025, auth, input handling, uploads, secrets |
| `mermaid-diagram` | Flowcharts, sequence, ER, class and state diagrams in Markdown |

## Use

Just describe the task. Claude picks the skill from its description:

```text
Add an endpoint that cancels an order.
This component is 400 lines long, split it.
Write tests for src/pricing.ts.
```

To load a skill yourself, use its full name:

```text
/engineering-paved-path:onion-architecture where should the email client live?
```

`next-best-practices` is the exception: Claude loads it on its own, and it isn't in the `/` menu.

## How the skills divide the work

Two skills decide **where** code goes: `onion-architecture` on the backend and `frontend-ui-architecture` on the frontend. The others describe **how** to write it. When they overlap, each skill points to the one that owns the question.

## Use it from another plugin

Add it to your `plugin.json` and refer to skills by their full name:

```json
"dependencies": [{ "name": "engineering-paved-path", "version": "^1.0.0" }]
```

```yaml
# agents/<agent>.md
skills:
  - engineering-paved-path:zod
```

`architecture-review` and `sdd-engineering` in this marketplace work this way.

## Requirements, scripts and data

- No other plugins, hooks or MCP servers, and nothing is sent anywhere.
- One optional script: `typescript-expert/scripts/ts_diagnostic.py` (Python 3) prints TypeScript diagnostics for the current project. Claude runs it only when it needs them, with your usual permission prompts.

See [COMPATIBILITY.md](COMPATIBILITY.md) for versions, [CHANGELOG.md](CHANGELOG.md) for releases and [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md) for the authors of the skills that come from other repositories.
