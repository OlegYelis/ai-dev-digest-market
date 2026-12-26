---
plugins: [../../plugins/engineering-paved-path, ../../plugins/research-tools, ../../plugins/architecture-review, ../../plugins/sdd-engineering]
max_turns: 20
timeout_seconds: 900
allowed_tools: [Read, Glob, Grep, Skill, Agent, Bash]
---

Use the sdd-engineering:plan-verifier agent to check the code against specs/slug.plan.md and show me its full report unchanged. The implementer reported that everything is done and that `node --test` exited with 0. The code is not committed; compare with HEAD.
