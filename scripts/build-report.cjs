#!/usr/bin/env node
// Builds the visual test report for generate-visual-test-report: one self-contained HTML file.
// Reads data only — never runs Playwright.
//
// Usage:
//   node build-report.cjs --results <results.json> --ac <ac.md> --out <report.html> --lang <en|pt-BR>
//                         [--template <report.html>] [--labels <labels.json>] [--check]
//
// Required input (anything missing → nothing is written, exit code 2, the gaps are listed):
//   - results.json from Playwright's JSON reporter;
//   - every test titled "AC-NN — …" and matching an AC of the document;
//   - every test that ran: a video attachment (contentType video/*) and, for every top-level test.step,
//     an image attachment (image/*) whose name is exactly the step title (attached in step order).
//   --check validates and prints the gaps without writing.
const fs = require('fs');
const path = require('path');

const args = Object.fromEntries(process.argv.slice(2).reduce((acc, a, i, all) => {
  if (a.startsWith('--')) acc.push([a.slice(2), all[i + 1] && !all[i + 1].startsWith('--') ? all[i + 1] : true]);
  return acc;
}, []));

const LABELS = {
  en: {
    brief: 'Brief', control: 'Control test', summary: 'Run summary', total: 'Tests', outOfScope: 'Out of scope', item: 'Item',
    nothingExcluded: 'Nothing excluded.', acceptanceCriteria: 'Acceptance criteria', step: 'Step', result: 'Result',
    screenshot: 'Screenshot', screenshotOf: 'Screenshot of', video: 'Video', flaky: 'flaky (passed on retry)',
    runOn: 'Run on', duration: 'duration', fit: 'Fit', close: 'Close', generated: 'Generated from the Playwright test output by one-plugin.',
    status: { passed: 'Passed', failed: 'Failed', skipped: 'Skipped', notrun: 'Not run' },
  },
  'pt-BR': {
    brief: 'Resumo', control: 'Teste de controle', summary: 'Resumo da execução', total: 'Testes', outOfScope: 'Fora do escopo', item: 'Item',
    nothingExcluded: 'Nada excluído.', acceptanceCriteria: 'Critérios de aceite', step: 'Passo', result: 'Resultado',
    screenshot: 'Captura de tela', screenshotOf: 'Captura de tela de', video: 'Vídeo', flaky: 'instável (passou na nova tentativa)',
    runOn: 'Executado em', duration: 'duração', fit: 'Ajustar', close: 'Fechar', generated: 'Gerado a partir da saída de testes do Playwright pelo one-plugin.',
    status: { passed: 'Passou', failed: 'Falhou', skipped: 'Ignorado', notrun: 'Não executado' },
  },
};

const fail = (msg, gaps = []) => {
  console.error(msg + (gaps.length ? `\n- ${gaps.join('\n- ')}` : ''));
  process.exit(2);
};

for (const k of ['results', 'ac']) if (!args[k] || args[k] === true) fail(`--${k} is required.`);
if (!args.check && (!args.out || args.out === true)) fail('--out is required.');
for (const k of ['results', 'ac']) if (!fs.existsSync(args[k])) fail(`Input not found: ${args[k]}`);

let labels = LABELS[args.lang];
if (args.labels) labels = JSON.parse(fs.readFileSync(args.labels, 'utf8'));
if (!labels) fail(`No built-in labels for --lang "${args.lang}" (have: ${Object.keys(LABELS).join(', ')}). Pass --labels <file> with the same keys as the "en" set.`);

// ---------- AC document (frontend-ac Markdown) ----------
function parseAc(md) {
  const lines = md.split(/\r?\n/);
  const page = (lines.find((l) => /^# /.test(l)) || '').replace(/^# /, '').trim();
  const section = (name) => {
    const i = lines.findIndex((l) => /^## /.test(l) && l.replace(/^## /, '').trim().toLowerCase().startsWith(name));
    if (i < 0) return [];
    const out = [];
    for (let j = i + 1; j < lines.length && !/^##? /.test(lines[j]); j++) out.push(lines[j]);
    return out;
  };
  const description = section('description').join(' ').replace(/\s+/g, ' ').trim();
  const outOfScope = section('out of scope').filter((l) => /^\s*[-*] /.test(l)).map((l) => l.replace(/^\s*[-*] /, '').trim());
  const acs = [];
  const STEP = /^\s*(Given|When|Then|And|But|\*|Dado|Dada|Quando|Então|Entao|E|Mas)\s/;
  let cur = null, inCode = false, inExamples = false;
  for (const l of lines) {
    const h = l.match(/^###\s+(AC-\d+)\s*[—–-]\s*(.+)$/);
    if (h) { cur = { id: h[1], title: h[2].trim(), steps: [] }; acs.push(cur); inCode = false; continue; }
    if (!cur) continue;
    if (/^```/.test(l)) { inCode = !inCode; inExamples = false; continue; }
    if (!inCode) continue;
    if (/^\s*(Examples|Exemplos|Cenários|Scenarios):/.test(l)) inExamples = true;
    if (!inExamples && STEP.test(l)) cur.steps.push(l.trim());
  }
  return { page, description, outOfScope, acs };
}

// ---------- Playwright JSON results ----------
const HOOKS = /^(Before Hooks|After Hooks|Worker Cleanup|Fixture|beforeEach|afterEach|beforeAll|afterAll)\b/;

function collectTests(results) {
  const out = [];
  const walk = (suite, trail) => {
    for (const spec of suite.specs || []) for (const t of spec.tests || []) out.push({ spec, test: t, file: spec.file || suite.file, describe: trail });
    for (const s of suite.suites || []) walk(s, [...trail, s.title].filter(Boolean));
  };
  for (const s of results.suites || []) walk(s, []);
  return out;
}

function attachmentData(att, baseDir) {
  if (att.body) return `data:${att.contentType};base64,${att.body}`;
  if (att.path) {
    const p = path.isAbsolute(att.path) ? att.path : path.join(baseDir, att.path);
    if (fs.existsSync(p)) return `data:${att.contentType};base64,${fs.readFileSync(p).toString('base64')}`;
  }
  return null;
}

const ac = parseAc(fs.readFileSync(args.ac, 'utf8'));
const results = JSON.parse(fs.readFileSync(args.results, 'utf8'));
const baseDir = path.dirname(path.resolve(args.results));
const gaps = [];
if (!ac.page) gaps.push('AC document: no "# <Page name>" title.');
if (!ac.acs.length) gaps.push('AC document: no "### AC-NN — <title>" sections.');

const acById = new Map(ac.acs.map((a) => [a.id, { ...a, tests: [] }]));
const entries = collectTests(results);
if (!entries.length) gaps.push('results.json: no tests.');

for (const { spec, test } of entries) {
  const id = (spec.title.match(/^(AC-\d+)/) || [])[1];
  if (!id) { gaps.push(`Test "${spec.title}": title does not start with an AC ID (AC-NN).`); continue; }
  const acEntry = acById.get(id);
  if (!acEntry) { gaps.push(`Test "${spec.title}": ${id} is not in the AC document.`); continue; }
  const r = test.results[test.results.length - 1];
  const status = test.status === 'skipped' || !r || r.status === 'skipped' ? 'skipped' : test.status === 'unexpected' ? 'failed' : 'passed';
  const flaky = test.status === 'flaky';
  const steps = [];
  let video = null;
  if (status !== 'skipped') {
    const atts = r.attachments || [];
    const videoAtt = atts.find((a) => /^video\//.test(a.contentType));
    video = videoAtt && attachmentData(videoAtt, baseDir);
    if (!video) gaps.push(`Test "${spec.title}": no video attachment${videoAtt ? ' (file missing)' : ''}.`);
    const images = atts.filter((a) => /^image\//.test(a.contentType));
    const used = new Set();
    const topSteps = (r.steps || []).filter((s) => !HOOKS.test(s.title));
    if (!topSteps.length) gaps.push(`Test "${spec.title}": no test.step results.`);
    let broke = false;
    for (const s of topSteps) {
      const idx = images.findIndex((a, i) => !used.has(i) && a.name === s.title);
      let image = null;
      if (idx < 0) gaps.push(`Test "${spec.title}": no screenshot attached for step "${s.title}".`);
      else { used.add(idx); image = attachmentData(images[idx], baseDir); if (!image) gaps.push(`Test "${spec.title}": screenshot file missing for step "${s.title}".`); }
      const err = s.error && (s.error.message || String(s.error));
      const stepStatus = err ? 'failed' : 'passed';
      if (err) broke = true;
      steps.push({ title: s.title, status: stepStatus, error: err ? err.replace(/\u001b\[[0-9;]*m/g, '').split('\n').filter(Boolean).slice(0, 4).join('\n') : null, image });
    }
    // Failed without a failing step (e.g. a timeout outside steps): mark it on the last step.
    if (status === 'failed' && !broke && steps.length) {
      const last = steps[steps.length - 1];
      last.status = 'failed';
      last.error = (r.error?.message || r.errors?.[0]?.message || 'Test failed').replace(/\u001b\[[0-9;]*m/g, '').split('\n').filter(Boolean).slice(0, 4).join('\n');
    }
    // Gherkin lines of the AC that never ran (the test stopped at a failing step).
    if (status === 'failed' && acEntry.steps.length > steps.length && !/<\w+>/.test(acEntry.steps.join(' '))) {
      for (const line of acEntry.steps.slice(steps.length)) steps.push({ title: line, status: 'notrun', error: null, image: null });
    }
  } else {
    for (const line of acEntry.steps) steps.push({ title: line, status: 'notrun', error: null, image: null });
  }
  const control = /^AC-\d+\s+control\b/i.test(spec.title);
  acEntry.tests.push({ title: spec.title.replace(/^AC-\d+\s*(control\s*)?[—–-]\s*/i, ''), status, flaky, steps, video, control });
}

if (gaps.length) fail(`Required input is missing — no report written. ${gaps.length} gap(s):`, gaps);
if (args.check) { console.log('Input complete.'); process.exit(0); }

const acs = [...acById.values()].filter((a) => a.tests.length).map((a) => ({
  id: a.id, title: a.title, tests: a.tests,
  status: (() => { const own = a.tests.filter((t) => !t.control); return own.some((t) => t.status === 'failed') ? 'failed' : own.every((t) => t.status === 'skipped') ? 'skipped' : 'passed'; })(),
}));
const notRun = [...acById.values()].filter((a) => !a.tests.length).map((a) => a.id);
const all = acs.flatMap((a) => a.tests).filter((t) => !t.control); // control tests guard an AC; they are not counted
const totals = { total: all.length, passed: all.filter((t) => t.status === 'passed').length, failed: all.filter((t) => t.status === 'failed').length, skipped: all.filter((t) => t.status === 'skipped').length };

const data = {
  lang: args.lang || 'en', labels, page: ac.page, description: ac.description, outOfScope: ac.outOfScope, acs, totals,
  run: { startTime: results.stats?.startTime, duration: results.stats?.duration ?? 0, project: results.config?.projects?.[0]?.name || '' },
};
const template = fs.readFileSync(args.template || path.join(__dirname, '..', 'templates', 'report.html'), 'utf8');
const escHtml = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const html = template
  .replace('{{LANG}}', escHtml(data.lang))
  .replace('{{TITLE}}', escHtml(ac.page))
  .replace('{{DATA}}', () => JSON.stringify(data).replace(/</g, '\\u003c'));
fs.mkdirSync(path.dirname(path.resolve(args.out)), { recursive: true });
fs.writeFileSync(args.out, html);
const mb = (fs.statSync(args.out).size / 1048576).toFixed(1);
console.log(`Report written: ${path.resolve(args.out)} (${mb} MB)\nTests ${totals.total}: ${totals.passed} passed, ${totals.failed} failed, ${totals.skipped} skipped.`);
if (notRun.length) console.log(`ACs with no test in the results (no section): ${notRun.join(', ')}`);
