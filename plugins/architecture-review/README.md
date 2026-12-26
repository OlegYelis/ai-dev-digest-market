# architecture-review

A read-only agent, `architecture-reviewer`, that checks whether a change respects your project's architecture: where code lives and what it imports.

It looks at layer boundaries, dependency direction, module isolation, frontend placement, duplicated contracts and hand-edited generated files. It doesn't review style, bugs, tests, performance or security.

## Install

```text
/plugin marketplace add OlegYelis/ai-dev-digest-market
/plugin install architecture-review@ai-dev-digest-market
```

This also installs [`engineering-paved-path`](../engineering-paved-path/README.md), which holds the architecture skills the agent uses.

## Use

Review the current branch, including uncommitted files:

```text
@agent-architecture-review:architecture-reviewer review my changes
```

Name the base, the rules or the check command when you want to be exact:

```text
Use architecture-review:architecture-reviewer on the diff against origin/main.
Rules: docs/architecture.md. Check command: npm run lint:boundaries.
```

Or state the rules in the request:

```text
Use architecture-review:architecture-reviewer on this branch. Rules:
1. Files in src/domain must not import from src/infra or any framework.
2. Only src/container.ts creates repositories and API clients.
```

## Where the rules come from

The first source that covers a question wins:

1. Rules in your request.
2. The project's `AGENTS.md`, `CLAUDE.md` and architecture docs.
3. The project's boundary configuration, such as dependency-cruiser or `eslint-plugin-boundaries`.
4. The skills `onion-architecture` and `frontend-ui-architecture`, only where your project is already organised that way.

The better your project's rules are written down, the more precise the review.

## What you get

A report with a verdict, the checks that ran, and findings. Each finding has a location, the quoted line, the rule it breaks and a one-line fix.

| Severity | Meaning |
| :- | :- |
| `CRITICAL` | Merging breaks a boundary in new code or a contract between packages |
| `WARNING` | A clear violation that breaks nothing now |
| `SUGGESTION` | Optional improvement |

The verdict is `FAIL` with at least one `CRITICAL`, `PASS_WITH_WARNINGS` or `PASS`. Problems that existed before your change are listed separately and don't affect it.

## Good to know

- **It doesn't change files.** It has no edit tools. It can run shell commands and is instructed to use only read-only ones and your check command, so your permission settings still apply.
- **A check that couldn't run is reported as `SKIPPED`**, not as passed.

## Requirements and data

Needs git and `engineering-paved-path`. No hooks, scripts or MCP servers, and nothing is sent anywhere.

See [COMPATIBILITY.md](COMPATIBILITY.md) for versions and [CHANGELOG.md](CHANGELOG.md) for releases.
