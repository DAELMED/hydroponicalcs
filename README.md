# Hydroponicalcs by DAELMED®

[Français](#français) | [العربية](#العربية)

---

## Français

**Hydroponicalcs** est une application web statique (HTML/CSS/JavaScript pur, sans dépendance ni backend) éditée par **DAELMED SARL** (Maroc 🇲🇦). Elle regroupe 9 calculateurs professionnels pour dimensionner et gérer une serre hydroponique d'intérieur :

| # | Calculateur | Fonction |
|---|---|---|
| 1 | Volume de Réservoir | Gallons US / Litres et nombre de plantes selon le volume |
| 2 | CO₂ | Autonomie du générateur selon le propane (1 lb ≈ 21 548 BTU) |
| 3 | Déshumidificateur | Pintes/jour et dimensionnement des modèles A70 → A320 |
| 4 | Ventilation CFM | Renouvellement d'air toutes les 5 min (+25 % gaine, +50 % filtre) |
| 5 | Surface Salle | Superficie, volume, périmètre et surface murs + sol |
| 6 | Couverture Luminaire | Nombre de luminaires (30 W/pi² minimum, 50 W/pi² optimal) |
| 7 | Coût Électricité | kWh et coût journalier / mensuel / annuel en MAD |
| 8 | Capacité Circuit | Intensité et calibre standard du disjoncteur (règle des 80 %) |
| 9 | Watts → BTU/h | Conversion puissance thermique, tonnes de réfrigération, kW |

**Fonctionnalités** : bascule **FR / AR** (RTL), bascule **US / EU**, tailles de disjoncteur normalisées, sans cookie ni suivi, accessible hors ligne après chargement.

### Structure

```text
hydroponicalcs/
├── index.html                 # Page unique (balisage sémantique + JSON-LD)
├── assets/
│   ├── styles.css             # Feuille de style
│   ├── app.js                 # Logique des 9 calculateurs (vanilla JS)
│   ├── logo.jpg               # Logo DAELMED
│   ├── favicon.png            # Icône du site
│   └── og-image.png           # Image Open Graph / Twitter
├── robots.txt
├── sitemap.xml
├── LICENSE
└── .github/workflows/deploy.yml
```

### Lancer localement

Aucune installation requise. Ouvrez `index.html` dans un navigateur, ou servez le dossier :

```powershell
python -m http.server 8000
# puis http://localhost:8000/?lang=fr  ou  http://localhost:8000/?lang=ar
```

### Déploiement

Le workflow `.github/workflows/deploy.yml` publie le dossier sur **GitHub Pages** à chaque push sur `main`. Pour publier sur `https://app.daelmed.ma/`, déployez le contenu de ce dépôt sur l'hébergement de production et configurez les en-têtes de sécurité (HSTS, CSP, X-Content-Type-Options, X-Frame-Options, Referrer-Policy).

> ⚠️ Note métier : les résultats sont des estimations d'ingénierie. Pour toute installation électrique ou gaz, faites valider le dimensionnement par un professionnel agréé.

---

## العربية

**هيدروبونيكالكس DAELMED®** تطبيق ويب ثابت (HTML/CSS/JavaScript بدون خادم أو مكتبات خارجية) من إنتاج شركة **DAELMED SARL** بالمغرب 🇲🇦. يضم 9 حاسبات احترافية لتصميم وإدارة غرفة زراعة مائية داخلية:

| # | الحاسبة | الوظيفة |
|---|---|---|
| 1 | حجم الخزان | غالون أمريكي / لتر وعدد النباتات حسب الحجم |
| 2 | ثاني أكسيد الكربون CO₂ | مدة تشغيل مولّد الغاز حسب كمية البروبان (1 رطل ≈ 21 548 BTU) |
| 3 | مزيل الرطوبة | كمية البints/يوم ومقاس الجهاز (A70 إلى A320) |
| 4 | تهوية CFM | تجديد الهواء كل 5 دقائق (+25% مجاري، +50% فلتر) |
| 5 | مساحة الغرفة | المساحة، الحجم، المحيط ومساحة الجدران والأرضية |
| 6 | تغطية الإضاءة | عدد المصابيح (30 واط/قدم² أدنى، 50 واط/قدم² أمثل) |
| 7 | تكلفة الكهرباء | kWh والتكلفة اليومية/الشهرية/السنوية بالدرهم المغربي |
| 8 | سعة الدائرة الكهربائية | الشدة ومقاس القاطع القياسي حسب قاعدة 80% |
| 9 | واط → BTU/ساعة | تحويل القدرة الحرارية، أطنان التبريد، kW |

**المزايا**: تبديل **الفرنسية / العربية** (اتجاه RTL)، تبديل **النظام الأمريكي / الأوروبي**، مقاسات قواطع قياسية، بدون ملفات تعريف ارتباط أو تتبع، وتعمل دون اتصال بعد التحميل.

### التشغيل محلياً

افتح `index.html` مباشرة في المتصفح، أو شغّل خادماً محلياً:

```powershell
python -m http.server 8000
# ثم: http://localhost:8000/?lang=ar  أو  http://localhost:8000/?lang=fr
```

### النشر

ينشر ملف `.github/workflows/deploy.yml` المشروع تلقائياً على GitHub Pages عند كل دفع إلى `main`. للنشر على `https://app.daelmed.ma/`، ارفع محتويات المستودع إلى الاستضافة واضبط ترويسات الأمان (HSTS وCSP وX-Content-Type-Options وX-Frame-Options وReferrer-Policy).

> ⚠️ تنبيه: النتائج تقديرات هندسية؛ يُرجى مراجعة أي تركيب كهربائي أو غازي مع تقني معتمد.

---

© <span id="copy-year">2026</span> DAELMED SARL — Maroc. All rights reserved.
