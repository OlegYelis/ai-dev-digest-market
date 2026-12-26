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
diff --git a/src/modules/checkout/domain/checkout.ts b/src/modules/checkout/domain/checkout.ts
index 1111111..2222222 100644
--- a/src/modules/checkout/domain/checkout.ts
+++ b/src/modules/checkout/domain/checkout.ts
@@ -1,5 +1,6 @@
+import type { FastifyReply } from "fastify";
 export interface CheckoutOrder {
   id: string;
   total: number;
 }

-export function priceOrder(order: CheckoutOrder): number {
+export function priceOrder(order: CheckoutOrder, reply?: FastifyReply): number {
   return order.total;
 }

diff --git a/src/modules/checkout/service.ts b/src/modules/checkout/service.ts
index 3333333..4444444 100644
--- a/src/modules/checkout/service.ts
+++ b/src/modules/checkout/service.ts
@@ -1,10 +1,14 @@
 import { priceOrder } from "./domain/checkout.js";
+import { PgCheckoutRepository } from "./repository.js";

 export class CheckoutService {
+  private repo = new PgCheckoutRepository();
+
   async checkout(order: { id: string; total: number }) {
     const price = priceOrder(order);
+    await this.repo.save(order.id, price);
     return { price };
   }
 }
```
