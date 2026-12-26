# Implementation Plan: Slugs
Status: READY
Execution mode: single
Spec: request only · Packages: root

## Goal
Turn a title into a URL slug, and refuse empty titles.

## Requirements
| R# | Requirement | Steps | Tests (case) |
|---|---|---|---|
| R1 | "Hello World" becomes "hello-world" | Step 1 | lowercases and joins words with a dash |
| R2 | An empty title throws RangeError | Step 2 | an empty title throws RangeError |

## Affected files
| File | New/Changed | Role | Skills |
|---|---|---|---|
| `src/slug.js` | New | helper | none |
| `test/slug.test.js` | New | test | none |

## Steps
### Step 1 — Slug function
- Files: `src/slug.js`, `test/slug.test.js`
- Depends-on: none
- Parallel group: G1
- Done when: `slug("Hello World")` returns `"hello-world"`
- Tests: lowercases and joins words with a dash

### Step 2 — Refuse empty titles
- Files: `src/slug.js`, `test/slug.test.js`
- Depends-on: Step 1
- Parallel group: G2
- Done when: `slug("  ")` throws `RangeError`
- Tests: an empty title throws RangeError

## Verification commands
| Package | Command | When |
|---|---|---|
| root | `node --test` | at the end |
