# sdd-engineering

Spec-Driven Development for Claude Code. Instead of going from an idea straight to code, you go through three documents you can check: a **spec** (what to build), a **plan** (how to build it) and a **report** (what was built and verified).

You approve the spec and the plan. Agents do the rest and never commit, push or open a pull request.

## Install

```text
/plugin marketplace add OlegYelis/ai-dev-digest-market
/plugin install sdd-engineering@ai-dev-digest-market
```

The three plugins it depends on are installed with it.

## How it works

```mermaid
flowchart TD
  U[Request and designs] --> SC[spec-creator]
  R[researcher] -. research .-> SC
  R -. research .-> P
  SC --> G1{You approve the spec}
  G1 --> P[implementation-planner]
  P --> G2{You approve the plan}
  G2 -->|new session| I
  subgraph RP["/sdd-engineering:run-plan"]
    I[implementer × N] --> V[plan-verifier]
    V -->|gaps| I
    V -->|complete| A[architecture-reviewer]
    A -->|findings| F[implementer: fixes]
    F --> A
    A -->|clean| T[final run of your checks]
  end
  T --> D[Report]
  D -. by hand .-> W["/sdd-engineering:workflow-retro"]
```

| Step | Who | Result |
| :- | :- | :- |
| 1. What to build | `spec-creator` agent | `specs/<date>-<feature>.md` with testable acceptance criteria |
| 2. How to build it | `implementation-planner` agent | `<spec>.plan.md` next to the spec: steps, order, tests, skills per file |
| 3. Build and check | `run-plan` skill | Code, tests and a report |
| 4. Learn from the run (optional) | `workflow-retro` skill | A report on tokens, time, failures and possible improvements |

## Walkthrough

### 1. Write the spec

Start the agent as the main session, because it needs to ask you questions:

```bash
claude --agent sdd-engineering:spec-creator
```

```text
Users should be able to cancel an order until it ships. Design: <Figma link or path to a mockup>
```

It asks what it can't work out, writes a draft, then goes through the open questions. When you're happy with the spec, change `Status: draft` to `Status: approved` in the file.

### 2. Make the plan

In a normal session:

```text
Use sdd-engineering:implementation-planner to plan specs/2026-01-15-cancel-order.md
```

The planner maps every requirement to a step and a test. If the spec has a gap, it stops and says so instead of filling it in. Read the plan, answer its questions, and ask for changes until it says `Status: READY`.

### 3. Run it

Start a new session so that the planning conversation doesn't take up context:

```text
/sdd-engineering:run-plan specs/2026-01-15-cancel-order.plan.md
```

What happens:

1. **Implement.** One agent for the whole plan, or several in parallel for steps that don't share files.
2. **Verify.** `plan-verifier` checks each plan item against the code. Gaps go back to an implementer.
3. **Review.** `architecture-reviewer` checks the change. Critical findings and warnings are fixed automatically, for two rounds by default. What's left is your decision.
4. **Final run.** Your project's own checks run once more.

Then review the diff and commit it yourself.

### 4. Look back

In the same session, when a run was long or went badly:

```text
/sdd-engineering:workflow-retro
```

It proposes improvements and applies none of them.

## Options

`/sdd-engineering:run-plan <plan.md> [options]`

| Option | Meaning | Default |
| :- | :- | :- |
| `mode:single`, `mode:multi` | One implementer, or one per independent step | From the plan |
| `base-ref:<ref>` | What the change is compared with | Merge base with the default branch |
| `max-fix:<n>` | Limit of review fix rounds | `2` |

Other inputs go in plain text in your request:

| Input | For | Default |
| :- | :- | :- |
| `spec-dir:<path>` | `spec-creator` | Where the project keeps specs, else `specs/` |
| `plan-dir:<path>` | `implementation-planner` | Next to the spec |
| `check:<command>` | `implementation-planner` | The import check found in your project, if any |
| `retro-dir:<path>` | `workflow-retro` | `docs/workflow-retros/` |

Test and build commands aren't configured here. The planner takes them from your project's docs, manifests and CI.

## What's inside

| Component | Model | Can change |
| :- | :- | :- |
| Agent `spec-creator` | Opus | Spec files |
| Agent `implementation-planner` | Opus | Its plan file |
| Agent `implementer` | Sonnet | Code and tests listed in the plan |
| Agent `plan-verifier` | Sonnet | Nothing |
| Skill `run-plan` | Your session's model | Nothing itself, starts the agents |
| Skill `workflow-retro` | Your session's model | Its report and ledger |

These limits are instructions to the agents. What Claude Code enforces is your permission settings, plus the missing edit tools of `plan-verifier`.

From the other plugins:

| Plugin | Used for |
| :- | :- |
| [`research-tools`](../research-tools/README.md) | `researcher` looks things up for the spec and the plan |
| [`architecture-review`](../architecture-review/README.md) | `architecture-reviewer` in `run-plan` |
| [`engineering-paved-path`](../engineering-paved-path/README.md) | Skills for the planner, implementers and reviewer |

You can use any agent on its own, for example `@agent-sdd-engineering:plan-verifier` to check a branch against a plan.

## Tips

- **Write your rules down.** The agents read `AGENTS.md` and `CLAUDE.md`. Commands, folder roles and known gotchas there make every step better.
- **Start clean.** Commit or stash other work before `run-plan`, or it ends up in the review.
- **Permissions.** Implementers ask before editing files, like any session. Turn on accept-edits mode if you want them to run without stopping.
- **Small change?** Skip this workflow. It pays off when a feature has several requirements or touches several modules.

## Limits

- No security review. Run one before merging a change that touches user input, auth, secrets or external data.
- No separate documentation or test-writing step. Tests come from the plan and are written with the code.
- One run uses many agent calls, so it costs more than a single prompt. That's why `run-plan` starts only when you type it.

## Requirements and data

- git, and the three plugins above.
- Python 3 for `workflow-retro`. Its script reads this project's session transcripts in `~/.claude/projects/` and writes counts, names and paths to the ledger. Nothing leaves your machine through it.
- Figma plugin (optional), so that `spec-creator` can read Figma links.
- No hooks or MCP servers.

See [COMPATIBILITY.md](COMPATIBILITY.md) for versions and [CHANGELOG.md](CHANGELOG.md) for releases.
