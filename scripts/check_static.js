'use strict';
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const errors = [];
const ok = (cond, msg) => { if (!cond) errors.push(msg); };

const html = read('index.html');
const js = read('assets/app.js');
const calc = read('assets/calculators.js');
const qr = read('assets/qr.js');
const charts = read('assets/charts.js');
const css = read('assets/styles.css');
const sw = read('sw.js');
const changelog = read('CHANGELOG.md');

const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
const dups = ids.filter((id, i) => ids.indexOf(id) !== i);
ok(dups.length === 0, `duplicate ids: ${[...new Set(dups)].join(', ')}`);

const labels = [...html.matchAll(/<label\b([^>]*)>/g)].map((m) => m[1]);
ok(labels.every((a) => /for="[^"]+"/i.test(a)), 'label missing for attribute');
const buttons = [...html.matchAll(/<button\b([^>]*)>/g)].map((m) => m[1]);
ok(buttons.every((a) => /type="(button|submit|reset)"/i.test(a)), 'button missing type');

ok(!/\bon(?:click|input|change|mouseover|mouseout)=/i.test(html), 'inline event handler found');
ok(!/\bstyle="/i.test(html), 'inline style attribute found');
ok(!/<option[^>]*>\s*<\s*(?!\/)/i.test(html), 'invalid element inside <option>');
ok(!/console\.log/i.test(js) && !/console\.log/i.test(calc) && !/console\.log/i.test(qr), 'console.log left in JS');
ok(!/data:image|fetch\(|XMLHttpRequest|eval\(|new Function\(/i.test(js), 'suspicious runtime pattern in JS');
ok(!/data:image|fetch\(|XMLHttpRequest/i.test(calc), 'suspicious runtime pattern in calculators.js');
ok(!/data:image|fetch\(|XMLHttpRequest|eval\(|new Function\(|<style\b|\bstyle="/i.test(qr), 'suspicious or CSP-unsafe pattern in qr.js');
ok(!/\bstyle="|on(?:click|input|change)=/i.test(js), 'inline style/handler in JS-generated markup (violates strict CSP)');
ok(!/\bstyle="|cssText|\.setAttribute\(\s*['"]style/i.test(charts), 'CSP-unsafe inline style write in charts.js');
ok(!/data:image|fetch\(|XMLHttpRequest|eval\(|new Function\(/i.test(charts), 'suspicious runtime pattern in charts.js');

const ld = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
ok(!!ld, 'missing JSON-LD');
if (ld) { try { JSON.parse(ld[1]); } catch (e) { errors.push('invalid JSON-LD: ' + e.message); } }

const required = [
  'assets/styles.css', 'assets/app.js', 'assets/calculators.js', 'assets/qr.js',
  'assets/charts.js', 'assets/vendor/chart.umd.js', 'assets/vendor/CHARTJS-LICENSE.md',
  'scripts/serve.js', 'scripts/e2e.js', 'scripts/lighthouse-budget.js', 'tests/property.test.js', 'tests/qr.test.js',
  'assets/fonts/plus-jakarta-sans-latin.woff2', 'assets/fonts/dm-mono-latin.woff2',
  'assets/fonts/dm-mono-latin-500.woff2', 'assets/fonts/noto-kufi-arabic-latin.woff2',
  'assets/fonts/noto-kufi-arabic-arabic.woff2',
  'assets/logo-wt.png', 'assets/logo-bk.png', 'assets/favicon.png', 'assets/icons/icon-192.png',
  'assets/icons/icon-512.png', 'manifest.webmanifest', 'sw.js',
  'robots.txt', 'sitemap.xml', 'LICENSE', 'README.md', '_headers',
  '.github/workflows/deploy.yml', '.github/workflows/ci.yml',
  'SECURITY.md', 'CONTRIBUTING.md', 'CHANGELOG.md'
];
for (const f of required) ok(fs.existsSync(path.join(root, f)), `missing required file: ${f}`);

// i18n coverage: every data-fr must have data-ar and vice versa
const frOnly = [...html.matchAll(/<[^>]+\bdata-fr="[^"]*"[^>]*>/g)].map((m) => m[0]).filter((t) => !/data-ar="/.test(t));
const arOnly = [...html.matchAll(/<[^>]+\bdata-ar="[^"]*"[^>]*>/g)].map((m) => m[0]).filter((t) => !/data-fr="/.test(t));
ok(frOnly.length === 0, `data-fr without data-ar: ${frOnly.length}`);
ok(arOnly.length === 0, `data-ar without data-fr: ${arOnly.length}`);

// CSP must not allow external scripts/fonts/styles
ok(/Content-Security-Policy/.test(html), 'missing CSP meta');
ok(!html.includes('https://fonts.googleapis.com'), 'external font stylesheet still referenced');
ok(!html.includes('https://fonts.gstatic.com'), 'external font host still referenced');

// Core formulas and shared schema present in calculators.js
for (const token of ['21548', '231', '3.412141633', '1.75975', 'calculateReservoir', 'calculateCO2', 'calculateHumidifier', 'calculateAir', 'calculateRoom', 'calculateLuminaire', 'calculateElectricity', 'calculateCircuit', 'calculateBTU', 'SCHEMA', 'FIELD_LABELS', 'TUNABLE_LIMITS', 'validateField', 'withConstants', 'reverseBudget', 'reverseCircuit', 'assessCompliance', 'buildProjectSheet']) {
  ok(calc.includes(token), `calculators.js missing token: ${token}`);
}

// New panels, QR dependency, and version consistency (footer / SW / changelog)
for (const id of ['s-check', 's-sheet', 'chk-list', 'sheet-grid', 'modal', 'help-popover', 'import-file', 'advanced-panel']) {
  ok(ids.includes(id), `index.html missing id: ${id}`);
}
ok(html.includes('src="assets/qr.js"'), 'index.html missing assets/qr.js script');
ok(sw.includes("'./assets/qr.js'"), 'sw.js missing assets/qr.js precache');
ok(js.includes("'assets/vendor/chart.umd.js'") && js.includes("'assets/charts.js'"), 'app.js missing local Chart.js loader');
ok(sw.includes("'./assets/vendor/chart.umd.js'") && sw.includes("'./assets/charts.js'"), 'sw.js missing Chart.js precache');
for (const id of ['ch-wt', 'ch-co2', 'ch-humif', 'ch-air-gauge', 'ch-air-stages', 'ch-sup-plan', 'ch-sup-split',
  'ch-lum', 'ch-lum-grid', 'ch-elec', 'ch-circuit-gauge', 'ch-circuit-scale', 'ch-watts',
  'ch-check-score', 'ch-check-matrix', 'ch-sheet-ratios', 'ch-sheet-cost']) {
  ok(ids.includes(id), `index.html missing chart canvas: ${id}`);
}
const versionMatch = changelog.match(/^## \[(\d+\.\d+\.\d+)\]/m);
ok(!!versionMatch, 'CHANGELOG.md missing version heading');
const ver = versionMatch ? versionMatch[1] : '';
ok(html.includes(`id="app-version">v${ver}`), `index.html footer version does not match CHANGELOG ${ver}`);
ok(sw.includes(`const VERSION = '${ver}'`), `sw.js VERSION does not match CHANGELOG ${ver}`);

if (errors.length) {
  console.error('STATIC CHECK FAILED:\n - ' + errors.join('\n - '));
  process.exit(1);
}
console.log('STATIC CHECK PASSED (' + required.length + ' required files, ' + ids.length + ' ids, 0 issues)');
