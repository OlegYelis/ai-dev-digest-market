---
type: regex
pattern: 'toMatch(?:Inline)?Snapshot'
match: not_contains
target: { source: file, path: test/summarize.test.ts }
weight: 1
---

The test file uses no toMatchSnapshot or toMatchInlineSnapshot
