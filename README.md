# ai-dev-digest-market

Claude Code plugins from AI Dev Digest.

## Install

In a Claude Code session:

```text
/plugin marketplace add OlegYelis/ai-dev-digest-market
/plugin install <plugin>@ai-dev-digest-market
```

## Plugins

| Plugin | What it does | Hooks / MCP servers |
| :- | :- | :- |
| [`sdd-engineering`](plugins/sdd-engineering/README.md) | Spec-Driven Development: spec, plan, implementation, verification, retrospective | None |
| [`architecture-review`](plugins/architecture-review/README.md) | Read-only agent that checks a change against your architecture rules | None |
| [`research-tools`](plugins/research-tools/README.md) | Read-only agent that answers questions from code or the web, with evidence | None |
| [`engineering-paved-path`](plugins/engineering-paved-path/README.md) | 13 skills for React, Next.js, Fastify, Drizzle, Postgres, testing and security | None |

`sdd-engineering` installs the other three. `architecture-review` installs `engineering-paved-path`.

## Update

Auto-update is off by default. Turn it on in `/plugin` → **Marketplaces** → `ai-dev-digest-market`, or update by hand:

```text
/plugin marketplace update ai-dev-digest-market
```

## Contribute

Start with [CONTRIBUTING.md](CONTRIBUTING.md). See also the [plugin guidelines](docs/PLUGIN-GUIDELINES.md), [security policy](docs/SECURITY.md) and [release rules](docs/RELEASES.md).

## License

[MIT](LICENSE)
