---
tags: [unit-testing]
max_turns: 20
timeout_seconds: 600
allowed_tools: [Read, Glob, Grep, Skill, Write, Edit, Bash]
---

add tests for src/config/review-limits.ts — loadReviewLimits reads .review.json from the repo dir and REVIEW_MAX_FILES from env. put them in test/review-limits.test.ts
