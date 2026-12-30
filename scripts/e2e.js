'use strict';
// Browser smoke test (Playwright) — run with NODE_PATH pointing to a playwright install.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('assert');

const BASE = process.env.BASE_URL || 'http://127.0.0.1:8765/';

(async () => {
  const browser = await chromium.launch({
    headless: true,
    ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {})
  });
  const ctx = await browser.newContext({ acceptDownloads: true, viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  const errors = [];
  const external = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('request', (r) => { if (!r.url().startsWith(BASE) && !r.url().startsWith('data:')) external.push(r.url()); });

  await page.goto(BASE, { waitUntil: 'networkidle' });
  if (await page.locator('#modal').isVisible()) await page.click('#modal .modal-close');

  // 11 tabs, 11 panels
  assert.strictEqual(await page.locator('[role="tab"]').count(), 11, 'expected 11 tabs');
  assert.strictEqual(await page.locator('[role="tabpanel"]').count(), 11, 'expected 11 tabpanels');

  // Every calculator produces a result with no visible validation error
  const resultSelectors = {
    wt: '#wt-res', co2: '#co2-res-val', humif: '#hum-res', air: '#air-res',
    sup: '#sup-area', lum: '#l1000', elec: '#el-total', circuit: '#circ-breaker', watts: '#btu-res'
  };
  for (const [tab, sel] of Object.entries(resultSelectors)) {
    await page.click(`#t-${tab}`);
    const active = page.locator(`#s-${tab}`);
    assert.strictEqual(await active.getAttribute('aria-hidden'), 'false', `tab ${tab} did not activate`);
    const val = await active.locator(sel).first().textContent();
    assert.ok(val && val.trim() && val.trim() !== '—' && val.trim() !== '0', `empty result in ${tab}`);
    assert.strictEqual(await active.locator('.field-error:visible').count(), 0, `validation error in ${tab}`);
  }

  // Interactive Chart.js views — every tab's canvases render with a live readout
  assert.strictEqual(await page.evaluate(() => typeof window.Chart === 'function' && !!window.HCCharts), true, 'local Chart.js not loaded');
  const chartCounts = { wt: 1, co2: 1, humif: 1, air: 2, sup: 2, lum: 2, elec: 1, circuit: 2, watts: 1, check: 2, sheet: 2 };
  for (const [tab, expected] of Object.entries(chartCounts)) {
    await page.click(`#t-${tab}`);
    const canvases = page.locator(`#s-${tab} canvas`);
    assert.strictEqual(await canvases.count(), expected, `chart count in ${tab}`);
    for (let i = 0; i < expected; i++) {
      const c = canvases.nth(i);
      const dims = await c.evaluate((el) => ({ w: el.width, h: el.height, cw: el.clientWidth, ch: el.clientHeight }));
      assert.ok(dims.w > 0 && dims.h > 0 && dims.cw > 0 && dims.ch > 0, `chart canvas not rendered in ${tab}#${i}: ${JSON.stringify(dims)}`);
      const ro = await c.evaluate((el) => (el.parentElement.querySelector('.chart-readout') || {}).textContent || '');
      assert.ok(ro.trim() && ro.trim() !== '\u2014', `chart readout empty in ${tab}#${i}`);
    }
  }

  // Charts react live to input changes
  await page.click('#t-co2');
  const co2Before = (await page.locator('#s-co2 .chart-readout').first().textContent()).trim();
  await page.fill('#co2-res', '20');
  const co2After = (await page.locator('#s-co2 .chart-readout').first().textContent()).trim();
  assert.notStrictEqual(co2Before, co2After, 'CO2 chart did not react to input');
  await page.fill('#co2-res', '5');
  await page.locator('#co2-res').blur();

  // Clicking a breaker rating bar applies it to the reverse calculator
  await page.click('#t-circuit');
  await page.locator('#ch-circuit-scale').scrollIntoViewIfNeeded();
  await page.waitForTimeout(300); // let the compact-hero scroll transition settle before canvas hit-testing
  const pick = await page.evaluate(() => {
    const chart = window.Chart.getChart(document.getElementById('ch-circuit-scale'));
    const meta = chart.getDatasetMeta(0);
    const i = chart.data.labels.findIndex((l) => l !== '32 A');
    const el = meta.data[Math.max(0, i)];
    const r = chart.canvas.getBoundingClientRect();
    return { x: r.left + el.x, y: r.top + el.y, label: chart.data.labels[Math.max(0, i)] };
  });
  await page.mouse.click(pick.x, pick.y);
  assert.strictEqual(await page.inputValue('#rev-breaker'), String(parseInt(pick.label, 10)), 'breaker chart click did not set reverse breaker');

  // Compliance checks tab
  await page.click('#t-check');
  assert.ok(await page.locator('#chk-list .check-item').count() >= 6, 'expected >= 6 compliance checks');
  assert.notStrictEqual((await page.textContent('#chk-status')).trim(), '—');

  // Project sheet tab
  await page.click('#t-sheet');
  assert.ok(await page.locator('#sheet-grid .sheet-group').count() >= 6, 'expected >= 6 sheet groups');
  assert.notStrictEqual((await page.textContent('#sheet-stamp')).trim(), '—');

  // QR modal (CSP-safe SVG, no inline styles)
  await page.click('#btn-qr-link');
  const qrSvg = page.locator('.qr-frame svg');
  await qrSvg.waitFor({ state: 'visible' });
  const qrPath = await qrSvg.locator('path').getAttribute('d');
  assert.ok(qrPath && qrPath.length > 2000, 'QR SVG has too few modules');
  assert.strictEqual(await qrSvg.locator('[style]').count(), 0, 'inline style in QR SVG');
  await page.click('[data-action="modal-close"]');

  // Live instrument strip, grouped tabs, status chips and gauges
  assert.notStrictEqual((await page.textContent('#live-vol')).trim(), '\u2014', 'live reservoir empty');
  assert.notStrictEqual((await page.textContent('#live-breaker')).trim(), '\u2014', 'live breaker empty');
  assert.strictEqual(await page.locator('.tab-group').count(), 3, 'expected 3 tab groups');
  assert.strictEqual(await page.locator('.tab-row[role="tablist"]').count(), 3, 'expected 3 tablists');

  await page.click('#t-circuit');
  assert.strictEqual(await page.locator('#circuit-chip').isVisible(), true, 'missing circuit status chip');
  assert.strictEqual(await page.locator('#gauge-circuit').isVisible(), true, 'missing circuit gauge');
  assert.ok(await page.locator('#gauge-circuit-fill').getAttribute('class').then((c) => /w-\d+/.test(c)), 'gauge width not quantized');

  // Secondary tools live in a collapsible drawer
  await page.click('#tool-drawer summary');
  assert.strictEqual(await page.locator('#tool-drawer').getAttribute('open'), '', 'tool drawer did not open');

  // JSON export
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.click('[data-action="export-json"]')
  ]);
  const fs = require('fs');
  const dlPath = await download.path();
  const exported = JSON.parse(fs.readFileSync(dlPath, 'utf8'));
  assert.strictEqual(exported.app, 'Hydroponicalcs DAELMED');
  assert.ok(exported.fields && Object.keys(exported.fields).length > 5, 'export has no fields');

  // FAQ modal & consultation link
  await page.click('#btn-faq');
  assert.ok(await page.locator('#modal a[href="https://daelmed.ma/"]').count() >= 1, 'missing DAELMED consultation link');
  await page.keyboard.press('Escape');
  assert.strictEqual(await page.locator('#modal').isVisible(), false, 'Escape did not close modal');

  // Contextual help
  await page.click('#t-wt');
  await page.locator('#s-wt .help-btn').first().click();
  assert.strictEqual(await page.locator('#help-popover').isVisible(), true, 'help popover not shown');
  await page.click('[data-action="help-close"]');

  // Advanced constants + reset (labels follow the active US/EU system)
  const startUnit = await page.locator('.unit-btn.active').getAttribute('data-unit');
  await page.click('#advanced-panel summary');
  await page.fill('#adv-wmin', startUnit === 'eu' ? '323' : '40');
  await page.click('#t-sheet');
  assert.ok((await page.textContent('#sheet-grid')).includes(startUnit === 'eu' ? '323 W/m²' : '40 W/pi²'), 'advanced constant did not propagate to sheet');
  await page.click('[data-action="adv-reset"]');
  assert.strictEqual(await page.inputValue('#adv-wmin'), startUnit === 'eu' ? '323' : '30');

  // Arabic RTL + theme toggle
  await page.click('[data-action="lang"][data-lang="ar"]').catch(() => page.click('#btn-ar'));
  assert.strictEqual(await page.getAttribute('html', 'lang'), 'ar');
  assert.strictEqual(await page.getAttribute('html', 'dir'), 'rtl');
  await page.click('[data-action="theme"][data-theme="light"]').catch(() => {});
  assert.strictEqual(await page.locator('#t-check .tl').first().textContent(), 'فحص التوافق');
  await page.click('#t-co2');
  assert.ok((await page.locator('#s-co2 .chart-readout').first().textContent()).includes('\u2066'), 'Arabic chart readout lacks RTL numeric isolation');

  // EU is the default unit system; switching converts values and labels together
  await page.click('[data-action="lang"][data-lang="fr"]').catch(() => {});
  await page.click('[data-action="unit"][data-unit="eu"]');
  assert.strictEqual(await page.locator('.unit-btn.active').getAttribute('data-unit'), 'eu', 'EU is not the default unit system');
  assert.strictEqual(await page.locator('.wt-unit-lbl').first().textContent(), 'cm');
  assert.strictEqual(await page.inputValue('#wt-l'), '120');
  await page.click('[data-action="unit"][data-unit="us"]');
  assert.strictEqual(await page.locator('.wt-unit-lbl').first().textContent(), 'po');
  assert.ok(Math.abs(Number(await page.inputValue('#wt-l')) - 47.2) < 0.5, 'WT dimensions did not convert to inches');
  await page.click('[data-action="unit"][data-unit="eu"]');
  assert.ok(Math.abs(Number(await page.inputValue('#wt-l')) - 120) < 0.5, 'WT dimensions did not convert back to cm');

  // EU mode shows metric units in every tab, in both languages (no stuck US strings)
  const usUnitRe = /(?:\bCFM\b|\bpi[²³]\b|\bpo[²³]\b|\blbs?\b|\bgal(?:ons)?\b|\bkBTU\b|\bBTU\/h\b|\bpt\/j\b|\bpintes?\/jour\b|30\s*W\/pi²|50\s*W\/pi²|1,5\s*gal\/plante)/i;
  for (const l of ['fr', 'ar']) {
    await page.click(`[data-action="lang"][data-lang="${l}"]`).catch(() => {});
    await page.click('[data-action="unit"][data-unit="eu"]');
    for (const tab of Object.keys(chartCounts)) {
      await page.click('#t-' + tab);
      const hits = await page.evaluate(({ id, re }) => {
        const root = document.getElementById('s-' + id), out = [];
        const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
        const rx = new RegExp(re, 'i');
        let n;
        while ((n = w.nextNode())) {
          const s = n.nodeValue.trim();
          if (rx.test(s)) out.push(s.slice(0, 120));
        }
        return out;
      }, { id: tab, re: usUnitRe.source });
      assert.deepStrictEqual(hits, [], `stuck US units in EU mode (${l}/${tab}): ${hits.join(' | ')}`);
    }
  }
  await page.click('[data-action="lang"][data-lang="fr"]').catch(() => {});

  // Contextual help button lives inside its label, with a clean title
  await page.click('#t-humif');
  const helpBtn = page.locator('button.help-btn[data-help="hum-runoff"]');
  assert.strictEqual(await helpBtn.evaluate((b) => b.parentElement.tagName === 'LABEL' && b.parentElement.getAttribute('for') === 'hum-runoff'), true, 'hum-runoff help button outside label');
  await helpBtn.click();
  assert.strictEqual((await page.textContent('#help-title')).trim().endsWith('?'), false, 'help title includes button glyph');
  await page.click('[data-action="help-close"]');

  // Standard header logo height (32px) and zero inline styles on Chart.js canvases
  assert.strictEqual(Math.round(await page.locator('.logo-img:visible').evaluate((img) => img.getBoundingClientRect().height)), 32, 'header logo is not 32px tall');
  await page.click('#t-sup');
  await page.locator('#ch-sup-plan').hover();
  assert.strictEqual(await page.locator('canvas[style]').count(), 0, 'Chart.js wrote inline styles on canvas');

  // Zero console errors and zero external requests
  assert.deepStrictEqual(errors, [], 'console/page errors: ' + errors.join(' | '));
  assert.deepStrictEqual(external, [], 'external requests: ' + external.join(' | '));

  await browser.close();
  console.log('E2E PASSED (11 tabs, 17 live Chart.js views, compliance, sheet, QR, export, help, advanced, FR/AR, zero errors/external requests)');
})().catch((e) => { console.error('E2E FAILED:', e); process.exit(1); });
