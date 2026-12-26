# Specification: four marketplace plugins

Status: implemented, 2026-12-26
Source of the components: [OlegYelis/dev-digest](https://github.com/OlegYelis/dev-digest), commit `33e9f0a`, folder `.claude/`

## 1. What we are building

Three plugins that can be used on their own, and one main plugin that combines them into a Spec-Driven Development (SDD) workflow.

| Plugin | Contents | Depends on |
|---|---|---|
| `engineering-paved-path` | 13 general skills (section 3) | — |
| `research-tools` | agent `researcher` | — |
| `architecture-review` | agent `architecture-reviewer` | `engineering-paved-path` |
| `sdd-engineering` | agents `spec-creator`, `implementation-planner`, `implementer`, `plan-verifier`; skills `run-plan`, `workflow-retro` | all three |

All dependencies are declared as `^1.0.0`. The user installs only `sdd-engineering`; Claude Code installs the rest.

`architecture-review` depends on `engineering-paved-path` because its agent falls back to the rules in `onion-architecture` and `frontend-ui-architecture`.

### Dependency graph

An arrow means "depends on". All versions are `^1.0.0`.

```mermaid
flowchart TD
  SDD["<b>sdd-engineering</b><br/>agents: spec-creator, implementation-planner,<br/>implementer, plan-verifier<br/>skills: run-plan, workflow-retro"]
  AR["<b>architecture-review</b><br/>agent: architecture-reviewer"]
  RT["<b>research-tools</b><br/>agent: researcher"]
  EPP["<b>engineering-paved-path</b><br/>13 shared skills"]
  SDD --> AR
  SDD --> RT
  SDD --> EPP
  AR --> EPP
```

Who calls whom at run time:

```mermaid
flowchart LR
  subgraph SDD["sdd-engineering"]
    SC[spec-creator]
    IP[implementation-planner]
    RP[/run-plan/]
    IM[implementer]
    PV[plan-verifier]
    WR[/workflow-retro/]
  end
  RES["research-tools:<br/>researcher"]
  ARR["architecture-review:<br/>architecture-reviewer"]
  SK["engineering-paved-path:<br/>13 skills"]
  SC -->|research| RES
  IP -->|research| RES
  RP -->|starts| IM
  RP -->|starts| PV
  RP -->|starts| ARR
  SC -->|skills| SK
  IP -->|skills| SK
  IM -->|skills| SK
  ARR -->|skills| SK
```

**Not ported:** product specs, secrets, cache and instructions specific to DevDigest. These also stay in dev-digest:

- agents `brainstorm`, `security-reviewer`, `test-writer`, `doc-writer`;
- skills `sdd` (`run-plan` replaces its execution part), `pr-self-review`, `engineering-insights`;
- hooks from `settings.json`.

## 2. Repository structure

```
.claude-plugin/marketplace.json        # catalog, 4 entries
evals/                                 # evals for plugins with dependencies
plugins/
├── engineering-paved-path/
│   ├── .claude-plugin/plugin.json
│   ├── skills/<13 skills>/SKILL.md
│   ├── evals/                         # 4 cases for unit-testing
│   ├── README.md
│   ├── CHANGELOG.md
│   ├── COMPATIBILITY.md
│   └── THIRD-PARTY-NOTICES.md
├── research-tools/
│   ├── .claude-plugin/plugin.json
│   ├── agents/researcher.md
│   ├── README.md
│   ├── CHANGELOG.md
│   └── COMPATIBILITY.md
├── architecture-review/
│   ├── .claude-plugin/plugin.json
│   ├── agents/architecture-reviewer.md
│   ├── README.md
│   ├── CHANGELOG.md
│   └── COMPATIBILITY.md
└── sdd-engineering/
    ├── .claude-plugin/plugin.json     # three dependencies
    ├── agents/                        # 4 agents
    ├── skills/run-plan/SKILL.md
    ├── skills/workflow-retro/         # SKILL.md, reference files, scripts/
    ├── README.md                      # how everything works together
    ├── CHANGELOG.md                   # versions and releases
    └── COMPATIBILITY.md
```

The catalog site reads this structure as it is.

## 3. Where shared skills live

Rule: a skill that describes **how to write code** lives only in `engineering-paved-path`. A skill that **runs the SDD workflow** lives in `sdd-engineering`. There are no copies: other plugins use the full name, for example `engineering-paved-path:zod`.

| Skill | Preparation | Used by |
|---|---|---|
| `onion-architecture` | generalize | planner, implementer, architecture-reviewer |
| `frontend-ui-architecture` | generalize | planner, implementer, architecture-reviewer |
| `security` | small fix | planner, implementer; spec-creator when needed |
| `zod` | small fix | planner, implementer; spec-creator when needed |
| `mermaid-diagram` | small fix | spec-creator, planner |
| `unit-testing` | generalize | planner, implementer |
| `react-testing-library` | small fix | planner, implementer |
| `react-best-practices` | unchanged | implementer |
| `next-best-practices` | unchanged | implementer |
| `fastify-best-practices` | unchanged | implementer |
| `typescript-expert` | unchanged | implementer |
| `drizzle-orm-patterns` | unchanged | implementer |
| `postgresql-table-design` | unchanged | planner, implementer |

`researcher` and `plan-verifier` don't preload skills. `plan-verifier` reads only the rules that the plan refers to.

"Generalize" means:

- **`onion-architecture`**: layers are described by role, not by the paths `server/` and `reviewer-core/`. `check.sh` and the dependency-cruiser config are not ported, because they are tied to the DevDigest structure. The project supplies its own check command.
- **`frontend-ui-architecture`**: `client/` and `@devdigest/*` are removed; the placement principles stay.
- **`unit-testing`**: "the project's existing fake provider" replaces `MockLLMProvider` and concrete paths.

## 4. How SDD works

```mermaid
flowchart TD
  U[Request and designs] --> SC[spec-creator]
  R[research-tools:researcher] -. research .-> SC
  R -. research .-> P
  SC --> G1{A person approves the spec}
  G1 --> P[implementation-planner]
  P --> G2{A person approves the plan}
  G2 -->|new session| I
  subgraph RP["run-plan"]
    I[implementer × N] --> V[plan-verifier]
    V -->|gaps| I
    V -->|complete| A[architecture-review:architecture-reviewer]
    A -->|CRITICAL / WARNING| F[implementer: fixes]
    F --> A
    A -->|clean| T[final run of the checks]
  end
  T --> D[Report, no commit or push]
  D -. by hand .-> W[workflow-retro]
```

1. **`spec-creator`** describes *what* to build: one spec file with EARS criteria. It runs as the main session (`claude --agent sdd-engineering:spec-creator`), because a subagent can't ask the user questions.
2. **`implementation-planner`** describes *how* to build it: a `<spec-id>.plan.md` file next to the spec, with steps, dependencies, parallel groups and skills for each file.
3. **`run-plan`** executes an approved plan. Without a plan it stops and asks for the path. It is manual only (`disable-model-invocation: true`), because a run is expensive:
   `/sdd-engineering:run-plan <plan.md> [mode:single|multi] [base-ref:<ref>] [max-fix:<n>]`
4. **`workflow-retro`** analyses a finished run: tokens, cost, parallelism, failures. It only proposes changes.

`run-plan` is based on `sdd/SKILL.md` and `sdd/execute.md`. It keeps their rules: `plan-verifier` first, then the review; at most two fix rounds by default; never a commit, push or PR. Differences from `sdd`:

- `implementer` fixes gaps in tests, because `test-writer` is not ported;
- it writes no documentation;
- the report states that no separate security review was done.

## 5. What changes during the port

**DevDigest paths become explicit inputs:**

| Input | Default | Used by |
|---|---|---|
| spec folder | `specs/` | spec-creator, planner |
| plan path | required | run-plan, implementer, plan-verifier |
| base ref | `git merge-base HEAD <default branch>` | run-plan, plan-verifier, architecture-reviewer |
| check commands | from the plan; the planner takes them from `AGENTS.md`, `CLAUDE.md` or project scripts | implementer, run-plan |
| architecture rules | the project's `AGENTS.md` / `CLAUDE.md` and the two architecture skills | architecture-reviewer |
| `mode` (`single` or `multi`) | from the plan | run-plan |
| `max-fix` | `2` | run-plan |
| `retro-dir` | `docs/workflow-retros/` | workflow-retro |

**Other changes:**

- `groundFindings`, `wrapUntrusted`, `vendor/shared`, `INSIGHTS.md` and `server/clones` are removed from all agents.
- The planner used to take its "file → skills" map from the `pr-self-review` script. A short table in the agent replaces it.
- Agents and skills from other plugins are called only by full name.
- `workflow-retro` starts its script through `${CLAUDE_SKILL_DIR}/scripts/metrics.py`. This variable works in `SKILL.md` but isn't documented for agent bodies, so agents don't use it.
- `permissionMode: acceptEdits` is removed from `implementer`: Claude Code ignores this field in plugin agents. The user chooses the permission mode, and the README says so.
- `scripts/__pycache__/` and `fastify-best-practices/tile.json` are not copied.

## 6. Registration

`.claude-plugin/marketplace.json` has `name: ai-dev-digest-market`, `owner` and four entries with `name`, `source: ./plugins/<name>` and `description`.

In the Claude Code format `owner` exists only at marketplace level, so a plugin names its owner in `author` in `plugin.json`. The version also lives only in `plugin.json`.

```json
{
  "name": "sdd-engineering",
  "version": "1.0.0",
  "description": "Spec-Driven Development: spec, plan, implement, verify, retro.",
  "author": { "name": "AI Dev Digest" },
  "dependencies": [
    { "name": "engineering-paved-path", "version": "^1.0.0" },
    { "name": "research-tools", "version": "^1.0.0" },
    { "name": "architecture-review", "version": "^1.0.0" }
  ]
}
```

## 7. README, versions and releases

**README** of each plugin: purpose, contents, installation, usage examples. The `sdd-engineering` README also has the diagram from section 4, agent roles, the inputs table, a full example from request to retro, dependencies and limits.

**CHANGELOG.md** is in each plugin, because their versions are independent. The heading format is `## 1.0.0`, without a date, as `validate-marketplace.mjs` requires. The site takes release dates from git history.

**COMPATIBILITY.md** is in each plugin: Claude Code version, dependencies and external tools, such as Python 3 for `workflow-retro`. It names only a version the plugin was tested with.

**SemVer:** patch for fixes, minor for new features, major for breaking changes, such as a renamed agent or a different plan format.

**Release:** update `version` and CHANGELOG, merge the PR, then run `node scripts/release.mjs <name>` on `main`. The tag looks like `sdd-engineering--v1.0.0`; Claude Code uses these tags to resolve dependency versions. Release the dependencies first and `sdd-engineering` last.

**Rollback:** `node scripts/rollback.mjs <name> <version>` restores the old files under a new patch version. Published tags are never rewritten.

**Renaming a plugin:** only together with an entry in `renames` in `marketplace.json`, so that existing users move to the new name.

**CI:** the existing `.github/workflows/validate.yml` checks the catalog, versions and every plugin on each PR.

## 8. Evals

Format: `claude plugin eval`, one folder per case.

`claude plugin eval` doesn't load a plugin without its dependencies. So the evals for `architecture-review` and `sdd-engineering` live in the root `evals/` folder and load all four plugins.

- **`engineering-paved-path`**: four `unit-testing` cases, without DevDigest paths.
- **`architecture-review`**: two cases, `flags-layer-violations` (must find the violations) and `passes-harmless-rename` (must invent nothing).
- **`sdd-engineering`**: four cases. `spec-creator` writes no code; the planner without a spec returns `NEEDS_INPUT`; `plan-verifier` finds a skipped step; `run-plan` without a plan stops.

The custom vitest eval framework from dev-digest is not ported.

## 9. Order of work

1. `engineering-paved-path`: port 10 skills, generalize 3.
2. `research-tools`.
3. `architecture-review`.
4. `sdd-engineering`: agents, `run-plan`, `workflow-retro`, README.
5. `marketplace.json`, evals, checks, PR, tags.

## 10. Acceptance criteria

- [x] `claude plugin validate --strict` passes locally for every plugin.
- [x] Installing `sdd-engineering` from a clean state adds all three dependencies.
- [x] No DevDigest paths or project names in `plugins/`.
- [x] `test_metrics.py` passes, and `workflow-retro` works from the plugin.
- [x] Evals pass (one or more runs per case).
- [x] `run-plan` and `workflow-retro` work on a small project that isn't DevDigest.
- [ ] The full cycle spec → plan → `run-plan` → `workflow-retro` in one go, including `mode:multi` and a review fix round.
- [ ] The catalog site shows the 4 plugins, the dependency graph and the releases. So far only its index build was checked.

## 11. What we learned

- **Skills from another plugin** work in an agent's `skills:` field by full name (`engineering-paved-path:zod`). Confirmed in the debug log of Claude Code 2.1.358.
- **Dependencies** install on their own: `sdd-engineering` adds the other three plugins.
- **Licenses.** Five third-party skills are under MIT, with authors listed in `THIRD-PARTY-NOTICES.md`. No license was found for `next-best-practices` in its source repository `vercel-labs/next-skills`. This must be settled before release.

## 12. Open questions

1. **Add `security-reviewer`?** Not by default. As a result `run-plan` does no separate security review.
2. **Keep `next-best-practices`?** It has no known license, and its authors have retired it.
