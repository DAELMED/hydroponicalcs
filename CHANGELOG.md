# Changelog

All notable changes to Hydroponicalcs by DAELMED® are documented here.

## [1.3.3] - 2026-12-30

### Fixed
- **Unités EU sur tous les champs et résultats** : en mode EU (défaut), plus aucune unité impériale figée dans les 11 onglets, FR et AR — réservoir (`L`, `m³`, `cm³`, `1,9 / 5,7 / 9,5 L` par plante), CO₂ (`kg`, `kW`, `MJ`), déshumidificateur (`L/j`, modèles A70 → A320 en L/j), ventilation (`m³/h`, `m³`), surface salle (`m²`, `m³`), luminaires (`m²`, `323 / 538 W/m²`), Watts → chaleur (`kW`, `kJ/h`), contrôles de conformité (`5,7 L/plante`, `323/538 W/m²`), Fiche Projet, aide contextuelle, FAQ et les 17 graphiques Chart.js.
- **Bascule US ↔ EU complète** : les valeurs par défaut EU sont converties lors d'un chargement `?unit=us`, les liens de partage compacts v2 appliquent désormais tous les champs, et les convertisseurs de dimensions, propane, générateur, climatisation et densité lumineuse suivent le système actif.
- **Libellés arabes** : les unités issues du moteur (`pi²`, `pi³`, `po³`, `gal`, `pt/j`, `BTU/h`) sont traduites à l'affichage en FR/AR et en US/EU.

### Changed
- Version synchronisée dans `#app-version`, `sw.js` (`VERSION = 1.3.3`, cache `hydroponicalcs-1.3.3-v11`), fenêtre « Nouveautés » (`WHATSNEW_I18N` / `WHATSNEW_KEY`) et `README.md`. `assets/calculators.js` reste intact (23 tests conservés) : seules les conversions et les libellés à la frontière UI ont changé.

[1.3.3]: https://github.com/DAELMED/hydroponicalcs/releases/tag/v1.3.3

## [1.3.2] - 2026-12-29

### Changed
- **Système européen par défaut** : cm, m, m²/m³, litres, m³/h et 220 V ; les valeurs initiales, le sélecteur de la table lumineuse, les libellés, les descriptions et la tension par défaut sont cohérents avec le mode EU dès le premier affichage (FR et AR).
- **Logo** : réduit aux dimensions web standard 158 × 32 px dans l'en-tête et 168 × 34 px sur la Fiche Projet (ratio d'origine 242 × 49 préservé).

### Fixed
- **Unités synchronisées avec les réglages** : le passage US ↔ EU convertit les dimensions saisies (réservoir, salle, table lumineuse), met à jour les libellés/descriptions et recalcule l'ensemble des onglets, contrôles de conformité, graphiques et Fiche Projet ; la réinitialisation d'une section respecte le système actif.
- **CSP `style-src 'self'`** : suppression des écritures de styles en ligne par Chart.js sur les `<canvas>` (plus aucun attribut `style` après rendu, survol ou redimensionnement) ; correction de la clé d'options du plugin de dessin `hcDraw` qui empêchait le plan coté, la grille de lampes et les annotations de se peindre.
- **Aide contextuelle** : bouton « ? » (`data-help="hum-runoff"` etc.) intégré dans son `<label>` avec `aria-controls`, titre de popover sans le glyphe « ? », et `aria-label` FR/AR correct.
- Version synchronisée dans `#app-version`, `sw.js` (`VERSION = 1.3.2`, cache `hydroponicalcs-1.3.2-v10`), fenêtre « Nouveautés » et `CHANGELOG.md`. Aucune formule de calcul modifiée : `assets/calculators.js` reste intact (23 tests conservés).

[1.3.2]: https://github.com/DAELMED/hydroponicalcs/releases/tag/v1.3.2

## [1.3.1] - 2026-12-28

### Added
- **Graphiques interactifs sur les 11 calculateurs** : 17 vues Chart.js 4.5.1 embarquées localement (`assets/vendor/chart.umd.js`, licence MIT dans `assets/vendor/CHARTJS-LICENSE.md`) et pilotées par `assets/charts.js` — capacité du réservoir, autonomie CO₂, échelle A70–A320, jauge et pertes de pression de ventilation, plan coté et répartition sol/murs, lampes 30/50 W/pi² et grille de distribution, projection 12 mois, charge 80 % et calibres IEC/NFPA, équivalence Watts→BTU + marge A/C 125 %, score de conformité et matrice des contrôles, synthèse et courbe de coût de la Fiche Projet.
- **Mises à jour en direct** : chaque saisie, changement FR/AR, US/EU, thème clair/sombre ou paramètre avancé rafraîchit les graphiques visibles ; lecture détaillée au survol, au toucher et au clavier, nombres isolés en RTL en arabe, impression A4 et `prefers-reduced-motion` respectés.
- **Interactions** : clic sur un calibre de disjoncteur → calcul inverse, sur un modèle A70–A320 → mise en évidence de la recommandation, sur un contrôle → accès direct au contrôle correspondant, sur le plan de la salle → focus du champ suivant.

### Changed
- Version affichée dans le pied de page, fenêtre « Nouveautés », `sw.js` (`VERSION = 1.3.1`, cache `hydroponicalcs-1.3.1-v9`) et `CHANGELOG.md` synchronisées ; les deux scripts Chart.js sont chargés après le premier affichage puis précachés pour le mode hors-ligne (Lighthouse ≥ 95 sur les 4 variantes FR/AR × clair/sombre).
- Les anciennes barres CSS quantifiées des 3 graphiques (déshumidificateur, électricité, circuit) sont remplacées par les vues Chart.js ; les classes `.w-*` restent utilisées par les mini-jauges CSP-safe.
- README et FAQ mis à jour (bibliothèque 100 % locale, aucun appel CDN, CSP `style-src 'self'` préservée).

### Fixed
- Aucune formule de calcul modifiée : `assets/calculators.js` reste identique à v1.2.0 (23 tests unitaires et property-based conservés).

[1.3.1]: https://github.com/DAELMED/hydroponicalcs/releases/tag/v1.3.1

## [1.2.0] - 2026-12-25

### Added
- **Fiche Projet unifiée** : une page imprimable/copiable aux couleurs DAELMED réunissant les 9 calculateurs et le bilan de conformité (`HC.buildProjectSheet`).
- **Contrôles de conformité** : vérification automatique de la charge de circuit (80 %), du renouvellement d'air, du déshumidificateur, du réservoir, de la densité lumineuse, de l'A/C (125 %) et de la tarif (références IEC 60364-5-52, NFPA 70 210.20(A), ONEE Maroc, DAELMED A70–A320).
- **Partage & sauvegarde** : export/import de scénario en JSON et CSV, QR code généré localement sans dépendance (`assets/qr.js`, modèle 2, UTF-8, ECC L/M, SVG conforme CSP).
- **Paramètres avancés** : ajustement des constantes (30/50 W/pi², 5 min, 1,75975 pt/L, 21 548 BTU/lb, facteur 1,25) avec réinitialisation et propagation à tous les calculs, contrôles et exports.
- **Calculs inverses** : Budget → nombre de lampes et Disjoncteur → puissance admissible.
- **Aide & accompagnement** : boutons d'aide contextuelle « ? » (FR/AR), fenêtre « Nouveautés », FAQ intégrée et lien de conseil/devis vers `https://daelmed.ma/`.
- **Interface « tableau d'instruments »** : palette graphite/cuivre (vert réservé aux états Conforme), bandeau de lecture live (`Réservoir / Disjoncteur / Ventilation / Conformité`), onglets regroupés en 3 familles, pastilles de statut et mini-jauges CSP-safe sur les résultats, tiroir repliable pour les outils secondaires, en-tête compact au défilement, typographie arabe retravaillée, `prefers-reduced-motion`, feuille d'impression A4 avec en-tête et zone de validation, et captures d'écran `docs/screenshots/`.
- **Qualité** : schéma de validation partagé (`SCHEMA`, `FIELD_LABELS`), tests property-based (23 tests au total), smoke test Playwright et budget Lighthouse (Performance ≥ 95, Accessibilité/Bonnes pratiques/SEO 100 ; FR/AR × sombre/clair) intégrés dans la check `test` de la CI.

### Changed
- Logo officiel DAELMED embarqué localement (`assets/logo-wt.png`, `assets/logo-bk.png`), suppression de l'ancien `assets/logo.jpg`, régénération de `assets/og-image.png` et synchronisation de `theme-color` / `manifest.webmanifest`.
- Version affichée dans le pied de page synchronisée avec `sw.js` et `CHANGELOG.md` (`1.2.0`), cache hors-ligne `hydroponicalcs-1.2.0-v7`.
- README FR/AR enrichi (aperçus visuels, fonctionnalités 1.2, procédure de déploiement cPanel/LiteSpeed corrigée).

### Fixed
- **cPanel / LiteSpeed** : suppression de `RewriteOptions InheritNone` et du bloc `mod_rewrite` inutile dans `.htaccess` (provoquait des `500 Internal Server Error` sur tous les chemins du sous-domaine) ; toutes les directives restent protégées par `<IfModule>`.
- **Déploiement** : les zips cPanel sont générés avec des permissions Unix `644` (fichiers) / `755` (dossiers) afin d'éviter les `403 Forbidden` sur les ressources statiques après extraction.

[1.2.0]: https://github.com/DAELMED/hydroponicalcs/releases/tag/v1.2.0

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
