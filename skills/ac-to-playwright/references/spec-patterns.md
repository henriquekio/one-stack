# Spec patterns

How common AC lines become Playwright. The step title is always the AC line, word for word.

## Skeleton

```ts
import { test, expect, type Locator, type Page } from '@playwright/test';

// Generated from <ac file> (AC-01..AC-NN). Locators from a live check of <url> (<device>, <theme>).

const START = '/?hl=pt-BR'; // path + query of the start URL; baseURL is the origin

const ui = (page: Page) => ({
  searchField: page.getByRole('combobox', { name: 'Search' }),
  // one entry per element the ACs name
});

/** On the start page: same path, and every query param of START still present with the same value. */
const isOnStart = (url: URL) => {
  const start = new URL(START, url.origin);
  return url.pathname === start.pathname && [...start.searchParams].every(([k, v]) => url.searchParams.get(k) === v);
};

const openStart = (page: Page, title = 'Given I am on the search home page') =>
  test.step(title, async () => {
    // preconditions first (routes, app settings), then:
    await page.goto(START);
  });

test.describe('<Page name>', () => {
  test('AC-01 — <title>', async ({ page }) => {
    await openStart(page);
    await test.step('Then I see …', async () => {
      await expect(ui(page).searchField).toBeVisible();
    });
  });
});
```

## Line → code

| AC line | Pattern |
|---|---|
| I see X | `await expect(x).toBeVisible()` |
| I do not see X | `await expect(x).toBeHidden()`; a list → `toHaveCount(0)` |
| X shows "text" | `toHaveText('text')`. Styled with `text-transform` (probe `inspect` shows it) → compare `innerText` |
| B is below A | `(await b.boundingBox())!.y > (await a.boundingBox())!.y` |
| X is centered | `abs(box.x + box.width/2 − viewport.width/2) ≤ 2` |
| Item N is "label" (order) | candidates = every element whose text is one of the labels, inside the container from the live check: `container.getByText(/^(Tudo|Imagens)$/)`; compare `innerText` by index (DOM order) |
| I type "v" in F | `await f.fill('v')`; then `toHaveValue('v')` |
| I submit | `await f.press('Enter')` (or click the submit button the AC names) |
| I am still on the page | `await expect(page).toHaveURL(isOnStart)` |
| I see the results for "q" | `await expect(page).toHaveURL((u) => u.pathname === '<results path>' && u.searchParams.get('q') === q)` |
| X is selected | AC says "tab" → `await expect(page.getByRole('tab', { name, selected: true })).toBeVisible()` |
| X is not selected | `await expect(page.getByRole('tab', { name, selected: false })).toBeVisible()`. **Never** `getByRole('tab', { selected: true })…toHaveCount(0)` — it passes when there are no tabs at all |
| X has an underline / indicator | the computed style the probe found (e.g. `borderBottomWidth > 0` and colour not transparent) |
| No data / load fails | before `goto`: `page.route((u) => u.pathname === '<path from probe network>', r => r.fulfill({ status: 200, body: <empty payload in the same format> }))` / `r.abort('failed')`. Match with a URL predicate, not a glob: `?` in a glob is not a query-string separator. Confirm the request with probe `route` first, and add the control test (SKILL §5) |
| Select an item of a dynamic list | wait for real content first: `await expect(row).toHaveText(/\S/)`, read what you need (e.g. `href`), then click; assert with `toHaveURL` (it waits) |

If the app uses another mechanism than the AC's word (`aria-current` for "selected"), the test stays literal unless the user answered otherwise in §4.

## Scenario Outline

```ts
for (const [position, label] of [[1, 'TUDO'], [2, 'IMAGENS']] as const) {
  test(`AC-02 — Tabs are shown in order (${position}: ${label})`, async ({ page }) => { /* … */ });
}
```
One test per row; the title keeps the AC ID and names the row.

## Keyboard and focus

```ts
/** Press Tab from the top of a freshly loaded page until `target` has focus. False if never reached. */
async function tabTo(page: Page, target: Locator, max = 40): Promise<boolean> {
  const handle = await target.elementHandle({ timeout: 5000 }).catch(() => null);
  if (!handle) return false;
  const seen = new Set<string>();
  for (let i = 0; i < max; i++) {
    await page.keyboard.press('Tab');
    const state = await page.evaluate((el) => {
      const a = document.activeElement as HTMLElement | null;
      if (a === el) return 'hit';
      if (!a || a === document.body) return 'body';
      return `${a.tagName}|${a.getAttribute('aria-label') ?? ''}|${(a.innerText ?? '').slice(0, 30)}`;
    }, handle);
    if (state === 'hit') return true;
    if (seen.has(state)) return false; // focus cycled without reaching it
    seen.add(state);
  }
  return false;
}
```
- Start from a fresh `goto` — never click a coordinate to "reset" focus (it can open dialogs).
- If Tab enters an overlay the app opens (focused element has `aria-expanded="true"`), that is the app's real keyboard path: keep going; the cycle check stops endless loops.
- `expect(await tabTo(page, x)).toBe(true)`, then `await expect(x).toBeFocused()`.
- Accessible name: `await expect(x).toHaveAccessibleName(/\S/)`.

**Visible focus indicator** — compare computed styles, not screenshots:

```ts
const focusStyle = (l: Locator) => l.evaluate((el) => {
  const pick = (e: Element) => { const s = getComputedStyle(e); return [s.outlineStyle, s.outlineWidth, s.outlineColor, s.boxShadow, s.borderColor, s.backgroundColor].join(' '); };
  const chain: string[] = []; let e: Element | null = el;
  for (let i = 0; i < 3 && e; i++, e = e.parentElement) chain.push(pick(e)); // the control and 2 ancestors
  return chain.join(' / ');
});
// focused (after tabTo) vs. blurred:
const focused = await focusStyle(x);
const opened = await page.locator('[aria-expanded="true"]').count();
await x.evaluate((el) => (el as HTMLElement).blur());
const blurred = await focusStyle(x);
if (opened) test.info().annotations.push({ type: 'unverified', description: 'focusing opens an overlay; indicator not isolated' });
expect(focused).not.toBe(blurred);
```

## Things that bit us

- The browser pane and Playwright's device profile got different markup from the same site. Live-check only with `probe.cjs` and the tests' profile.
- A site can ignore `colorScheme` and keep its own theme setting. Probe shows `prefers-dark` and `body-bg`; create the theme with the app's own control in setup. If that control navigates, wait for it before going on, or the next `goto` aborts:
  ```ts
  await Promise.all([page.waitForURL((u) => u.searchParams.has('<param it adds>')), themeLink.press('Enter')]);
  await page.goto(START);
  ```
- Lists can render rows before their text arrives — wait for text before reading or clicking.
- `page.goto('/')` with a `baseURL` that has a query drops the query: keep `baseURL` as the origin and `goto(START)`.
- Clicking app controls can add query params (`&pccc=1`): `isOnStart` checks only START's params.
- A negative test ("I do not see X") passed even though its fake request was the wrong one — X was hidden for another reason. Always pair it with a control test that expects X visible without the fake.
