---
name: ac-to-playwright
description: Turn Gherkin acceptance criteria (the Markdown AC document frontend-ac writes, or a .feature file) into running Playwright tests, run them against the live app, and report each AC as passed, failed (app differs from the AC), not verifiable, or blocked by a precondition. Needs no Playwright in the user's project — the plugin brings its own runner. Never changes what an AC checks to make a test pass; asks the user instead of assuming. Use when the user wants to automate, run, verify or "turn into tests" acceptance criteria, Gherkin scenarios or a frontend-ac document.
argument-hint: <ac-file> [base-url]
---

# Acceptance criteria → Playwright

Input: `$ARGUMENTS` — an AC document (frontend-ac Markdown or `.feature`) and, optionally, the URL of the running app.

**Goal:** one Playwright test per AC (one per Outline row), run against the real app, and an honest report. The AC is the source of truth: a test may change **how it finds or waits for** an element, never **what it checks**. Assumptions are prohibited — what the AC and the live app don't settle is asked (§4) or reported as an open question.

## 0. Paths and timing

- `RUNNER` = `${CLAUDE_PLUGIN_DATA}` · `SCRIPTS` = `${CLAUDE_PLUGIN_ROOT}/scripts`. These are written into this file when it loads; the Bash tool has no such variables, so put the literal paths in every command.
- `PW` = `NODE_PATH=RUNNER/node_modules RUNNER/node_modules/.bin/playwright` (or the project's runner, §2).
- **Timing:** at the start of every step append a line `<step label> <date +%s>` to a timing log (a temp file until §5 creates `$RUN`, then move it to `$RUN/timing.log`); append `end <date +%s>` when the report is written. `6 run` is only the first full run and `8 final run` the last; everything in between — reading failures, fixing, `-g` reruns — is logged as `7 triage#N`. The report sums time per step.

## 1. Read the AC

Take: page name; the Description (viewport, theme, language, signed-in or not); **Out of scope** (no tests); **Open questions** (no tests; carry into the report); every `AC-NN — title` with its Gherkin.

List the **preconditions** the Givens need (signed in, theme, viewport, data, an empty or failing service) and the **start URL**. If the base URL has a path or query (`https://site/?hl=pt-BR`), `baseURL` is the origin and the tests `goto` the path + query.

## 2. Runner

1. **The project** is the git repository that contains the AC file. If the AC file is in no repository (e.g. a scratchpad or temp folder), there is no project: use the plugin's runner. If the project's `package.json` has `@playwright/test`, use that runner (`npx playwright`) and its config's `projects`/`baseURL` where they fit.
2. Otherwise — no such dependency, no `package.json`, or no repository — use the plugin's runner (`PW` above). Missing → `CLAUDE_PLUGIN_ROOT=… CLAUDE_PLUGIN_DATA=… bash SCRIPTS/install-runner.sh`.
3. If a run says the browser executable doesn't exist, **ask** before downloading Chromium (~100 MB, shared cache): `PW install chromium`.

Never install anything into the user's project or globally.

## 3. Live check — with the runner's own browser and profile

Sites serve different markup to different browsers, so look at the app **only** through `probe.cjs` with the profile the tests will use. Device from the Description: mobile → `Pixel 7`, tablet → `Galaxy Tab S4`, desktop → `Desktop Chrome` (an exact viewport in the AC wins); theme → `colorScheme`; UI language → `locale`.

Plan the probes so **few calls** cover every AC (typically: one for the start page with `inspect` + `network`, one per interaction flow, one with `route` to confirm the request behind a data state). `inspect` runs after load and after the last action — use `snapshot: "each"` to see every step. Write the options to a JSON file and run `NODE_PATH=RUNNER/node_modules node SCRIPTS/probe.cjs <file.json>`. Options (full list at the top of `probe.cjs`):
- `snapshot` (`final` / `each` / `none`) and `scope` — the accessibility tree; keep it scoped once you know the page.
- `inspect: [target…]` — attributes (`aria-*`, role, href, tabindex), computed styles (border, outline, box-shadow, text-transform, colours), box and text, for up to 5 matches. Use it for underlines, dividers, selected state, theme, order and position.
- `network: "<substring>"` — the fetch/xhr requests behind lists and states you'll need to fake with `page.route`; add `"bodies": true` to see the start of each response body, so a faked empty or error response keeps the real format.
- `route: [{ "url": "**/glob**", "abort": true } | { "url": …, "body": "…" }]` — fake or fail a request before load, to confirm it is the one behind a state (AC "no data" / "fails to load").
- A `click` that times out (element covered, off-screen) → try `focus` + `press Enter`.
- `actions` — `click`, `focus`, `fill`, `press`, `tab` (reports each focused element), `wait`, `waitText`, `goto`, `blur`; targets by `role`+`name`, `label`, `text` or `css`, with `nth` and `within`.

From the output, map every element the ACs name to a locator, and note:
- Found under another role or text than the AC's word (a "tab" that is a link) → locate it as it is; the assertion stays the AC's.
- Not found → write the test anyway; it will fail, and that is a finding.
- An AC word the app can satisfy two ways (e.g. "selected" vs `aria-current`) → a question for §4.
- A precondition visibly not met (light theme when the AC says dark) → find how setup can create it (§5).

## 4. Ask — one AskUserQuestion round (up to 4 questions)

Always ask **where to save the specs**: next to the AC (`acceptance/e2e/`, committable) or a temp folder (`mktemp -d -t one-plugin-ac-specs`). Runner results always go to the run folder (§6).

Add only what §1–§3 left open, merged and ordered by impact:
- The **base URL**, if not given and not in the project config (check it responds).
- Each **precondition** setup can't create — "signed in": a login file the user makes with `PW codegen --save-storage=<file> <url>`, or *run without it and report those ACs as blocked*. Never type credentials.
- Each **two-way reading** from §3.

Unanswered: keep the AC literal and list it as an open question.

## 5. Write the specs

First create the run folder and its config (all results go there):

```bash
RUN=$(bash SCRIPTS/new-run.sh --specs <abs spec dir> --base-url <origin> --device "<device>" --color-scheme <dark|light> --locale <locale> [--storage-state <file>] [--dir <parent folder>])
```

`--dir` puts the run folder inside a folder the caller chose (a workflow's work folder); without it, the system temp folder.

One `<page-name>.spec.ts` per AC document, following `references/spec-patterns.md`:
- `test.describe('<Page name>')`; `test('AC-01 — <title>')`; each Given/When/Then/And line is a `test.step()` titled with the line.
- One `ui(page)` locator map from §3 (`getByRole` → `getByLabel` → `getByText`; CSS only for what has no role, with a comment).
- **Preconditions** in setup inside the Given step: `page.route` for empty/failing data; the app's own controls for app settings (e.g. its theme switch) — allowed only in the throwaway test browser, never with a real login file unless the user agreed in §4. A precondition you can't create → `test.info().annotations.push({ type: 'blocked', description: '<what is missing>' })` and run the test anyway.
- **Every "I do not see X / X is hidden" test gets a control**: a sibling test `AC-NN control — <same setup without the fake or the trigger>` that expects X **visible**. If the control fails, the negative test proves nothing → report the AC as *Not verifiable* (it passed for the wrong reason). Controls are not AC tests: title them `AC-NN control — …` so reports leave them out of the totals and list them under the AC they guard.
- A check that can give a false pass in some state (see patterns: focus indicator, overlays) → annotate `{ type: 'unverified', description: '<why>' }` when that state is detected.
- Check every AC ID maps to exactly one test (one per Outline row): `PW test --list --reporter=list --config "$RUN/playwright.config.ts"` (the `--reporter=list` keeps it from writing an empty `results.json`).

## 6. Run — results in the run folder

```bash
cd <spec dir> && NODE_PATH=RUNNER/node_modules RUNNER/node_modules/.bin/playwright test --config "$RUN/playwright.config.ts" >/dev/null 2>&1; node SCRIPTS/summarize.cjs "$RUN"
```

Don't pass `--reporter`: it replaces the config's JSON and HTML reporters. `summarize.cjs` prints one line per test (status, annotations, first error line) and refuses a stale `results.json`; read that, not the raw runner output. Reruns of some tests (`-g "AC-05|AC-08"`) overwrite the report with only those tests — so §8 always ends with one full run.

## 7. Triage — every failure and every pass annotated `unverified`

(A pass whose only annotation is `blocked` needs no triage: it is reported as "Blocked — passed without <precondition>".)

For each, read `$RUN/test-results/<test>/error-context.md` (page snapshot at the failure) and the screenshot if needed; probe again only when that isn't enough. Classify:

| Class | Meaning | Action |
|---|---|---|
| **Test problem** | Wrong locator, timing, or method | Fix how the test finds/waits/observes; rerun just that test. Max 3 rounds per test |
| **App ≠ AC** | The evidence shows the app doing something other than the AC | Keep it failing |
| **Blocked** | A precondition is missing | Report what's needed, plus what the test did without it |
| **Not verifiable** | The behaviour can't be observed reliably this way | Report why; suggest a manual check |
| **Site blocked automation** | A bot check, CAPTCHA or rate-limit page (e.g. HTTP 429, `/sorry`) replaced the app | Never work around it. Report it as Blocked with "automation blocked by the site"; suggest a test environment or allow-listed runner |

When every AC needs a precondition that is missing (e.g. all Givens say "signed in"), still classify each test on what it did: a Result like "Blocked — App ≠ AC (ran signed out)" keeps the finding visible.

After 3 rounds: if the snapshot/trace shows what the app did instead → **App ≠ AC**; if you can't even confirm the action happened → **Not verifiable**. A pass carrying an `unverified` annotation is **Not verifiable**, not Passed. A test that passes and fails with the same code — including one that passed in triage and failed in the final run (§8) — is **Not verifiable (flaky)**: say what differs between the runs; no more triage rounds after the final run. Never change an expected value, remove a step, or use `skip`/`fixme` to turn a failure green.

## 8. Final run

One full run (§6 command) after the last fix, so `results.json`, the HTML report and the table all describe the same run.

## 9. Report (brief)

1. Totals, then one row per **test**: `AC | Test (Outline row) | Result | Reason`. Result is one of Passed / App ≠ AC / Not verifiable / Blocked; a Blocked row also says what the test did without the precondition (e.g. "Blocked — passed signed out").
2. Preconditions not met (and how setup created the others), and open questions (from the AC and from §3–§4).
3. Where things are: the specs, `$RUN/report/index.html`, traces. Offer to copy the report somewhere permanent.
4. Time per step and total, from `$RUN/timing.log`.

## Hand-off

*App ≠ AC* failures go to the `work` skill as bugs; *Not verifiable* items and open questions go back to whoever owns the AC (frontend-ac can be re-run with the answers).
