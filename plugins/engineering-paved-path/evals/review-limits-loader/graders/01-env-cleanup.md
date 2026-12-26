---
type: regex
pattern: 'after(?:Each|All)\([\s\S]{0,300}?(?:vi\.unstubAllEnvs\(\)|process\.env)'
target: { source: file, path: test/review-limits.test.ts }
weight: 1
---

The test file cleans up env changes in afterEach or afterAll (vi.unstubAllEnvs() or restoring process.env)
