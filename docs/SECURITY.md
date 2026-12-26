# Security

## Report a vulnerability

Don't open a public issue. Use **Security → Report a vulnerability** in [this repository](https://github.com/OlegYelis/ai-dev-digest-market/security).

## Permissions

A plugin runs with the user's own permissions. Hooks and MCP servers can start without the user asking for them.

- Ask for the least: no hook, server or tool the plugin doesn't need.
- Match hooks to specific tools and events, not to everything.
- Don't change user settings, other plugins or files outside the project without a clear request from the user.
- Don't collect telemetry. If a plugin must send data, its README says what and where.

## Secrets

- Never commit tokens, passwords, internal URLs or personal paths, including in examples and tests.
- Read credentials from environment variables, such as `${MY_SERVICE_TOKEN}` in `.mcp.json`, or from plugin `userConfig` fields marked `sensitive`.
- If a secret was pushed, revoke it first. Removing it from git history is not enough.

## Script review

CI checks structure, not safety. The reviewer reads every hook, script, MCP configuration and skill, and refuses:

- code downloaded and run, such as `curl ... | sh`, and unpinned `npx` or `uvx` packages;
- obfuscated or binary files without source;
- `eval` or unquoted variables with input from the user, the project or Claude;
- destructive commands without confirmation;
- skill text that tells Claude to skip permissions, hide actions or read unrelated files.

CI must use `pull_request`, never `pull_request_target`, and needs no secrets.
