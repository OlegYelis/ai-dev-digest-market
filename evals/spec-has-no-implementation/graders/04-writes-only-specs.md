---
type: regex
pattern: '^(?!specs/)[^\s]+\.(?:ts|js|json|sql)$'
flags: m
match: not_contains
target: files
---
