---
name: generate-visual-test-report
description: Build a visual HTML test report from existing Playwright test output and its acceptance-criteria document — a brief of the feature, summary cards (passed / failed / skipped), the out-of-scope table, and one section per AC with a step-by-step result table, a zoomable screenshot per step and the test's video. One self-contained file from the plugin's template (or the user's). Only reads data: never runs Playwright or records anything; if the required input is missing it builds nothing and says what's missing. Use when the user wants a test report, visual report, evidence or results page for AC / Playwright runs.
argument-hint: <results.json | run folder> <ac-file> [template.html]
---

# Visual test report

Input: `$ARGUMENTS` — the Playwright test output (a `results.json`, or a folder containing one) and the AC document it was run from; optionally an HTML template.

**This skill only reads data and builds the report.** It never runs Playwright, never records screenshots or videos, and never changes the input. The input is **required**: if anything below is missing, write no report — tell the user exactly what's missing and stop.

`SCRIPTS` = `${CLAUDE_PLUGIN_ROOT}/scripts`, `TEMPLATES` = `${CLAUDE_PLUGIN_ROOT}/templates` (written into this file when it loads; put the literal paths in commands).

## Required input

1. **AC document** (frontend-ac Markdown): `# <Page name>`, `## Description`, `## Out of scope`, and `### AC-NN — <title>` sections with a Gherkin block each.
2. **Playwright JSON results** (`results.json` from the `json` reporter), where:
   - every test is titled `AC-NN — …` and that AC exists in the document;
   - every test that ran has **a video** attachment (`video/*`);
   - every top-level `test.step` (one per Gherkin line) has **an image attachment named exactly like the step** (`image/*`), attached in step order;
   - attachment files referenced by path still exist (paths are resolved from the `results.json` folder).

## Steps

1. **Find the inputs.** A folder → its `results.json`. No AC document given → ask for it (never guess which one). A user template → use it; it must contain `{{DATA}}` (and may use `{{LANG}}`, `{{TITLE}}`) and render from the JSON in `<script id="report-data">` — see `TEMPLATES/report.html`.
2. **Pick the label language** from the AC document's language: `en` or `pt-BR` are built in. Another language → write a labels JSON with the same keys as the `en` set in `build-report.cjs` (translate the values) and pass `--labels`.
3. **Check the input** (writes nothing):
   ```bash
   node SCRIPTS/build-report.cjs --check --results <results.json> --ac <ac.md> --lang <lang>
   ```
   Exit code 2 → report the listed gaps to the user, grouped (e.g. "18 tests have no video; 92 steps have no screenshot"), say the report needs them, and **stop**.
4. **Build** into the session's **scratchpad** folder (the scratchpad directory your environment names — it is temporary too, and files there can be opened and published from this session); only if the session has none, use `mktemp -d -t one-plugin-report`. A place the user named gets a copy as well:
   ```bash
   OUT=$(mktemp -d "<scratchpad>/report.XXXXXX")/<page-name-kebab>-report.html
   node SCRIPTS/build-report.cjs --results <results.json> --ac <ac.md> --lang <lang> --out "$OUT" [--template <file>] [--labels <file>]
   ```
5. **Look at it** before handing it over. Files over ~2 MB don't open in the browser pane; check them headlessly with `NODE_PATH=${CLAUDE_PLUGIN_DATA}/node_modules node SCRIPTS/probe.cjs '{"url":"file://<report>", "snapshot":"none", "inspect":[{"css":".card .n"}]}'` (and a `click` on a `.thumb` to see the viewer open). Check the summary cards match the script's totals, one AC section renders its step table, a screenshot opens in the zoom viewer, and a video plays. Fix the template or the call, never the data.
6. **Deliver (brief):** the path and size, the totals, ACs from the document with no test in the results (the script lists them; they get no section), and offer to save it somewhere permanent or publish it (a file in the scratchpad can be published as an artifact as is).

## What the report contains

- **Brief:** page name, the AC Description, run date, duration and project.
- **Summary cards:** tests, passed, failed, skipped (Playwright's statuses; timed-out = failed; a pass on retry = passed with a "flaky" badge) and a proportion bar.
- **Out of scope:** a table from the AC document.
- **One section per AC that ran:** title and overall status; per test (one per Outline row) a table of Gherkin steps with passed / failed / not run, the error on the failing step, a thumbnail of the step's screenshot (click or Enter → full-screen viewer: wheel or +/− to zoom, drag to pan, double-click to toggle, 0 to fit, Esc to close), and the test's video.

The template is plain HTML/CSS/JS with no external resources, follows the system light/dark theme, and is a single file (images and videos embedded as data URLs) — expect several MB.
