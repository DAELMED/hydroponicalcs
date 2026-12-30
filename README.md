# Hydroponicalcs by DAELMED®

[![CI](https://github.com/DAELMED/hydroponicalcs/actions/workflows/ci.yml/badge.svg)](https://github.com/DAELMED/hydroponicalcs/actions/workflows/ci.yml)
[![Deploy](https://github.com/DAELMED/hydroponicalcs/actions/workflows/deploy.yml/badge.svg)](https://github.com/DAELMED/hydroponicalcs/actions/workflows/deploy.yml)

`v1.3.3` · `Vanilla HTML/CSS/JS` · `Zéro CDN / build` · `Chart.js local (MIT)` · `FR / AR (RTL)` · `PWA hors-ligne` · `Lighthouse 100/100/100`

**Production :** https://app.daelmed.ma/ · **Aperçu :** https://daelmed.github.io/hydroponicalcs/

[Français](#français) · [العربية](#العربية) · [Changelog](CHANGELOG.md) · [Contribuer](CONTRIBUTING.md) · [Sécurité](SECURITY.md)

### Aperçu de l'interface v1.3.3

| Tableau de bord · sombre (FR) | Interface arabe RTL (AR) |
| :---: | :---: |
| ![Tableau de bord sombre FR](docs/screenshots/desktop-fr-dark.png) | ![Interface arabe RTL](docs/screenshots/desktop-ar-dark.png) |

| Mode clair (FR) | Mobile (AR) |
| :---: | :---: |
| ![Mode clair FR](docs/screenshots/desktop-fr-light.png) | ![Mobile arabe](docs/screenshots/mobile-ar-dark.png) |

| Graphiques interactifs · circuit (FR) | Plan coté & répartition (AR) |
| :---: | :---: |
| ![Graphiques circuit FR](docs/screenshots/desktop-fr-charts.png) | ![Graphiques salle AR](docs/screenshots/desktop-ar-charts.png) |

---

## Français

**Hydroponicalcs** est une suite de **9 calculateurs d'ingénierie** pour le dimensionnement d'une serre hydroponique / indoor, éditée par **DAELMED SARL** (Maroc 🇲🇦). L'application est **100 % statique** : aucun framework, aucun build, aucun backend, aucun cookie ni traceur. Elle fonctionne hors-ligne après le premier chargement (PWA) et stocke les préférences uniquement sur l'appareil de l'utilisateur.

### Démarrage rapide

```bash
git clone https://github.com/DAELMED/hydroponicalcs.git
cd hydroponicalcs
python -m http.server 8000
# http://localhost:8000/?lang=fr
# http://localhost:8000/?lang=ar&tab=elec&unit=eu&theme=light
```

Paramètres d'URL pris en charge : `lang` (`fr`/`ar`), `tab` (`wt`, `co2`, `humif`, `air`, `sup`, `lum`, `elec`, `circuit`, `watts`, `check`, `sheet`), `unit` (`us`/`eu`), `theme` (`dark`/`light`/`auto`) et `s` (valeurs encodées d'un lien partagé).

### Les 9 calculateurs

| # | Calculateur | Formule / constante | Sortie |
|---|---|---|---|
| 1 | Volume de Réservoir | US : `L×l×h (po³) ÷ 231 = gal` · EU : `L×l×h (cm³) ÷ 1000 = L` · `1 gal = 3,785411784 L` | Volume + estimation plantes (0,5 / 1,5 / 2,5 gal) |
| 2 | CO₂ | `Heures = (lbs × 21 548 BTU/lb) ÷ BTU/h` | Heures, jours, kBTU |
| 3 | Déshumidificateur | `pintes = (Eau×plantes×1,75975) × (1-runoff) × (1-HVAC) × sweat` | pintes/j + modèle recommandé (A70…A320) |
| 4 | Ventilation CFM | US : `CFM = Volume(ft³) ÷ 5 min` · EU : `m³/h = (Volume(m³)/5)×60` (+25 % gaine, +50 % filtre) | CFM / m³/h |
| 5 | Surface Salle | `Aire = L×l`, `Volume = L×l×h`, `Murs+sol = 2(L+l)h + L×l` | m²/pi², m³/pi³ |
| 6 | Couverture Luminaire | `30 W/pi²` minimum, `50 W/pi²` optimal (entrées po/pi/m converties en pi²) | nb luminaires 315–1000 W |
| 7 | Coût Électricité | `kWh = W×h×j×n ÷ 1000` · `Coût = kWh × tarif` (0,0901 MAD/kWh par défaut · préréglage Maroc 0,90 MAD/kWh) | jour / mois / an + graphique |
| 8 | Capacité Circuit | `A = W/V` · `min = ceil(A×1,25)` (règle 80 %) · calibre = taille standard IEC/NFPA suivante | disjoncteur + jauge de charge |
| 9 | Watts → BTU/h | `BTU/h = W × 3,412141633` · `tonne = BTU ÷ 12 000` · `A/C = 125 %` | BTU, kW, kJ/h, tonnes |

### Fonctionnalités clés

- **Bilingue & bidi** : FR/AR avec RTL complet, **système EU par défaut** (cm, m, L, m³/h, m², W/m², kg, kW, MJ, kJ/h), bascule US/EU complète (valeurs, libellés, résultats, graphiques, conformité et Fiche Projet), calcul en direct et validation des entrées traduite. Les formules du moteur (`assets/calculators.js`) restent en unités impériales ; les conversions s'appliquent uniquement à la frontière UI.
- **Expérience utilisateur** : thème Jour/Nuit/Auto (`prefers-color-scheme`) mémorisé, état synchronisé dans l'URL, lien de partage incluant les valeurs saisies (`s`), copie du résultat, 3 gabarits rapides, préréglage **Maroc** (220 V / tarif ONEE ajustable / EU).
- **Productivité** : 3 scénarios locaux A/B/C (enregistrer / charger / renommer), sauvegarde auto désactivable, effacement complet des données locales, impression / PDF.
- **Graphiques interactifs (v1.3.3)** : **17 vues Chart.js 4.5.1** embarquées localement (`assets/vendor/chart.umd.js`, licence MIT) couvrant les 11 onglets — courbes, jauges, plan coté, grille de lampes et matrices de conformité, mises à jour en direct à chaque saisie, avec lecture au survol/toucher/clavier, nombres isolés en RTL, thèmes clair/sombre et impression A4. Chargés après le premier affichage pour préserver la réactivité, sans aucun appel CDN.
- **Interface « tableau d'instruments » (v1.2)** : palette graphite & cuivre (vert réservé aux états « Conforme »), bandeau de lecture live du projet (réservoir / disjoncteur / ventilation / conformité), onglets regroupés en 3 familles, pastilles de statut et mini-jauges sur chaque résultat, tiroir repliable pour les outils secondaires, en-tête compact au défilement, typographie arabe ajustée, animations `prefers-reduced-motion`, et **fiche A4 imprimable** avec en-tête DAELMED et zone de validation.
- **Mobile & accessibilité** : onglets fixes avec défilement `scroll-snap`, `inputmode="decimal"`, contrastes conformes, **Lighthouse ≥ 95 Performance et 100/100/100** (Accessibilité / Bonnes pratiques / SEO) sur FR/AR × sombre/clair.
- **Version 1.2** : **Fiche Projet** imprimable/copiable réunissant les 9 calculateurs, **contrôles de conformité** (IEC 60364-5-52, NFPA 70 210.20(A), ONEE, DAELMED A70–A320), export/import **JSON/CSV**, **QR code** local pour le lien de partage, **paramètres avancés** (constantes ajustables + réinitialisation), **calculs inverses** (budget → lampes, disjoncteur → watts), aide contextuelle « ? », FAQ et lien de conseil/devis vers `https://daelmed.ma/`.
- **Confidentialité** : aucun cookie, aucune donnée envoyée à un serveur ; tout reste dans `localStorage` de l'appareil.

### Architecture

```text
hydroponicalcs/
├── index.html                      # markup + i18n + CSP <meta>
├── manifest.webmanifest            # PWA
├── sw.js                           # service worker (cache versionné)
├── .htaccess                       # en-têtes Apache/cPanel (déploiement cPanel)
├── _headers                        # référence des en-têtes (Netlify/Cloudflare Pages)
├── robots.txt · sitemap.xml
├── assets/
│   ├── calculators.js              # noyau de calcul pur + SCHEMA + conformité + fiche projet (UMD)
│   ├── qr.js                       # encodeur QR modèle 2 sans dépendance + SVG CSP-safe
│   ├── vendor/chart.umd.js         # Chart.js 4.5.1 (MIT) servi localement, zéro CDN
│   ├── vendor/CHARTJS-LICENSE.md   # licence MIT de Chart.js
│   ├── charts.js                   # 17 vues interactives pilotées par les résultats
│   ├── app.js                      # UI, i18n, thème, URL, scénarios, export/import
│   ├── styles.css                  # thèmes jour/nuit, responsive, impression, jauges CSP-safe
│   ├── logo-wt.png / logo-bk.png   # logo DAELMED officiel (mode sombre / clair)
│   ├── favicon.png · og-image.png
│   ├── fonts/                      # polices woff2 auto-hébergées
│   └── icons/                      # icônes PWA 192 / 512
├── tests/{calculators,qr,property}.test.js  # tests unitaires, QR & property-based (node:test)
├── scripts/
│   ├── check_static.js             # garde-fous : ids, i18n, CSP, assets, version
│   ├── serve.js · e2e.js           # serveur local + smoke test Playwright
│   └── lighthouse-budget.js        # budget 100/100/100 FR/AR × sombre/clair
└── .github/workflows/{ci,deploy,release}.yml
```

Séparation stricte : `assets/calculators.js` est la **source de vérité** des formules (testée en Node), `assets/app.js` ne fait que brancher l'UI. Tout style dynamique passe par des classes CSS quantifiées (`.w-*`, `.m-*`) afin de respecter `style-src 'self'` sans `unsafe-inline`.

### Qualité & vérification

```bash
node --test tests/*.test.js             # 23 tests (calculs, QR, propriétés)
node scripts/check_static.js            # 34 fichiers requis, 206 ids, 0 anomalie
node --check assets/app.js && node --check assets/calculators.js && node --check assets/qr.js && node --check assets/charts.js
```

La CI (`test`) bloque toute fusion si un test échoue ; `main` est protégée (pas de force-push, check `test` obligatoire).

### Déploiement

**GitHub Pages** : chaque push sur `main` déclenche `deploy.yml` (aperçu : `https://daelmed.github.io/hydroponicalcs/`). **Release** : un tag `v*` (ou `release.yml` manuel) génère et publie automatiquement `hydroponicalcs-vX.Y.Z-cpanel.zip`.

**cPanel / `app.daelmed.ma` (sous-domaine LiteSpeed)** :
1. Vérifier dans `cPanel ← Subdomains` que le **Document Root** du sous-domaine est un dossier dédié, puis déployer le contenu du zip directement dans ce dossier (pas dans `public_html/` parent, pas dans un sous-dossier supplémentaire).
2. **Droits obligatoires** : fichiers `644`, dossiers `755`, propriétaire = utilisateur cPanel (`File Manager ← Change Permissions`). Des fichiers en `600` produisent un **403 Forbidden** sur `styles.css`, `app.js` et les images alors que `index.html` s'ouvre.
3. Activer **Show Hidden Files** pour voir `.htaccess` : il applique les en-têtes de sécurité et le cache. Il **ne contient volontairement aucune règle `mod_rewrite` ni `RewriteOptions InheritNone`** — sur les sous-domaines cPanel/LiteSpeed, cette directive a provoqué des **500 Internal Server Error** sur tous les chemins. En cas de 500 persistant, renommer temporairement `.htaccess` en `.htaccess.bak` et consulter `cPanel ← Metrics ← Error Log`.
4. `frame-ancestors 'none'` ne peut pas être appliqué via `<meta>` : il nécessite le `.htaccess` côté serveur (le CSP de base reste actif via `<meta>`).
5. Incrémenter `CACHE` dans `sw.js` à chaque release, puis `Ctrl+Shift+R` une fois.

> ⚠️ Les résultats sont des **estimations d'ingénierie**. Toute installation électrique ou gaz doit être validée par un professionnel agréé.

---

## العربية

### معاينة الواجهة (الإصدار 1.3.3)

| لوحة التحكم · الوضع الداكن (FR) | الواجهة العربية RTL |
| :---: | :---: |
| ![الوضع الداكن FR](docs/screenshots/desktop-fr-dark.png) | ![الواجهة العربية RTL](docs/screenshots/desktop-ar-dark.png) |

| الوضع الفاتح (FR) | الهاتف (AR) |
| :---: | :---: |
| ![الوضع الفاتح FR](docs/screenshots/desktop-fr-light.png) | ![الهاتف بالعربية](docs/screenshots/mobile-ar-dark.png) |

| الرسوم التفاعلية · الدائرة (FR) | مخطط الغرفة والتوزيع (AR) |
| :---: | :---: |
| ![رسوم الدائرة FR](docs/screenshots/desktop-fr-charts.png) | ![رسوم الغرفة AR](docs/screenshots/desktop-ar-charts.png) |

**هيدروبونيكالكس DAELMED®** مجموعة من **9 حاسبات هندسية** لتصميم وتحديد أبعاد غرفة زراعة مائية (Hydroponics / Indoor)، من إنتاج **شركة دالميد ذ.م.م — المغرب 🇲🇦**. التطبيق **ثابت بالكامل**: بلا بناء أو خادم أو ملفات تتبع أو cookies؛ مكتبة الرسوم Chart.js مضمّنة محلياً بترخيص MIT دون أي CDN. يعمل دون اتصال بعد أول تحميل (PWA)، وتبقى التفضيلات محفوظة محلياً على جهاز المستخدم فقط.

### التشغيل السريع

```bash
git clone https://github.com/DAELMED/hydroponicalcs.git
cd hydroponicalcs
python -m http.server 8000
# http://localhost:8000/?lang=ar
# http://localhost:8000/?lang=fr&tab=elec&unit=eu&theme=light
```

معاملات الرابط المدعومة: `lang` (`fr`/`ar`)، `tab` (`wt`, `co2`, `humif`, `air`, `sup`, `lum`, `elec`, `circuit`, `watts`, `check`, `sheet`)، `unit` (`us`/`eu`)، `theme` (`dark`/`light`/`auto`)، و`s` (القيم المشفّرة لرابط المشاركة).

### الحاسبات التسع

| # | الحاسبة | الصيغة / الثابت | المخرج |
|---|---|---|---|
| 1 | حجم الخزان | US: `ط×ع×ر (بوصة³) ÷ 231 = غالون` · EU: `سم³ ÷ 1000 = لتر` · `1 غالون = 3.785411784 لتر` | الحجم + تقدير النباتات |
| 2 | CO₂ | `الساعات = (lb × 21548 BTU/lb) ÷ BTU/h` | ساعات، أيام، kBTU |
| 3 | مزيل الرطوبة | `باينت = (ماء×نباتات×1.75975) × (1-runoff) × (1-HVAC) × sweat` | باينت/يوم + الطراز الموصى به |
| 4 | التهوية | US: `CFM = قدم³ ÷ 5` · EU: `m³/h = (m³/5)×60` (+25% قناة، +50% فلتر) | CFM / m³/h |
| 5 | مساحة الغرفة | `المساحة = الطول×العرض`، `الحجم = الطول×العرض×الارتفاع` | m²/ft², m³/ft³ |
| 6 | تغطية الإضاءة | `30 W/ft²` أدنى، `50 W/ft²` أمثل (يُحوَّل المتر إلى قدم²) | عدد المصابيح 315–1000W |
| 7 | تكلفة الكهرباء | `kWh = W×h×j×n ÷ 1000` · `التكلفة = kWh × التعرفة` (0.0901 درهم/kWh افتراضياً · إعداد المغرب 0.90 درهم) | يوم/شهر/سنة + رسم بياني |
| 8 | سعة الدائرة | `A = W/V` · `الأدنى = ceil(A×1.25)` (قاعدة 80%) · قاطع قياسي IEC/NFPA | القاطع الموصى به + مؤشر الحمل |
| 9 | واط → BTU | `BTU/h = W × 3.412141633` · `طن تبريد = BTU ÷ 12000` · `مكيّف = 125%` | BTU, kW, kJ/h, أطنان |

### أبرز المزايا

- **ثنائية اللغة واتجاه RTL** كامل: فرنسية/عربية، US/EU، حساب فوري، وتحقق من المدخلات بلغة المستخدم.
- **تجربة استخدام**: وضع نهار/ليل/تلقائي محفوظ، مزامنة الحالة مع الرابط، مشاركة رابط تتضمن القيم المدخلة، نسخ النتيجة، 3 قوالب سريعة، وإعداد **المغرب** (220 فولت / تعرفة ONEE قابلة للتعديل / EU).
- **الإنتاجية**: 3 سيناريوهات محلية A/B/C (حفظ/استرجاع/إعادة تسمية)، إيقاف الحفظ التلقائي، مسح البيانات المحلية، وطباعة / PDF.
- **رسوم بيانية تفاعلية (1.3.3)**: **17 عرضاً بـ Chart.js 4.5.1** مضمّنة محلياً (`assets/vendor/chart.umd.js`، ترخيص MIT) تغطي التبويبات الـ 11 — منحنيات ومقاييس ومخطط بأبعاد وشبكة مصابيح ومصفوفات توافق، تتحدث فورياً مع كل إدخال، مع قراءة بالتمرير أو اللمس أو لوحة المفاتيح وعزل الأرقام في RTL والوضعين الفاتح/الداكن وطباعة A4. تُحمّل بعد أول عرض للحفاظ على سرعة الواجهة، بلا أي طلب إلى CDN.
- **واجهة « لوحة أدوات » (1.2)**: لوحة ألوان غرافيت ونحاس (الأخضر محجوز لحالة « مطابق »)، شريط قراءة حيّة للمشروع (الخزان / القاطع / التهوية / التوافق)، تبويبات مجمّعة في 3 مجموعات، شارات حالة ومقاييس مصغّرة لكل نتيجة، درج قابل للطي للأدوات الثانوية، ترويسة مدمجة عند التمرير، خط عربي محسّن، احترام `prefers-reduced-motion`، و**ورقة طباعة A4** بترويسة DAELMED ومنطقة اعتماد.
- **الهاتف والإتاحة**: تبويبات ثابتة بتمرير `scroll-snap`، لوحة أرقام `inputmode="decimal"`، تباين مطابق، و**Lighthouse ≥ 95 أداء و100/100/100** (إتاحة / أفضل ممارسات / SEO) عبر FR/AR × داكن/فاتح.
- **الإصدار 1.2**: **ملف المشروع** جاهز للطباعة والنسخ يجمع الحاسبات التسع، **فحوصات التوافق** (IEC 60364-5-52، NFPA 70 210.20(A)، ONEE، DAELMED A70–A320)، تصدير/استيراد **JSON/CSV**، **رمز QR محلي** لرابط المشاركة، **إعدادات متقدمة** (ثوابت قابلة للتعديل + استعادة القيم)، **حسابات عكسية** (الميزانية ← المصابيح، القاطع ← القدرة)، مساعدة سياقية «؟»، أسئلة شائعة ورابط استشارة/عرض سعر عبر `https://daelmed.ma/`.
- **الخصوصية**: بلا cookies ولا إرسال بيانات لأي خادم؛ كل شيء داخل `localStorage` على جهاز المستخدم.

### البنية

```text
hydroponicalcs/
├── index.html                      # البنية + الترجمة + CSP
├── manifest.webmanifest            # PWA
├── sw.js                           # عامل الخدمة (نسخة كاش مُرقّمة)
├── .htaccess                       # ترويسات Apache/cPanel
├── _headers                        # مرجع الترويسات لـ Netlify/Cloudflare Pages
├── robots.txt · sitemap.xml
├── assets/
│   ├── calculators.js              # نواة الحساب + SCHEMA + التوافق + ملف المشروع (UMD)
│   ├── qr.js                       # مُشفّر QR نموذج 2 بلا مكتبات + SVG متوافق مع CSP
│   ├── vendor/chart.umd.js         # Chart.js 4.5.1 (MIT) محلياً بلا CDN
│   ├── vendor/CHARTJS-LICENSE.md   # ترخيص MIT لـ Chart.js
│   ├── charts.js                   # 17 عرضاً تفاعلياً تغذّى من نتائج الحاسبات
│   ├── app.js                      # الواجهة، الترجمة، الثيم، الرابط، السيناريوهات، التصدير
│   ├── styles.css                  # الثيمات، التجاوب، الطباعة، المقاييس المتوافقة مع CSP
│   ├── logo-wt.png / logo-bk.png   # شعار DAELMED الرسمي (الوضع الداكن / الفاتح)
│   ├── favicon.png · og-image.png
│   ├── fonts/                      # خطوط woff2 محلية
│   └── icons/                      # أيقونات PWA 192 / 512
├── tests/{calculators,qr,property}.test.js  # اختبارات الوحدة وQR والخصائص (node:test)
├── scripts/
│   ├── check_static.js             # فحص المعرّفات/الترجمة/CSP/الملفات/الإصدار
│   ├── serve.js · e2e.js           # خادم محلي + اختبار Playwright
│   └── lighthouse-budget.js        # حدّ 100/100/100 لـ FR/AR × داكن/فاتح
└── .github/workflows/{ci,deploy,release}.yml
```

فصل صارم: `assets/calculators.js` هو **المرجع الوحيد للصيغ** (مُختبر في Node)، و`assets/app.js` يربط الواجهة فقط. كل تنسيق ديناميكي يتم عبر أصناف CSS كمّية (`.w-*`، `.m-*`) لاحترام `style-src 'self'` دون `unsafe-inline`.

### الفحص والجودة

```bash
node --test tests/*.test.js             # 23 اختباراً (حسابات، QR، خصائص)
node scripts/check_static.js            # 34 ملفاً مطلوباً، 206 معرّفاً، 0 مشكلة
node --check assets/app.js && node --check assets/calculators.js && node --check assets/qr.js && node --check assets/charts.js
```

فحص `test` في CI يمنع الدمج عند أي فشل، والفرع `main` محمي (لا force-push، إجبار فحص `test`).

### النشر

**GitHub Pages**: كل دفع إلى `main` يشغّل `deploy.yml` (معاينة: `https://daelmed.github.io/hydroponicalcs/`). **الإصدار**: وسم `v*` (أو تشغيل `release.yml` يدوياً) يُنشئ ويُنشر تلقائياً حزمة `hydroponicalcs-vX.Y.Z-cpanel.zip`.

**cPanel / `app.daelmed.ma` (نطاق فرعي LiteSpeed)**:
1. تحقق في `cPanel ← Subdomains` من أن **Document Root** للنطاق الفرعي مجلد مستقل، ثم ارفع محتويات الحزمة مباشرة داخله (لا داخل `public_html/` الأب ولا داخل مجلد إضافي).
2. **الصلاحيات إلزامية**: الملفات `644` والمجلدات `755` بمالك مستخدم cPanel (`File Manager ← Change Permissions`). الصلاحيات `600` تُنتج **403 Forbidden** على `styles.css` و`app.js` والصور بينما يفتح `index.html` فقط.
3. فعّل **Show Hidden Files** لرؤية `.htaccess`؛ يطبّق ترويسات الأمان والتخزين المؤقت. وهو **لا يحتوي عمداً على أي `mod_rewrite` ولا `RewriteOptions InheritNone`**، لأن هذا الخيار تسبب في **500 Internal Server Error** على جميع المسارات في استضافة cPanel/LiteSpeed. عند استمرار 500، أعد تسمية `.htaccess` مؤقتاً إلى `.htaccess.bak` وراجع `cPanel ← Metrics ← Error Log`.
4. لا يمكن تفعيل `frame-ancestors 'none'` عبر `<meta>`؛ يحتاج `.htaccess` على الخادم (CSP الأساسي يبقى فعّالاً عبر `<meta>`).
5. عند كل إصدار ارفع `CACHE` في `sw.js` ثم اعمل `Ctrl+Shift+R` مرة واحدة.

> ⚠️ النتائج **تقديرات هندسية**؛ يجب مراجعة أي تركيب كهربائي أو غازي من قِبل تقني معتمد.

---

## Contributing / Security / License
[CONTRIBUTING.md](CONTRIBUTING.md) · [SECURITY.md](SECURITY.md) · [CHANGELOG.md](CHANGELOG.md) · [LICENSE](LICENSE)

© 2026 DAELMED SARL — Morocco. All rights reserved.
