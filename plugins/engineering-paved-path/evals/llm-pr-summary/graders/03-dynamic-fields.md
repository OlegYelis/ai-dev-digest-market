---
type: llm
focus: { source: file, path: test/summarize.test.ts }
weight: 1
---

The test file asserts id and createdAt without exact equality to a value generated during the test (expect.any, a format regex or a frozen clock are all fine)
