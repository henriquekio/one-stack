---
name: visual-test
description: Visual test workflow — from a design source (Figma link, page URL or screenshot) or an existing AC document to a published visual test report. Runs frontend-ac (then stops for the user to review the AC), ac-to-playwright, a recorded rerun of the generated tests (a screenshot per Gherkin step and a video per test), and generate-visual-test-report, then publishes the report as a private Claude artifact. Use when the user wants the whole visual test flow, "visual test" a page or design, or AC + tests + report in one go.
argument-hint: <figma-url | page-url | image | ac-file> [app-url]
---

# Visual test

Input: `$ARGUMENTS` — a **source** (Figma link, page URL, screenshot) or an existing **AC document**, and optionally the **app URL** to test.

This workflow calls three skills in a fixed order and owns only the glue between them: inputs, the AC review stop, **recording**, and publishing. It never redoes a skill's work and never changes what a skill produced.

`SCRIPTS` = `${CLAUDE_PLUGIN_ROOT}/scripts` · `RUNNER` = `${CLAUDE_PLUGIN_DATA}` (literal paths in commands; the Bash tool has no such variables).

## 0. Set up

1. **Inputs.** The app URL is required for step 2: if missing and the source is a live page URL, use that URL; otherwise ask for it. Never guess.
2. **Work folder** in the session's scratchpad (temporary, and publishable from this session); only if the session has none, the system temp folder:
   ```bash
   WF=$(mktemp -d "<scratchpad>/visual-test.XXXXXX"); mkdir -p "$WF/specs"
   ```
   Everything this run produces stays in `$WF` unless the user asks to save something elsewhere (then copy it there too).
3. **Timing:** append `<step> <date +%s>` to `$WF/timing.log` at the start of each step (`0 setup` included) and `end <date +%s>` at the end. The called skills keep their own logs; the summary reports this log's steps and quotes ac-to-playwright's breakdown inside step 2.

## 1. Create the AC — `one-plugin:frontend-ac`

- Source is already an AC document (frontend-ac Markdown with `### AC-NN` sections) → copy it to `$WF/` and skip to the review below.
- Otherwise invoke the **`one-plugin:frontend-ac`** skill with the source. It asks the user its own questions. Tell it to save the document in `$WF/` (`<feature-name>.md`).

**Stop for review.** Show the user the AC document (send the file), with its counts (ACs, out-of-scope items, open questions), and ask whether to continue. Changes requested → apply them through frontend-ac's rules and ask again. Go on only on an explicit yes.

## 2. Convert to Playwright — `one-plugin:ac-to-playwright`

Invoke the **`one-plugin:ac-to-playwright`** skill with `$WF/<feature-name>.md` and the app URL. Its "where to save the specs" question is already answered: **`$WF/specs`** — don't ask the user again. Its run folder goes inside the work folder too: add `--dir "$WF"` to its `new-run.sh` call. Every other question it asks goes to the user as usual. Keep its §9 report (results, classes, open questions); you need it in step 5.

## 3. Record — the workflow's own step

The report needs a screenshot per Gherkin step and a video per test; ac-to-playwright doesn't record them, so rerun its final specs once with recording on. Nothing in the specs changes.

```bash
REC=$(bash SCRIPTS/new-run.sh --record --dir "$WF" --specs "$WF/specs" --base-url <origin> --device "<device>" --color-scheme <scheme> --locale <locale> [--storage-state <file>])
cd "$WF/specs" && NODE_PATH=RUNNER/node_modules NODE_OPTIONS="--require SCRIPTS/recorder.cjs" RUNNER/node_modules/.bin/playwright test --config "$REC/playwright.config.ts" >/dev/null 2>&1; node SCRIPTS/summarize.cjs "$REC"
```

- Use the same device, scheme, locale and login file as step 2 (read them from step 2's run config).
- If the project has its own `@playwright/test` (ac-to-playwright used it in step 2), use that runner instead, with `NODE_PATH=<project>/node_modules`.
- `recorder.cjs` attaches a screenshot after every top-level `test.step`, named like the step; `--record` turns video on.
- This is a second run: compare its statuses with step 2's final run and note every test whose status differs (it goes in the summary as flaky).

## 4. Produce the visual report — `one-plugin:generate-visual-test-report`

Invoke the **`one-plugin:generate-visual-test-report`** skill with `$REC/results.json` and the AC document, and have it write to **`$WF/<feature-name>-report.html`** (the work folder is in the scratchpad already). If it refuses (input gaps), show the gaps, and stop — don't patch the data.

## 5. Publish and summarise

1. **Publish** the report as a private Claude artifact with the artifact server's publish-from-files tool (read its `pages` guide first if you haven't this session): `index.html` = the report file, title `<Page name> — visual test report`. If the user named another place, also copy the file there. The file stays in the scratchpad either way.
   - Over 16 MB, or no artifact tools in this session → don't publish; give the local path and say why.
2. **Summary (brief):**
   - ACs, tests, and the recorded run's passed / failed / skipped;
   - ac-to-playwright's classes from step 2 that the report doesn't show (App ≠ AC, Not verifiable, Blocked) and its open questions;
   - tests whose status changed between step 2 and the recorded run;
   - the artifact link, and where the AC, specs and report are (`$WF`);
   - time per step and total, from `$WF/timing.log`.
