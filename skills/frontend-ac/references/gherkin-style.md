# Gherkin style for front-end acceptance criteria

## Structure (as a `.feature` file; the Markdown default is shown in example.md)
```gherkin
@page-or-component-tag
Feature: <Page or component name>
  <One or two lines: who uses it and why.>

  Background:
    Given I am on the <page name>

  @layout
  Scenario: <What is true, in user terms>
    Then ...

  # ... all scenarios ...

# Open questions
#  1. <Question the user could not answer yet>
#  2. ...
```
Only scenarios, then the Open questions at the end (omitted when empty). The same structure is rendered as Markdown by default.

## Rules
1. **No assumptions.** A scenario states only what the source shows or the user confirmed. No `@assumed`, `@needs-spec`, `# Question:` or "TBD" inside scenarios.
2. **User-observable only.** What a user sees or does — no CSS classes, component names, store state or API calls.
3. **Declarative, not click-scripts.** `When I search for "pikachu"`, not `When I click the input / type p / type i ...`.
4. **Name elements like Testing Library does.** Role + accessible name or visible text: `the "Next Pokémon" button`, `the "Search" field`, `a heading "Moves"` — maps 1:1 to `getByRole('button', { name: 'Next Pokémon' })`. Names of icon-only controls come from the user's answers or the DOM.
5. **One behavior per scenario.** If the title needs "and", split it. Steps always checked together may share a scenario.
6. **Every Then is verifiable.** A checkable fact: text, count, order, position, enabled/disabled, URL, focus, color token. Never "looks good", "works", "shows the responsive layout".
7. **Fixed UI copy is quoted exactly; content is described by rule.** Labels, headings and tabs are quoted. Sample or live data (rows, card values, trending items, user data) is never asserted by value.
8. **Layout in relative terms.** Order, alignment, grouping, "in the left sidebar", "below the logo" — not pixel coordinates. Use the design's tokens or named styles for visual properties; raw values only when the source shows no token.
9. **Repeated fixed UI → Scenario Outline.** Nav entries, tabs, toolbar buttons go in `Examples`. Data rows do not.
10. **States only when shown or confirmed.** Loading, empty, error, disabled, hover, focus, selected.
11. **Navigation only with a known destination** — from a Figma prototype link, a real `href`, or the user's answer.
12. **Accessibility is always required.** Every interactive element is keyboard reachable, shows a visible focus indicator and has an accessible name; meaningful images have alt text. Personal elements (avatar, account name) are asserted to *have* an accessible name, not what it says.
13. **No typos or personal data.** Apparent typos are asked; faces, names and account details are described generically.
14. **Test data in steps** (a typed query) is a neutral value in the UI's language.

## Tags (test grouping only)
| Tag | Use for |
|---|---|
| `@layout` | Regions, order, alignment, styling, tokens, imagery |
| `@content` | Fixed text and the rules for data shown |
| `@interaction` | Clicking, typing, toggling — and the visible result |
| `@navigation` | Moving to another page, route or section |
| `@state` | Loading, empty, error, disabled, hover, focus, selected, badges |
| `@a11y` | Keyboard, focus, accessible names, alt text |

## Portuguese
Start with `# language: pt` and use: Funcionalidade, Contexto, Cenário, Esquema do Cenário, Exemplos, Dado, Quando, Então, E, Mas.
