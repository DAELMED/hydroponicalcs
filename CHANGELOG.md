# Changelog

All notable changes to Hydroponicalcs by DAELMED® are documented here.

## [1.1.0] - 2026-12-23

### Added
- **Thème & préférences** : bascule Jour / Nuit / Auto (`prefers-color-scheme`), mémorisation locale, état URL (`lang`, `tab`, `unit`, `theme`) et lien de partage encodant les valeurs saisies (`s`).
- **Maroc** : préréglage 220 V / 0,90 MAD/kWh (tarif ONEE ajustable) / système EU.
- **Scénarios locaux** : emplacements A/B/C avec enregistrement, chargement et renommage ; option pour désactiver la sauvegarde auto et effacer toutes les données locales.
- **Export** : impression / PDF via la feuille de style dédiée.
- **Indicateurs visuels & graphiques** : jauge de charge du circuit (règle des 80 %) et de capacité du déshumidificateur ; graphiques de barres sans dépendance pour le coût journalier/mensuel/annuel, la comparaison des modèles A70–A320 vs la charge et le courant/calibre du circuit (étiquettes FR/AR).
- **Mobile** : onglets fixes, raccourcis, `inputmode="decimal"` pour le clavier numérique.
- **Identité visuelle DAELMED** : logo officiel `logowt.png` (mode sombre) / `logobk.png` (mode clair) depuis `daelmed.ma/storage/general/`, embarqué localement.
- **Déploiement cPanel / Apache** : `.htaccess` fourni (en-têtes de sécurité CSP, `frame-ancestors`, cache, MIME types, protection des dotfiles).

### Fixed
- Contraste des boutons actifs (Jour/Nuit, langues, onglets, bouton Calculer) en modes sombre et clair : **Lighthouse 100/100/100** en FR/AR × sombre/clair.
- Le thème choisi est désormais synchronisé avec l'URL (rechargement et partage fidèles).
- Compatibilité CSP stricte (`style-src 'self'`) : largeurs et repères des barres gérés par classes CSS quantifiées, sans aucun style en ligne.
- Manifeste PWA : correction des caractères mojibake dans `name` et `description`.

[1.1.0]: https://github.com/DAELMED/hydroponicalcs/releases/tag/v1.1.0

## [1.0.0] - 2026-12-22

### Fixed (calculator correctness)
- **CO₂**: unified propane energy constant to **21,548 BTU/lb** (removed the 22,000 BTU/lb code path that produced 55 h instead of 54 h for 100 lb @ 40,000 BTU/h).
- **Réservoir / Volume**: EU mode now shows correct `cm` labels and `cm³ ÷ 1000 = L` formula (no more inch formula under metric inputs).
- **Luminaire**: coverage is always reported in **ft² / pi²** because the rule is 30/50 W per ft²; metric inputs are converted to ft² (prevents the m² mislabel).
- **Circuit**: breaker recommendation uses **standard IEC/NFPA ratings** (6,10,16,20,25,32… A) via the 80% continuous-load rule (no non-standard 14/18/28 A values).
- **Ventilation / Superficie / BTU / Électricité**: all calculators recalculate live on input and on US↔EU or FR↔AR switch.

### Added
- Pure, tested calculation core: `assets/calculators.js` (Node + browser UMD) with `tests/calculators.test.js`.
- Static quality gate: `scripts/check_static.js` (ids, labels, i18n parity, CSP, no inline handlers/styles, no secrets patterns).
- CI workflow (`.github/workflows/ci.yml`) running unit tests + static checks.
- PWA basics: `manifest.webmanifest`, `sw.js`, offline cache, install icons.
- Local self-hosted fonts (no Google Fonts requests) and strict CSP.
- Input validation with localized FR/AR error messages; safe handling of zero/negative/overflow.
- "Copy result" on every calculator and 3 quick presets (small/medium/large grow room).
- Dehumidifier model recommendation (smallest sufficient model highlighted).
- Repo governance: `SECURITY.md`, `CONTRIBUTING.md`, issue templates, PR template, `_headers`, `.gitattributes`.

### Changed
- Refactored from a single 96468-byte page into `index.html` + `assets/styles.css` + `assets/calculators.js` + `assets/app.js`.
- Accessibility: semantic landmarks, labeled controls, tablist/tabpanel keyboard nav, focus-visible, skip link, contrast fixes, Lighthouse 100/100/100.
- SEO: canonical/hreflang, JSON-LD, OG/Twitter, `robots.txt`, `sitemap.xml`.

[1.0.0]: https://github.com/DAELMED/hydroponicalcs/releases/tag/v1.0.0
