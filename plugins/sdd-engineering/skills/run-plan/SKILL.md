---
name: run-plan
description: "Executes an approved Implementation Plan: implementers by step or parallel group → plan-verifier gate → architecture review with a bounded fix loop → final run of the project's checks. Starts from a plan file; never writes specs or plans, never commits, pushes or opens pull requests."
argument-hint: "<plan.md> [mode:single|multi] [base-ref:<ref>] [max-fix:<n>] [notes]"
disable-model-invocation: true
---

# Run an Implementation Plan

You are the orchestrator, in the main session. You start agents, relay their questions and keep only their reports. You don't write product code, specs or plans yourself. Talk to the user in their language.

Input: $ARGUMENTS

## Arguments

| Token | Meaning | Default |
|---|---|---|
| path to the plan | **Required.** The Implementation Plan to execute | — |
| `mode:single` / `mode:multi` | overrides the plan's execution mode | from the plan |
| `base-ref:<ref>` | what the change is compared with | merge base of `HEAD` and the default branch |
| `max-fix:<n>` | cap on the review fix loop | `2` |
| free text | constraints for this run | — |

No plan path, or the file can't be read → ask for the path and stop. Don't look for a plan yourself and don't write one.

## Rules for the whole run

- **Agents:** `sdd-engineering:implementer`, `sdd-engineering:plan-verifier`, `architecture-review:architecture-reviewer`. If one is not available, stop and tell the user which plugin is missing. Don't do its job yourself.
- **Ask with `AskUserQuestion`** (recommended option first). Subagents can't ask: they return Blockers, and you relay them.
- **Continue, don't restart.** Send answers to the same agent with `SendMessage`, so it keeps what it already read. Start a fresh agent for a new task: each step, each fix round.
- **Brief with paths, not conclusions.** Give the plan path, spec path, base ref and changed files. Never paste the plan or add your own verdict.
- **Keep your context lean.** Keep each agent's status, IDs and paths. Don't re-read the files they changed.
- **Never** commit, push, open a pull request, or edit the spec or plan.
- After each phase, tell the user in 2–4 lines what happened and what's next.

## Phase 1 — Prepare

1. Read the plan: status, execution mode, steps, `Depends-on`, parallel groups, verification commands. `Status: NEEDS_INPUT` → stop: the user has to finish planning first.
2. Mode is `undecided` and there is no `mode:` argument → ask the user, with the plan's recommendation first.
3. Resolve the base ref once: the argument, or `git merge-base HEAD <default branch>` (`git symbolic-ref --short refs/remotes/origin/HEAD`, else `main`, else `master`). Not resolvable → ask.
4. `git status --porcelain` shows changes other than the spec and plan → tell the user they will be mixed into the review, and ask whether to continue.
5. Print one line: "<N> steps, <mode>, groups G1…Gk, base <ref>, fix loop max <max-fix>".

## Phase 2 — Implement

1. **Single:** one `implementer` with the plan path. **Multi:** for each parallel group in dependency order, start one `implementer` per step **in a single message** (step ID + plan path + "other steps run at the same time: check only your files"). Wait for the whole group before the next one.
2. `BLOCKED` or `PARTIAL` → don't start steps that depend on it. Relay the Blockers. If the plan itself is wrong, stop and tell the user to amend it with `sdd-engineering:implementation-planner`, then run `/sdd-engineering:run-plan` again.
3. **Multi only:** after the last group, run the plan's "at the end" verification commands once yourself. A failure → one fresh `implementer` with the failing output.

## Phase 3 — Verify against the plan

1. Start `plan-verifier` with the plan path, spec path, base ref, the implementation reports and the results of your own runs.
2. Gaps for the implementer → one fresh `implementer` with only those gap IDs, then `plan-verifier` in re-verification mode (gap IDs + files changed). At most 2 rounds, then ask the user: fix once more, accept, or stop.
3. Gaps in the plan itself → relay them to the user.

## Phase 4 — Architecture review and fix loop

1. Start `architecture-reviewer` with the base ref, the changed files, and the plan path for "Left for reviewers" and the project's import check.
2. CRITICAL and WARNING → fix. SUGGESTION → keep for the end.
3. **Fix loop, at most `max-fix` iterations:**
   - Group the findings into tasks with disjoint files. Start one fresh `implementer` per task **in a single message**, each with the plan path, its findings (ID, severity, `file:line`, rule source, suggested fix) and "fix only these findings".
   - Re-run `architecture-reviewer` on the files the fixes changed, with the previous finding IDs: confirm they are fixed and report new problems in these files only.
   - The same rule in the same file as last time is stuck: don't retry it, put it on the user's list.
   - Nothing left → leave the loop.
4. Findings left after the last iteration, or a fix that is `BLOCKED` → show them and ask: fix once more, accept, or change the plan.
5. Show the SUGGESTION list, if any, and ask which to fix. Selected ones get one more iteration.
6. If anything was fixed in this phase, run `plan-verifier` in re-verification mode on the files changed since.

## Phase 5 — Final run

Run every "at the end" verification command of the plan yourself, once per touched package. Skip this only if nothing changed since the same run in Phase 2. A failure → one fresh `implementer` with the failing output, then re-run that command. After 2 failed rounds, stop and report. A check that can't run here is `SKIPPED`, with the reason.

## Final report

```markdown
## Run plan — <feature>
- Plan: <path> · Spec: <path or none> · Mode: single | multi · Base: <ref>
- Implemented: <N>/<total> steps
- plan-verifier: COMPLETE | INCOMPLETE (<gap IDs>)

### Architecture review
- Verdict: <verdict> · fix loop: <i>/<max-fix> · fixed: <IDs>
- Left or accepted by the user: <IDs or "none">

### Final run
| Command | Exit | Result |

### Not covered
- No security review was done. Run one before merging a change that touches user input, auth, secrets or external data.
- <skipped checks, blocked steps>

### Next
Review the diff. Nothing was committed or pushed. For a retrospective, run `/sdd-engineering:workflow-retro`.
```
