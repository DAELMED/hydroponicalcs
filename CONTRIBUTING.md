# Contributing

Thank you for helping improve Hydroponicalcs by DAELMED®.

## Ground rules
- Keep the app **static and dependency-free** (vanilla HTML/CSS/JS). No runtime build step, no CDN scripts.
- Do not commit secrets, `.env` files, API keys, contracts, tenders, or personal data.
- Preserve DAELMED branding and the All Rights Reserved license unless explicitly authorized by DAELMED SARL.
- For calculator changes, update the **pure math** in `assets/calculators.js`, then the UI in `assets/app.js`/`index.html`, then the tests and README formula table.

## Local development
```bash
# from the repo root
python -m http.server 8765 --bind 127.0.0.1
# open http://127.0.0.1:8765/?lang=fr
```

## Required checks before opening a PR
```bash
node --test tests/calculators.test.js
node scripts/check_static.js
```
CI runs the same checks on every push/PR.

## Calculator change checklist
- [ ] Formula/constant is documented in `README.md` with source/rationale.
- [ ] Unit test added or updated in `tests/calculators.test.js` (happy path + edge case).
- [ ] FR and AR labels/messages updated (including `data-fr`/`data-ar` and JS i18n strings).
- [ ] Input validation (`min/max/step`, positive/percent) and error message handled.
- [ ] Manual browser check in FR/AR and US/EU.

## Reporting bugs
Open an issue with: calculator name, inputs, expected result, actual result, browser, screenshot.
