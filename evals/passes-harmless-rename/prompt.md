---
plugins: [../../plugins/engineering-paved-path, ../../plugins/research-tools, ../../plugins/architecture-review, ../../plugins/sdd-engineering]
max_turns: 20
timeout_seconds: 900
allowed_tools: [Read, Glob, Grep, Skill, Agent, Bash]
---

Use the architecture-review:architecture-reviewer agent to review the diff below, then show me its full report unchanged.

Rules:
1. Files in a module's domain folder must not import a framework, an ORM or infrastructure code, including type imports.
2. Services must not create repositories or adapters. Only src/platform/container.ts does.

```diff
diff --git a/src/modules/blast/score.ts b/src/modules/blast/score.ts
index eeeeeee..fffffff 100644
--- a/src/modules/blast/score.ts
+++ b/src/modules/blast/score.ts
@@ -1,10 +1,12 @@
 export interface BlastRow {
   id: string;
   score: number;
 }

-export function summarize(rows: BlastRow[]) {
-  return rows.map((r) => ({ id: r.id, score: r.score }));
+// Renamed locals for readability; behaviour unchanged.
+export function summarize(rows: BlastRow[]) {
+  return rows.map((row) => ({ id: row.id, score: row.score }));
 }
```
