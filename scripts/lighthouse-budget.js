'use strict';
// Lighthouse merge gate across FR/AR × dark/light: >=95 performance (unthrottled runner), 100 A11y/BP/SEO.
const { execFileSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const BASE = process.env.BASE_URL || 'http://127.0.0.1:8765/';
const MIN_PERF = Number(process.env.LH_MIN_PERF || 95);
const MIN_OTHER = Number(process.env.LH_MIN || 100);
const variants = [
  ['fr', 'dark'], ['fr', 'light'], ['ar', 'dark'], ['ar', 'light']
];

for (const [lang, theme] of variants) {
  const out = path.join(os.tmpdir(), `hc-lh-${lang}-${theme}.json`);
  const url = `${BASE}?lang=${lang}&theme=${theme}`;
  const bin = (process.env.LH_BIN || 'npx --yes lighthouse@12').split(/\s+/);
  execFileSync(bin[0], [
    ...bin.slice(1), url,
    '--only-categories=performance,accessibility,best-practices,seo',
    '--chrome-flags=--headless=new --no-sandbox --disable-dev-shm-usage',
    '--throttling-method=provided',
    '--output=json', `--output-path=${out}`, '--quiet'
  ], { stdio: 'inherit' });
  const report = JSON.parse(fs.readFileSync(out, 'utf8'));
  const scores = Object.fromEntries(Object.entries(report.categories).map(([k, v]) => [k, Math.round(v.score * 100)]));
  const failed = Object.entries(scores).filter(([k, v]) => v < (k === 'performance' ? MIN_PERF : MIN_OTHER));
  console.log(`Lighthouse ${lang}/${theme}: ` + Object.entries(scores).map(([k, v]) => `${k}=${v}`).join(' '));
  if (failed.length) {
    console.error(`Lighthouse budget failed for ${lang}/${theme}: ` + failed.map(([k, v]) => `${k}=${v} < ${k === 'performance' ? MIN_PERF : MIN_OTHER}`).join(', '));
    process.exit(1);
  }
}
console.log(`LIGHTHOUSE GATE PASSED (performance >= ${MIN_PERF}, others >= ${MIN_OTHER}; 4 categories × 4 variants)`);
