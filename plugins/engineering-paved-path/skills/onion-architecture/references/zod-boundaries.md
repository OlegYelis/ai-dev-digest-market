# Zod: contracts in the core, parsing at the edges

Zod plays two roles. Keep them apart.

1. **Domain contracts** (inner ring): the shapes the whole system agrees on (`Order`, `Customer`,
   `Currency`, …). `z.infer` gives the TS type. Contracts import nothing but `zod`.
2. **Boundary parsing** (outer ring): every byte that enters the process gets *parsed* into a
   contract type exactly once, at the adapter or route where it arrives.

## Where parsing happens (and only there)

| Entry point | Who parses | How |
|---|---|---|
| HTTP body/params/query | the route | schema in the route definition |
| LLM output | the LLM adapter or the caller of its port | contract schema + `safeParse`, retry or repair on failure |
| Third-party API responses | the adapter | map to a contract type before returning |
| Output of command-line tools | the adapter | map to the port's return type |
| env, secrets files | config or secrets loader | parse once at boot or load |
| JSON files | the loader | parse on load |
| DB rows | none needed when ORM types are trusted; `jsonb` columns are parsed | map to a contract in the repository |

## Rules

- ✅ "Parse, don't validate": the parser returns a narrower type, and the core receives that type.
  It never receives `unknown` or `any`.
- ✅ Use `safeParse` where failure is expected and recoverable (LLM output, third-party APIs) and
  turn the failure into an application error. Plain `.parse` is fine where the framework catches it.
- ✅ Reuse contract schemas in route schemas. Route-only shapes such as `CreateOrderBody` may live
  next to the route.
- ✅ If contracts are copied between packages, change every copy in the same change.
- ❌ Re-parsing the same data inside services or helpers. If the core doesn't trust a value, the
  boundary is in the wrong place.
- ❌ Vendor SDK types in a contract or a port signature. The port speaks contract types only.

See also: `zod` skill for schema-authoring details.
