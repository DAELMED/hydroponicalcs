# Hydroponicalcs by DAELMED®

[Français](#français) | [العربية](#العربية)

[![CI](https://github.com/DAELMED/hydroponicalcs/actions/workflows/ci.yml/badge.svg)](https://github.com/DAELMED/hydroponicalcs/actions/workflows/ci.yml)
[![Deploy](https://github.com/DAELMED/hydroponicalcs/actions/workflows/deploy.yml/badge.svg)](https://github.com/DAELMED/hydroponicalcs/actions/workflows/deploy.yml)

Live: https://daelmed.github.io/hydroponicalcs/ · Production: https://app.daelmed.ma/

---

## Français

**Hydroponicalcs** est une application web statique (HTML/CSS/JavaScript pur, **sans dépendance, sans build, sans backend**) éditée par **DAELMED SARL** (Maroc 🇲🇦). Elle regroupe 9 calculateurs professionnels pour dimensionner une serre hydroponique / indoor.

| # | Calculateur | Formule / constante | Sortie |
|---|---|---|---|
| 1 | Volume de Réservoir | US: `L×l×h (po³) ÷ 231 = gal` · EU: `L×l×h (cm³) ÷ 1000 = L` · `1 gal = 3.785411784 L` | Volume + estimation plantes (0.5 / 1.5 / 2.5 gal) |
| 2 | CO₂ | `Heures = (lbs × 21 548 BTU/lb) ÷ BTU/h` | Heures, jours, kBTU |
| 3 | Déshumidificateur | `pintes = (Eau×plantes×1.75975) × (1-runoff) × (1-HVAC) × sweat` | pintes/j + modèle recommandé (A70..A320) |
| 4 | Ventilation CFM | US: `CFM = Volume(ft³) / 5 min` · EU: `m³/h = (Volume(m³)/5)×60` (+25% gaine, +50% filtre) | CFM/m³/h |
| 5 | Surface Salle | `Aire = L×l`, `Volume = L×l×h`, `Murs+sol = 2(L+l)h + L×l` | m²/pi², m³/pi³ |
| 6 | Couverture Luminaire | `30 W/ft²` minimum, `50 W/ft²` optimal (entrée po/pi/m convertie en ft²) | nb luminaires 315–1000W |
| 7 | Coût Électricité | `kWh = W×h×j×n / 1000` · `Coût = kWh × tarif` (défaut 0.0901 MAD/kWh) | jour / mois / an |
| 8 | Capacité Circuit | `A = W/V` · `min = ceil(A×1.25)` (règle 80%) · calibre = taille standard IEC/NFPA suivante | disjoncteur recommandé |
| 9 | Watts → BTU/h | `BTU/h = W × 3.412141633` · `tonne = BTU/12 000` · `A/C = 125%` | BTU, kW, kJ/h, tonnes |

**Fonctionnalités** : FR/AR (RTL) · US/EU · calcul en direct · validation des entrées (FR/AR) · thème Jour/Nuit/Auto mémorisé · état partageable par URL (lien avec valeurs encodées) · préréglage Maroc (220 V / tarif ONEE ajustable / EU) · 3 scénarios locaux A/B/C (enregistrer, charger, renommer) · désactivation de la sauvegarde auto et effacement des données locales · impression / PDF · jauges de charge (circuit 80 %, déshumidificateur) · graphiques de données (coût électricité, capacité vs charge des modèles, charge du circuit) · recommandation de modèle déshumidificateur · copie du résultat · 3 gabarits rapides · onglets fixes sur mobile + clavier numérique · PWA hors-ligne (service worker) · polices auto-hébergées · accessible (Lighthouse 100/100/100) · sans cookie/traceur.

### Structure

```text
hydroponicalcs/
├── index.html
├── manifest.webmanifest
├── sw.js
├── _headers                        # en-têtes sécurité (Netlify/Cloudflare Pages)
├── robots.txt  sitemap.xml  LICENSE
├── assets/
│   ├── styles.css
│   ├── calculators.js              # logique pure (testée, UMD)
│   ├── app.js                      # UI + i18n + validation
│   ├── fonts/                      # polices auto-hébergées (woff2)
│   ├── icons/                      # PWA icons
│   └── logo.jpg favicon.png og-image.png
├── tests/calculators.test.js       # tests unitaires (node:test)
├── scripts/check_static.js         # garde-fous HTML/JS/i18n/assets
└── .github/workflows/{ci,deploy}.yml
```

### Lancer localement

```bash
python -m http.server 8000
# http://localhost:8000/?lang=fr  ou  ?lang=ar
```

### Tests

```bash
node --test tests/calculators.test.js
node scripts/check_static.js
```

### Déploiement & sécurité

- `deploy.yml` publie sur **GitHub Pages** à chaque push sur `main`.
- Pour `https://app.daelmed.ma/` : déployer le contenu du repo et appliquer les en-têtes de `_headers` au niveau serveur (HSTS, `Content-Security-Policy` avec `frame-ancestors 'none'`, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, `Cache-Control`). `frame-ancestors` ne fonctionne pas via une balise `<meta>`.

> ⚠️ Les résultats sont des estimations d'ingénierie. Toute installation électrique/gaz doit être validée par un professionnel agréé.

---

## العربية

**هيدروبونيكالكس DAELMED®** تطبيق ويب ثابت (HTML/CSS/JavaScript صرف، **بدون مكتبات أو بناء أو خادم**) من إنتاج **DAELMED SARL** (المغرب 🇲🇦). يضم 9 حاسبات لتصميم غرفة زراعة مائية.

| # | الحاسبة | الصيغة / الثابت | المخرج |
|---|---|---|---|
| 1 | حجم الخزان | US: `L×W×H (in³) ÷ 231 = gal` · EU: `سم³ ÷ 1000 = لتر` · `1 gal = 3.785411784 L` | الحجم + تقدير النباتات |
| 2 | CO₂ | `الساعات = (lb × 21548 BTU/lb) ÷ BTU/h` | ساعات، أيام، kBTU |
| 3 | مزيل الرطوبة | `باينت = (ماء×نباتات×1.75975) × (1-runoff) × (1-HVAC) × sweat` | باينت/يوم + الطراز الموصى به |
| 4 | التهوية | US: `CFM = قدم³ / 5` · EU: `m³/h = (m³/5)×60` (+25% قناة، +50% فلتر) | CFM/m³/h |
| 5 | مساحة الغرفة | `المساحة = الطول×العرض`، `الحجم = الطول×العرض×الارتفاع` | m²/ft², m³/ft³ |
| 6 | تغطية الإضاءة | `30 W/ft²` أدنى، `50 W/ft²` أمثل (يُحوَّل المتر إلى قدم²) | عدد المصابيح 315–1000W |
| 7 | تكلفة الكهرباء | `kWh = W×h×j×n / 1000` · `التكلفة = kWh × التعرفة` (0.0901 درهم/kWh) | يوم/شهر/سنة |
| 8 | سعة الدائرة | `A = W/V` · `الأدنى = ceil(A×1.25)` (قاعدة 80%) · قاطع قياسي IEC/NFPA | القاطع الموصى به |
| 9 | واط → BTU | `BTU/h = W × 3.412141633` · `طن تبريد = BTU/12000` · `مكيّف = 125%` | BTU, kW, kJ/h |

**المزايا**: فرنسية/عربية (RTL) · US/EU · حساب فوري · تحقق من المدخلات · وضع نهار/ليل/تلقائي محفوظ · رابط مشاركة يتضمن القيم المدخلة · إعداد المغرب (220 فولت / تعرفة ONEE قابلة للتعديل / EU) · 3 سيناريوهات محلية A/B/C (حفظ، استرجاع، إعادة تسمية) · إيقاف الحفظ التلقائي ومسح البيانات المحلية · طباعة / PDF · مؤشرات الحمل (الدائرة 80%، مزيل الرطوبة) · رسوم بيانات (تكلفة الكهرباء، سعة الموديلات مقابل الحمل، حمل الدائرة) · توصية بمزيل الرطوبة · نسخ النتيجة · 3 قوالب جاهزة · تبويبات ثابتة على الهاتف ولوحة أرقام · يعمل دون اتصال (PWA) · خطوط محلية · إتاحة وصول 100/100/100 · بلا تتبع.

### التشغيل والاختبار

```bash
python -m http.server 8000   # http://localhost:8000/?lang=ar
node --test tests/calculators.test.js
node scripts/check_static.js
```

### النشر والأمان
ينشر `deploy.yml` إلى GitHub Pages عند الدفع إلى `main`. للنشر على `https://app.daelmed.ma/` طبّق ترويسات `_headers` على مستوى الخادم (HSTS، CSP مع `frame-ancestors 'none'`، X-Content-Type-Options، Referrer-Policy، Permissions-Policy، Cache-Control).

> ⚠️ النتائج تقديرات هندسية؛ يجب أن يُراجع التركيب الكهربائي/الغازي تقني معتمد.

---

## Contributing / Security
- [CONTRIBUTING.md](CONTRIBUTING.md) · [SECURITY.md](SECURITY.md) · [CHANGELOG.md](CHANGELOG.md)

© 2026 DAELMED SARL — Morocco. All rights reserved.
