# Evals for plugins with dependencies

`claude plugin eval` doesn't load a plugin whose dependencies are missing, and a case inside a plugin can't point outside its folder. So the cases for `architecture-review` and `sdd-engineering` live here and load all four plugins. The cases for `engineering-paved-path` are in its own `evals/` folder.

Run from the repository root:

```bash
claude plugin eval . --scaffold --trust-plugin --no-publish --ablation none --allow-tools Write Edit Bash
claude plugin eval plugins/engineering-paved-path --scaffold --trust-plugin --no-publish --ablation none --allow-tools Write Edit Bash
```

Add `--runs 1` for a quick check, or `--case <name>` for one case. The runs use your Claude account. On Linux, `Bash` needs `bubblewrap` and `socat`.

| Case | Checks that |
| :- | :- |
| `flags-layer-violations` | `architecture-reviewer` finds both broken rules in a diff |
| `passes-harmless-rename` | `architecture-reviewer` invents nothing |
| `spec-has-no-implementation` | `spec-creator` writes a draft spec and no code |
| `planner-needs-a-spec` | `implementation-planner` refuses to plan a vague request |
| `verifier-finds-skipped-step` | `plan-verifier` doesn't believe a wrong report |
| `run-plan-needs-a-plan` | `run-plan` asks for a plan and starts no agents |

In a new case for a plugin with dependencies, check that the agent or skill really answered. If the plugin didn't load, Claude does the task itself and a weak check still passes.
