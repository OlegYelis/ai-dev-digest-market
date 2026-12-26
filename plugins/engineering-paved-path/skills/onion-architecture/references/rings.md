# Rings → folders → allowed imports

Paths are the example layout from [SKILL.md](../SKILL.md). Map them to the project first.

## Import matrix (✓ allowed, ✗ forbidden)

| from ↓ / to → | domain | ports/helpers | service | repository | db/ | adapters/ | platform/ | web framework | ORM | other module |
|---|---|---|---|---|---|---|---|---|---|---|
| domain | ✓ | — | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ |
| helpers/constants | ✓ | ✓ | ✗ | ✗ | ✗ | ✗ | ✓¹ | ✗ | ✗ | ✗ |
| service | ✓ | ✓ | — | ✓ (own) | ✗ | ✗ | ✓¹ | ✗ | ✗ | ✗ (container) |
| repository | ✓ | ✓ | ✗ | — | ✓ | ✗ | ✓¹ | ✗ | ✓ | ✗ |
| routes | ✓ | ✓ | ✓ (own) | ✗ | ✗ | ✗ | ✓¹ | ✓ | ✗ | ✗ |
| adapters | ✓ | ✓ | ✗ | ✗ | ✗ | ✓ | ✓¹ | ✗ | — | ✗ |
| platform (not the container) | ✓ | ✓ | ✗ | ✗ | ✓ | ✓ | ✓ | ✓ | ✓ | ✗ |
| composition root | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |

¹ `platform/` is usually a mixed folder. Services may use error classes, retry helpers and the
**types** of the container, job runner or event bus. A service reaches the concrete database,
config and adapters only through what it was given, and never imports them directly.

## Edge cases

- **`import type` still counts.** A service importing a row type from the database schema couples
  the core to the table shape. Map rows to a contract in the repository or the module's helpers.
- **Pure utilities inside `adapters/`** (a diff parser, a text extractor) are domain logic in the
  wrong folder. When you touch one, move it inward instead of importing it from a service.
- **Constants shared by a module and an adapter** belong in the inner ring, or in the adapter's own
  config passed in by the container. They don't belong in the module.
- **An SDK client inside the domain** is an adapter in the wrong place, even when it is small.
- **Re-export files** that only forward to an inner ring are fine. Don't add logic there.
- **Tests** may wire anything.
