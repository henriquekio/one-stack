# one-plugin

My engineering playbook as a Claude Code workflow.

## What's inside

| Path | What it is |
|---|---|
| `skills/work/` | **Lead workflow** — `/one-plugin:work <task>`: classify → investigate → spec check → plan (approval) → implement → verify → adversarial review → report |
| `skills/engineering-playbook/` | Non-negotiable rules, applied automatically; full playbook in `references/playbook.md` |
| `agents/implementer.md` | Makes the approved change in my coding style and verifies it |
| `agents/adversarial-reviewer.md` | Read-only reviewer that challenges implementation *and* tests against the spec |
| `agents/investigator.md` | Optional read-only specialist for complex exploration or tech research |
| `hooks/hooks.json` | Automation on Claude Code events (empty for now) |
| `.mcp.json` | MCP servers / custom tools (empty for now) |
| `.claude-plugin/plugin.json` | Manifest — bump `version` on every release |
| `.claude-plugin/marketplace.json` | Makes this repo installable as the `middle-earth` marketplace |

## Develop locally

```bash
claude --plugin-dir ~/projects/one-ring
```

## Install from GitHub

```bash
/plugin marketplace add henriquekio/one-stack
/plugin install one-plugin@middle-earth
```

Then enable auto-update: `/plugin` → Marketplaces → middle-earth → enable auto-update.

## Release an update

1. Change and test with `--plugin-dir`.
2. Bump `version` in `.claude-plugin/plugin.json`.
3. Commit, tag (`git tag v0.2.0`), push.
