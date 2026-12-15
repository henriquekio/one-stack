#!/usr/bin/env node
// Live check for the ac-to-playwright skill. Opens the page with the SAME device profile
// the tests use, runs optional actions, and prints only what the skill asks for — in one call.
//
// Usage: NODE_PATH=<runner>/node_modules node probe.cjs '<json>'   (or a path to a .json file)
//
// {
//   "url": "https://example.com/?hl=en",          required
//   "device": "Pixel 7", "viewport": {"width":375,"height":812},
//   "colorScheme": "dark", "locale": "pt-BR", "storageState": "/abs/login.json",
//   "route": [{"url":"**/complete/**","abort":true} | {"url":"…","body":"…","status":200}],  // fake or fail requests before load
//   "network": "complete",            // log fetch/xhr/document requests whose URL contains this ("" = all)
//   "bodies": true,                   // with network: also print the first 300 chars of each response body
//   "snapshot": "final" | "each" | "none",          default "final"
//   "scope": {"role":"main"},         // limit the snapshot to one element (target, see below)
//   "inspect": [ {target}, … ],       // attributes, styles, box and text (max 5 per target) — after load AND after the last action
//   "actions": [                      // run in order; a snapshot/inspect after each when snapshot = "each"
//     {"do":"click"|"focus"|"hover"|"fill"|"press"|"tab"|"wait"|"waitText"|"goto"|"blur", target fields…,
//      "value":"…", "key":"Escape", "ms":500 (wait: how long), "timeout":5000 (waitText), "text":"…", "url":"/path", "times":3}
//   ]
// }
// target = {"role":"link","name":"Imagens"} | {"label":"…"} | {"text":"…"} | {"css":"…"}, optional "nth": 0, "within": {target}
// "tab" presses Tab `times` times and reports each focused element (role, name, tag, aria-expanded).
const fs = require('fs');
const { chromium, devices } = require('@playwright/test');

const STYLE_KEYS = ['display', 'visibility', 'color', 'backgroundColor', 'textTransform', 'fontSize', 'fontWeight',
  'borderBottom', 'outline', 'boxShadow', 'textDecorationLine'];

function locate(page, t) {
  let base = t.within ? locate(page, t.within) : page;
  let l;
  if (t.role) l = base.getByRole(t.role, t.name !== undefined ? { name: t.name, exact: t.exact ?? true } : {});
  else if (t.label) l = base.getByLabel(t.label, { exact: true });
  else if (t.text) l = base.getByText(t.text, { exact: t.exact ?? true });
  else if (t.css) l = base.locator(t.css);
  else throw new Error(`target needs role, label, text or css: ${JSON.stringify(t)}`);
  return t.nth !== undefined ? l.nth(t.nth) : l;
}

const short = (s, n = 160) => (s && s.length > n ? s.slice(0, n) + '…' : s);

async function snapshot(page, scope) {
  const root = scope ? locate(page, scope).first() : page.locator('body');
  const text = await root.ariaSnapshot({ timeout: 5000 }).catch((e) => `(snapshot failed: ${e.message.split('\n')[0]})`);
  // /url lines are long and rarely needed: keep only the path.
  return text.replace(/\/url: (\S+)/g, (_, u) => `/url: ${short(u.replace(/^https?:\/\/[^/]+/, ''), 60)}`);
}

async function inspect(page, targets) {
  const out = [];
  for (const t of targets || []) {
    const l = locate(page, t);
    const n = Math.min(await l.count(), 5);
    if (!n) { out.push({ target: t, found: 0 }); continue; }
    for (let i = 0; i < n; i++) {
      out.push(await l.nth(i).evaluate((el, keys) => {
        const s = getComputedStyle(el);
        const attrs = {};
        for (const a of el.attributes) if (/^(aria-|role$|href$|tabindex$|type$|alt$|id$)/.test(a.name)) attrs[a.name] = a.value.slice(0, 120);
        const r = el.getBoundingClientRect();
        return {
          tag: el.tagName.toLowerCase(), attrs,
          text: (el.innerText || '').trim().slice(0, 120),
          box: { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) },
          style: Object.fromEntries(keys.map((k) => [k, s[k]])),
          focused: el === document.activeElement,
        };
      }, STYLE_KEYS).then((info) => ({ target: t, index: i, ...info })));
    }
  }
  return out;
}

async function focusedInfo(page) {
  return page.evaluate(() => {
    const el = document.activeElement;
    if (!el || el === document.body) return { focused: 'body' };
    return { tag: el.tagName.toLowerCase(), role: el.getAttribute('role'), name: (el.getAttribute('aria-label') || el.innerText || el.getAttribute('placeholder') || '').trim().slice(0, 60), expanded: el.getAttribute('aria-expanded') };
  });
}

(async () => {
  const arg = process.argv[2] || '{}';
  const o = JSON.parse(arg.trim().startsWith('{') ? arg : fs.readFileSync(arg, 'utf8'));
  if (!o.url) throw new Error('url is required');
  const profile = o.device ? devices[o.device] : {};
  if (o.device && !profile) throw new Error(`Unknown device "${o.device}"`);
  const browser = await chromium.launch();
  const context = await browser.newContext({
    ...profile,
    ...(o.viewport && { viewport: o.viewport }),
    ...(o.colorScheme && { colorScheme: o.colorScheme }),
    ...(o.locale && { locale: o.locale }),
    ...(o.storageState && { storageState: o.storageState }),
  });
  const page = await context.newPage();
  for (const r of o.route || []) {
    await page.route(r.url, (route) => (r.abort ? route.abort('failed') : route.fulfill({ status: r.status ?? 200, body: r.body ?? '' })));
  }
  const requests = [];
  if (o.network !== undefined) {
    page.on('response', (r) => {
      const type = r.request().resourceType();
      if (['fetch', 'xhr', 'document'].includes(type) && r.url().includes(o.network)) {
        const line = `${r.request().method()} ${r.status()} ${type} ${short(r.url(), 200)}`;
        if (!o.bodies || type === 'document') { requests.push(line); return; }
        requests.push(r.text().then((t) => `${line}\n    body: ${JSON.stringify(t.slice(0, 300))}`).catch(() => line));
      }
    });
  }
  const mode = o.snapshot || 'final';
  const print = async (label) => {
    console.log(`\n## ${label}\n# url: ${short(page.url(), 200)}`);
    if (mode !== 'none') console.log(await snapshot(page, o.scope));
    if (o.inspect) console.log('# inspect\n' + (await inspect(page, o.inspect)).map((x) => JSON.stringify(x)).join('\n'));
  };

  await page.goto(o.url, { waitUntil: 'load' });
  await page.waitForTimeout(1000);
  console.log(`# viewport: ${JSON.stringify(page.viewportSize())}  prefers-dark: ${await page.evaluate(() => matchMedia('(prefers-color-scheme: dark)').matches)}  body-bg: ${await page.evaluate(() => getComputedStyle(document.body).backgroundColor)}`);
  if (mode === 'each') await print('after load');
  else if (o.inspect && (o.actions || []).length) console.log('\n## after load\n# inspect\n' + (await inspect(page, o.inspect)).map((x) => JSON.stringify(x)).join('\n'));

  for (const [i, a] of (o.actions || []).entries()) {
    const label = `after action ${i + 1}: ${JSON.stringify(a)}`;
    try {
      const t = () => locate(page, a).first();
      switch (a.do) {
        case 'click': await t().click({ timeout: 5000 }); break;
        case 'focus': await t().focus({ timeout: 5000 }); break;
        case 'hover': await t().hover({ timeout: 5000 }); break;
        case 'fill': await t().fill(a.value ?? '', { timeout: 5000 }); break;
        case 'blur': await page.evaluate(() => document.activeElement && document.activeElement.blur()); break;
        case 'press': await ((a.role || a.text || a.css || a.label) ? t().press(a.key) : page.keyboard.press(a.key)); break;
        case 'tab': {
          const seen = [];
          for (let k = 0; k < (a.times || 1); k++) { await page.keyboard.press('Tab'); seen.push(await focusedInfo(page)); }
          console.log(`\n## tab order (${label})\n` + seen.map((s, k) => `${k + 1}. ${JSON.stringify(s)}`).join('\n'));
          break;
        }
        case 'wait': await page.waitForTimeout(a.ms || 500); break;
        case 'waitText': await page.getByText(a.text).first().waitFor({ timeout: a.timeout || 5000 }); break;
        case 'goto': await page.goto(new URL(a.url, page.url()).toString()); break;
        default: throw new Error(`unknown action "${a.do}"`);
      }
      await page.waitForTimeout(a.do === 'wait' ? 0 : 600);
    } catch (e) {
      console.log(`\n## ${label}\n# ACTION FAILED: ${e.message.split('\n')[0]}`);
    }
    if (mode === 'each') await print(label);
  }
  if (mode !== 'each') await print('final');
  if (o.network !== undefined) { const lines = await Promise.all(requests); console.log(`\n# network (${lines.length})\n` + lines.join('\n')); }
  await browser.close();
})().catch((e) => { console.error(e.message); process.exit(1); });
