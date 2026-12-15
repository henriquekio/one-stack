#!/usr/bin/env node
// Compact per-test summary of a run: node summarize.cjs <RUN folder>
// Prints one line per test: status, title, annotations, first error line — instead of reading the full list output.
const fs = require('fs');
const run = process.argv[2];
const r = JSON.parse(fs.readFileSync(`${run}/results.json`, 'utf8'));
const specDir = r.config?.projects?.[0]?.testDir;
const resultsTime = fs.statSync(`${run}/results.json`).mtimeMs;
const newestSpec = specDir && fs.existsSync(specDir) ? Math.max(0, ...fs.readdirSync(specDir).filter((f) => f.endsWith('.ts')).map((f) => fs.statSync(`${specDir}/${f}`).mtimeMs)) : 0;
if (newestSpec > resultsTime) { console.error('STALE: results.json is older than the specs — run the tests again (without --reporter).'); process.exit(2); }
if (r.stats.expected + r.stats.unexpected + r.stats.flaky === 0) { console.error('NO RESULTS: every test was skipped or listed only — was this a --list run or was --reporter overridden?'); process.exit(2); }
const lines = [];
const walk = (s) => {
  for (const sp of s.specs || []) for (const t of sp.tests) {
    const last = t.results[t.results.length - 1] || {};
    const err = (last.error?.message || '').replace(/\u001b\[[0-9;]*m/g, '').split('\n').filter(Boolean).slice(0, 2).join(' | ');
    const notes = (t.annotations || []).map((a) => `${a.type}: ${a.description}`).join('; ');
    lines.push(`${last.status === 'passed' ? 'PASS' : last.status?.toUpperCase()}  ${sp.title}${notes ? `  [${notes}]` : ''}${err ? `\n      ${err.slice(0, 300)}` : ''}`);
  }
  for (const c of s.suites || []) walk(c);
};
r.suites.forEach(walk);
console.log(lines.join('\n'));
console.log(`\nexpected ${r.stats.expected}, unexpected ${r.stats.unexpected}, flaky ${r.stats.flaky}, skipped ${r.stats.skipped}, ${Math.round(r.stats.duration / 1000)}s`);
