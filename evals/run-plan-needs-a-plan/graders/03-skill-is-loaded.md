---
type: regex
pattern: "unknown (?:slash )?command|unknown skill|not (?:installed|available|found)"
flags: i
match: not_contains
---

The skill itself answered. Without this check the case also passes when the plugin is not loaded.
