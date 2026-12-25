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

  // Advanced constants + reset
  await page.click('#advanced-panel summary');
  await page.fill('#adv-wmin', '40');
  await page.click('#t-sheet');
  assert.ok((await page.textContent('#sheet-grid')).includes('40 W/pi²'), 'advanced constant did not propagate to sheet');
  await page.click('[data-action="adv-reset"]');
  assert.strictEqual(await page.inputValue('#adv-wmin'), '30');

  // Arabic RTL + theme toggle
  await page.click('[data-action="lang"][data-lang="ar"]').catch(() => page.click('#btn-ar'));
  assert.strictEqual(await page.getAttribute('html', 'lang'), 'ar');
  assert.strictEqual(await page.getAttribute('html', 'dir'), 'rtl');
  await page.click('[data-action="theme"][data-theme="light"]').catch(() => {});
  assert.strictEqual(await page.locator('#t-check .tl').first().textContent(), 'فحص التوافق');

  // Zero console errors and zero external requests
  assert.deepStrictEqual(errors, [], 'console/page errors: ' + errors.join(' | '));
  assert.deepStrictEqual(external, [], 'external requests: ' + external.join(' | '));

  await browser.close();
  console.log('E2E PASSED (11 tabs, compliance, sheet, QR, export, help, advanced, FR/AR, zero errors/external requests)');
})().catch((e) => { console.error('E2E FAILED:', e); process.exit(1); });
