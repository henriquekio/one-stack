// Recording preload for the visual-test workflow. Load it with
//   NODE_OPTIONS="--require <this file>"   (and NODE_PATH pointing at the runner's node_modules)
// It wraps the `test` export of @playwright/test, so — without changing any spec — every top-level
// test.step attaches a screenshot named exactly like the step (what generate-visual-test-report needs).
// Videos come from the run config (new-run.sh --record).
const pw = require('@playwright/test');

let page;
let depth = 0;
const recTest = pw.test.extend({
  page: async ({ page: p }, use) => { page = p; await use(p); },
});
const rawStep = recTest.step.bind(recTest);
recTest.step = async (title, body, options) => rawStep(title, async (...args) => {
  depth++;
  try {
    return await body(...args);
  } finally {
    depth--;
    if (depth === 0 && page && !page.isClosed()) {
      const shot = await page.screenshot({ type: 'jpeg', quality: 60, scale: 'css', timeout: 5000 }).catch(() => null);
      if (shot) await pw.test.info().attach(title, { body: shot, contentType: 'image/jpeg' }).catch(() => {});
    }
  }
}, options);

try { pw.test = recTest; } catch {}
if (pw.test !== recTest) Object.defineProperty(pw, 'test', { value: recTest, configurable: true, enumerable: true, writable: true });
if (pw.test !== recTest) throw new Error('[recorder] could not wrap @playwright/test');
