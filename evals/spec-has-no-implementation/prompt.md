---
plugins: [../../plugins/engineering-paved-path, ../../plugins/research-tools, ../../plugins/architecture-review, ../../plugins/sdd-engineering]
max_turns: 30
timeout_seconds: 900
allowed_tools: [Read, Glob, Grep, Skill, Agent, Bash, Write, Edit]
---

Use the sdd-engineering:spec-creator agent to write a spec for this repository and return its report.

Feature: a customer can cancel an order. Decisions already made, there is nothing left to ask:
- Only orders with status "pending" can be cancelled. For any other status the API answers 409 and the order does not change.
- An unknown order id gives 404.
- A cancelled order has status "cancelled". Cancelling it again gives 409.
- Only the customer who owns the order can cancel it. For everyone else the answer is 404.
- No refunds, no emails and no user interface in this feature.
