# research-tools

A read-only agent, `researcher`, that answers one concrete question from your codebase or the web and shows where each answer comes from.

Use it when finding the answer means reading a lot. The agent works in its own context and returns a short report, so your main conversation stays small.

## Install

```text
/plugin marketplace add OlegYelis/ai-dev-digest-market
/plugin install research-tools@ai-dev-digest-market
```

## Use

Mention the agent, or ask Claude to use it:

```text
@agent-research-tools:researcher where is rate limiting configured, and what depends on it?

Use research-tools:researcher to check how Next.js 16 caches fetch requests. Cite the docs.
```

For several independent questions, ask for one agent per question. They run in parallel.

## What it can do

| You ask | It looks at | You get |
| :- | :- | :- |
| Where is X, how does it work, who uses it? | Code, configuration, docs | Findings with `file:line` and a code map |
| Why was it done this way, and when? | Git history | Commits that explain it |
| What already exists for feature X? | Contracts, components, messages, docs | Declared pieces, including unused ones |
| How does a library or API behave? | Official docs, release notes, source | Findings with links, matched to the version you use |

Repository reports start with the commit they were made at, so you can tell when `file:line` references are out of date. Every report ends with a confidence level and a **Not found** section that says what was searched and where.

## Good to know

- **Ask one clear question.** For a vague request the agent returns up to five clarifying questions instead of guessing.
- **It doesn't change files.** It has no edit tools. It can run shell commands and is instructed to use only read-only ones, so your permission settings still apply.
- **It doesn't decide for you.** It reports facts; ask it for a comparison if you want options.

## Requirements and data

No other plugins, hooks, scripts or MCP servers. For web questions the agent sends search queries and page requests through Claude Code's `WebSearch` and `WebFetch`.

See [COMPATIBILITY.md](COMPATIBILITY.md) for versions and [CHANGELOG.md](CHANGELOG.md) for releases.
