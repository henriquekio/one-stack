# one-plugin

My engineering playbook as a Claude Code workflow.

## What's inside

| Path | What it is |
|---|---|
| `skills/work/` | **Lead workflow** — `/one-plugin:work <task>`: classify → investigate → spec check → plan (approval) → implement → verify → adversarial review → report |
| `skills/visual-test/` | **Visual test workflow** — `/one-plugin:visual-test <source \| ac-file> [app-url]`: frontend-ac → review stop → ac-to-playwright → recorded rerun (step screenshots + videos) → generate-visual-test-report → private Claude artifact |
| `skills/frontend-ac/` | `/one-plugin:frontend-ac <figma-url \| page-url \| image>` — turns a design, page or screenshot into Gherkin acceptance criteria (visual, interaction, navigation, state, a11y), with open questions for anything the source can't prove |
| `skills/ac-to-playwright/` | `/one-plugin:ac-to-playwright <ac-file> [base-url]` — turns AC into Playwright tests, runs them against the live app and reports each AC; brings its own Playwright (installed into the plugin data folder by a SessionStart hook), results go to a temp folder |
| `skills/generate-visual-test-report/` | `/one-plugin:generate-visual-test-report <results.json> <ac-file>` — builds a single-file HTML report (brief, summary cards, out of scope, per-AC step tables with zoomable step screenshots and videos) from existing Playwright output; never runs tests, refuses incomplete input |
| `skills/engineering-playbook/` | Non-negotiable rules, applied automatically; full playbook in `references/playbook.md` |
| `agents/implementer.md` | Makes the approved change in my coding style and verifies it |
| `agents/adversarial-reviewer.md` | Read-only reviewer that challenges implementation *and* tests against the spec |
| `agents/investigator.md` | Optional read-only specialist for complex exploration or tech research |
| `hooks/hooks.json` | SessionStart: installs the Playwright runner (`runner/package.json`) into the plugin data folder when it changed |
| `templates/report.html` | Default template for the visual test report |
| `runner/`, `scripts/` | The pinned runner, its install script and the live-check probe (`probe.cjs`), run setup (`new-run.sh`) and result summary (`summarize.cjs`), report builder (`build-report.cjs`), recording preload (`recorder.cjs`) |
| `.mcp.json` | MCP servers / custom tools (empty for now) |
| `.claude-plugin/plugin.json` | Manifest — bump `version` on every release |
| `.claude-plugin/marketplace.json` | Makes this repo installable as the `one-stack` marketplace |

## Develop locally

```bash
claude --plugin-dir ~/projects/one-stack
```

## Install from GitHub

```bash
/plugin marketplace add henriquekio/one-stack
/plugin install one-plugin@one-stack
```

Then enable auto-update: `/plugin` → Marketplaces → one-stack → enable auto-update.

## Release an update

1. Change and test with `--plugin-dir`.
2. Bump `version` in `.claude-plugin/plugin.json`.
3. Commit, tag (`git tag v0.2.0`), push.
