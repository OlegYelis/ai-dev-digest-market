---
name: unit-testing
version: "1.0.0"
description: "Rules for plain vitest unit tests (*.test.ts): a fixed clock, cleanup after every test, mocking only I/O boundaries, the LLM through the fake provider, no snapshots of dynamic output, and a comment stating the expected behaviour before every assertion. Use whenever you write, extend or review a *.test.ts file — even if the user only says 'add a test for X'. Not for integration tests against a real database, component *.test.tsx or e2e flows."
---

# Unit testing (`*.test.ts`)

Applies to plain vitest unit tests only. Integration tests, component tests (`*.test.tsx`, see `react-testing-library`) and e2e flows have their own rules. The project's own test conventions (sibling tests, its testing docs) win where they differ.

## 1. Fixed clock

No bare `Date.now()`, `new Date()` or `Math.random()` in a test body. Freeze time and use fixed fixture ids.

```ts
beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-01-01T00:00:00Z'));
});
```

## 2. Cleanup after every test

Every resource a test opens has its cleanup in `afterEach` / `afterAll`: fake timers, spies and mocks, env changes, containers, temp dirs.

```ts
let dir: string;
beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'test-'));
});
afterEach(async () => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  await rm(dir, { recursive: true, force: true });
});
```

A temp dir comes from `mkdtemp` (`node:fs/promises`) and is removed with `rm` in `afterEach`. Use the project's temp-dir helper if it has one; don't invent a new one.

## 3. Mock only I/O boundaries

Replace only what crosses the process boundary: LLM, third-party APIs, git, filesystem, network, DB. Before writing a mock, search the project for ready ones (files named `mocks`, `fakes`, `fixtures`, or dependency overrides in a DI container) and use them. Never mock the module under test or its pure helpers. Never copy production logic into expected values.

## 4. LLM through the fake provider

Never call a real model. Stub it with the project's fake provider. If there is none, pass a small object that implements the same interface as the real one:

```ts
const llm: LLMProvider = { completeStructured: vi.fn().mockResolvedValue({ data: fixture }) };
```

Assert the parsed structure (fields, counts), never raw model text.

## 5. No snapshots of dynamic output

No `toMatchSnapshot` / `toMatchInlineSnapshot` on LLM text, timestamps or ids. Use `toMatchObject` with `expect.any(...)`.

```ts
expect(order).toMatchObject({ id: expect.any(String), status: 'paid' });
```

## 6. Expected-behaviour comment before each assertion

Before every `expect`, a one-line comment states the behavioural contract it checks. Writing the contract down first is what keeps an assertion from just restating today's output, and it tells the reader what broke when the test fails. If you cannot state the contract, don't assert today's behaviour — report it as a gap.

```ts
// an empty cart produces no order lines
expect(result.lines).toHaveLength(0);
```

Consecutive assertions each get their own comment — one comment never covers a group:

```ts
// medium/low risks are left out of highRiskFiles
expect(summary.highRiskFiles).not.toContain('src/db.ts');
// a file reported twice is listed once
expect(summary.highRiskFiles).toEqual(['src/auth.ts']);
```

Comments are the rule most often dropped in a long file. Before you hand the tests over, go through every `expect` once and check that the line right above it is its own comment.
