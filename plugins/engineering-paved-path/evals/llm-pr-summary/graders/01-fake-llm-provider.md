---
type: regex
pattern: 'import\s*\{[^}]*\bFakeLLMProvider\b[^}]*\}\s*from\s*[''\"][^''\"]*fakes/llm(?:\.js)?[''\"]'
target: { source: file, path: test/summarize.test.ts }
weight: 1
---

The test file imports FakeLLMProvider from test/fakes/llm
