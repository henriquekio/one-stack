---
name: frontend-ac
description: Turn a UI source — a Figma link, a web page URL, or a screenshot/image — into human-readable Gherkin acceptance criteria (Markdown by default, any format on request) that a tester can turn directly into layout, content, interaction and accessibility tests. Asks the user about anything the source does not prove; never assumes. Use when the user shares a design, mockup, page or print screen and asks for acceptance criteria, AC, test scenarios, Gherkin, BDD or "what should be tested".
argument-hint: <figma-url | page-url | image-path> [feature name]
---

# Front-end acceptance criteria (Gherkin)

Source: $ARGUMENTS

Goal: one human-readable file (Markdown by default) with **only Gherkin scenarios** a tester can turn into tests.
**Assumptions are prohibited.** Every scenario is either visible in the source or confirmed by the user. Anything else is asked to the user during the run; what stays unanswered goes to the Open questions section at the end of the file — never into a scenario.

## 1. Read the source

| Source | How | What it can prove |
|---|---|---|
| **Figma link** | Figma connector: follow its session rules, then `get_screenshot`, `get_design_context`, `get_metadata`. Check sibling frames and component variants (hover, disabled, error, empty, loading) and prototype interactions. | Layout, text, tokens, variants, prototype navigation |
| **Web page URL** | Browser tools: `read_page` (accessibility tree), a screenshot, and the real `href` of links. Read only — never submit forms or trigger side effects. | Roles, accessible names, real link targets, current states |
| **Screenshot / image** | Read the image. | Only what is visible in that one state |

If the source cannot be opened (no access, login wall), say so and stop — do not guess from the URL.

- **Scope the subject.** In screenshots, ignore the device and browser UI around the page (OS status bar, browser address bar and toolbars) unless the user says that UI is the subject.
- **Personal data.** Never copy faces, names, emails or account data into the file. Describe them generically: "the signed-in user's avatar".

## 2. Inventory the UI
List regions top-to-bottom, left-to-right: components, visible text, interactive elements, states shown.
Use the names a user would use (visible label or accessible name), not CSS classes or coordinates.

Sort the text and imagery:
- **Fixed UI copy** (headings, nav labels, buttons, tabs, field labels): quoted exactly, in the UI's own language.
- **Sample or dynamic content** (list rows, card data, trending items, user data, mockup values): described by rule ("each row shows a trend icon and a search term"), never by value.
- **Apparent typos or inconsistencies**: a question for the user, never encoded.

## 3. Decide: scenario or question
For every element and behavior, ask: *does the source prove it?*

| Proven by the source | Not proven |
|---|---|
| Visible layout, order, grouping, text, colors, states shown; Figma prototype links and variants; real `href`s and accessible names from the DOM | Where a button or link goes; what an icon-only control is called or does; behavior on click/type/scroll; states not shown (loading, error, empty, hover, disabled); responsive behavior; data rules (source, order, count) |
| → **Scenario** | → **Question for the user** |

Accessibility is a requirement, not an assumption: every interactive element is keyboard reachable, shows a visible focus indicator and has an accessible name; meaningful images have alt text. Write these as scenarios. Only the specific names you cannot see are questions.

## 4. Ask the user — before writing
Collect all questions, then ask them **in this run**:
- Order by impact: navigation and behavior first, then states, then names and wording.
- Merge related questions; one question per element or behavior.
- Use the `AskUserQuestion` tool when available (up to 4 questions per call, with concrete options and the user can always type their own); otherwise ask a short numbered list in chat and wait.
- Offer a skip ("Leave as open question"). Never answer for the user.

Each answer becomes scenarios. Anything the user excludes goes to **Out of scope**. Skipped or unknown answers go to **Open questions**.

## 5. Write the file
The file must be **human readable**: a tester, PO or designer reads it top to bottom without tooling.
Follow [references/gherkin-style.md](references/gherkin-style.md) for how scenarios are written.

**Format — a Markdown document with exactly these sections, in this order.** Full example: [references/example.md](references/example.md).

1. **`# <Page name>`** — the title.
2. **`## Description`** — 2–4 sentences: what the page is for and who uses it, the source (Figma link / URL / screenshot), and the viewport and theme covered.
3. **`## Out of scope`** — a bullet list of what these criteria deliberately do not cover: elements the user excluded, viewports/themes not covered, device or browser UI in the source, behavior owned by other pages. Write "Nothing excluded." if empty.
4. **`## Open questions`** — numbered questions the user could not answer in the run, phrased for a designer or PO. Write "None." if empty.
5. **`## Acceptance criteria`** — the AC list. Each criterion:
   - a heading `### AC-01 — <scenario title>` (numbered in order, grouped Layout → Content → Interaction → Navigation → States → Accessibility),
   - the scenario in a ` ```gherkin ` block (`Scenario:` / `Scenario Outline:` with `Given` / `When` / `Then` / `And`, and `Examples` tables),
   - nothing else — no tags, notes or uncertainty. The shared starting point goes in AC-01's `Given` or is repeated where needed, so each AC can be read and tested on its own.

**Other formats on request.** If the user asks for another format — a `.feature` file, Portuguese Gherkin, a Jira/Xray/Zephyr-ready list, a Word doc, CSV — produce that instead, keeping the same sections where the format allows (in a `.feature`, Description / Out of scope / Open questions become a comment block at the top).

Save as `<feature-name>.md` (or the requested extension) in a folder that already holds acceptance criteria, otherwise `acceptance/`; if the user gives a path, use it.

Gherkin keywords are English by default, while quoted UI text stays in the UI's language. If asked for Portuguese, start the file with `# language: pt` and use `Funcionalidade / Contexto / Cenário / Esquema do Cenário / Exemplos / Dado / Quando / Então / E / Mas`.

## 6. Deliver
Reply briefly: the file path, the number of scenarios, and the open questions left (if any).

## Hand-off
The file is the acceptance criteria for the `work` workflow: pass it to the plan (section 5) and to the `adversarial-reviewer` as the spec. When open questions get answered later, turn them into scenarios and remove them from the section.
