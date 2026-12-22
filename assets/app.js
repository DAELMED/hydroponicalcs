/* Hydroponicalcs DAELMED — application logic
 * Vanilla JS, no dependencies, no inline handlers.
 */
'use strict';

(() => {
  const $ = (id) => document.getElementById(id);
  const qsa = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const setTxt = (id, value) => { const el = $(id); if (el) el.textContent = value; };
  const num = (id) => Number($(id) && $(id).value);
  const fmt = (n, dec = 2) => (n === null || n === undefined || isNaN(n)) ? '\u2014' : Number(n).toFixed(dec);

  function pop(el, val, dec = 1) {
    if (!el) return;
    el.textContent = (val === null || val === undefined || isNaN(val)) ? '\u2014' : Number(val).toFixed(dec);
    el.classList.remove('pop');
    void el.offsetWidth;
    el.classList.add('pop');
  }

  /* ---------- State ---------- */
  let lang = 'fr';
  let unitSys = 'us';
  let currentTab = 'wt';
  let circCount = 1;

  /* ---------- Static i18n ---------- */
  const META = {
    fr: {
      title: 'Hydroponicalcs DAELMED\u00ae | Calculateurs Hydroponiques Professionnels au Maroc',
      description: 'Outils professionnels pour calculer volume de r\u00e9servoir, CO\u2082, ventilation CFM, \u00e9clairage LED, co\u00fbt \u00e9lectricit\u00e9 et capacit\u00e9 circuit pour serres hydroponiques au Maroc.'
    },
    ar: {
      title: 'هيدروبونيكالكس DAELMED\u00ae | حاسبات الزراعة المائية الاحترافية بالمغرب',
      description: 'أدوات احترافية لحساب حجم الخزان، مولد CO\u2082، تهوية CFM، الإضاءة LED، تكلفة الكهرباء وسعة الدائرة الكهربائية للزراعة المائية بالمغرب.'
    }
  };

  const HERO_TITLES = {
    fr: 'Calculateurs<br><em>Hydroponiques</em>',
    ar: '\u062d\u0627\u0633\u0628\u0627\u062a<br><em>\u0627\u0644\u0632\u0631\u0627\u0639\u0629 \u0627\u0644\u0645\u0627\u0626\u064a\u0629</em>'
  };
  const HERO_BADGES = {
    fr: 'Hydroponicalcs \u2014 Maroc',
    ar: '\u062d\u0627\u0633\u0628\u0627\u062a \u0647\u064a\u062f\u0631\u0648\u0628\u0648\u0646\u064a\u0643 \u2014 \u0627\u0644\u0645\u063a\u0631\u0628'
  };

  const TAB_DESC = {
    wt: {
      fr: 'Outils de calcul professionnels pour la gestion de votre serre int\u00e9rieure \u2014 \u00e9clairage, CO\u2082, \u00e9lectricit\u00e9, humidit\u00e9 et plus.',
      ar: '\u0623\u062f\u0648\u0627\u062a \u062d\u0633\u0627\u0628\u064a\u0629 \u0627\u062d\u062a\u0631\u0627\u0641\u064a\u0629 \u0644\u0625\u062f\u0627\u0631\u0629 \u0627\u0644\u0632\u0631\u0627\u0639\u0629 \u0627\u0644\u0645\u0627\u0626\u064a\u0629 \u2014 \u0625\u0636\u0627\u0621\u0629\u060c CO\u2082\u060c \u0643\u0647\u0631\u0628\u0627\u0621\u060c \u0631\u0637\u0648\u0628\u0629 \u0648\u0627\u0644\u0645\u0632\u064a\u062f.'
    },
    co2: {
      fr: 'Estimez le temps de fonctionnement total de votre g\u00e9n\u00e9rateur CO\u2082 selon la capacit\u00e9 de votre r\u00e9servoir de propane.',
      ar: '\u0627\u062d\u0633\u0628 \u0648\u0642\u062a \u062a\u0634\u063a\u064a\u0644 \u0645\u0648\u0644\u062f CO\u2082 \u0628\u0646\u0627\u0621\u064b \u0639\u0644\u0649 \u0633\u0639\u0629 \u062e\u0632\u0627\u0646 \u0627\u0644\u0628\u0631\u0648\u0628\u0627\u0646 \u0644\u062a\u062c\u0646\u0628 \u0646\u0642\u0635 \u0627\u0644\u063a\u0627\u0632 \u0641\u064a \u062f\u0648\u0631\u0629 \u0627\u0644\u0646\u0645\u0648.'
    },
    humif: {
      fr: 'Dimensionnez votre d\u00e9shumidificateur pour compenser la transpiration des plantes et maintenir un taux d\'humidit\u00e9 optimal.',
      ar: '\u062d\u062f\u062f \u062d\u062c\u0645 \u0645\u0632\u064a\u0644 \u0627\u0644\u0631\u0637\u0648\u0628\u0629 \u0627\u0644\u0645\u0646\u0627\u0633\u0628 \u0644\u0644\u062a\u0639\u0648\u064a\u0636 \u0639\u0646 \u062a\u0639\u0631\u0642 \u0627\u0644\u0646\u0628\u0627\u062a\u0627\u062a \u0648\u0627\u0644\u062d\u0641\u0627\u0638 \u0639\u0644\u0649 \u0645\u0633\u062a\u0648\u0649 \u0631\u0637\u0648\u0628\u0629 \u0645\u062b\u0627\u0644\u064a.'
    },
    air: {
      fr: 'Calculez les CFM n\u00e9cessaires pour renouveler l\'air de votre serre toutes les 5 minutes et \u00e9viter les zones stagnantes.',
      ar: '\u0627\u062d\u0633\u0628 CFM \u0627\u0644\u0644\u0627\u0632\u0645\u0629 \u0644\u062a\u062c\u062f\u064a\u062f \u0647\u0648\u0627\u0621 \u0627\u0644\u063a\u0631\u0641\u0629 \u0643\u0644 5 \u062f\u0642\u0627\u0626\u0642 \u0648\u062a\u062c\u0646\u0628 \u0627\u0644\u0645\u0646\u0627\u0637\u0642 \u0627\u0644\u0631\u0627\u0643\u062f\u0629 \u0648\u0645\u0634\u0627\u0643\u0644 \u0627\u0644\u0639\u0641\u0646.'
    },
    sup: {
      fr: 'Calculez la superficie et le volume total de votre salle de culture pour optimiser l\'agencement et les \u00e9quipements.',
      ar: '\u0627\u062d\u0633\u0628 \u0627\u0644\u0645\u0633\u0627\u062d\u0629 \u0648\u0627\u0644\u062d\u062c\u0645 \u0627\u0644\u0643\u0644\u064a \u0644\u063a\u0631\u0641\u0629 \u0627\u0644\u0646\u0645\u0648 \u0644\u062a\u062d\u0633\u064a\u0646 \u0627\u0644\u062a\u062e\u0637\u064a\u0637 \u0648\u0627\u062e\u062a\u064a\u0627\u0631 \u0627\u0644\u0645\u0639\u062f\u0627\u062a \u0627\u0644\u0645\u0646\u0627\u0633\u0628\u0629.'
    },
    lum: {
      fr: 'D\u00e9terminez le nombre exact de luminaires pour couvrir toute votre zone de culture selon la puissance des ampoules.',
      ar: '\u062d\u062f\u062f \u0627\u0644\u0639\u062f\u062f \u0627\u0644\u062f\u0642\u064a\u0642 \u0645\u0646 \u0627\u0644\u0645\u0635\u0627\u0628\u064a\u062d \u0644\u062a\u063a\u0637\u064a\u0629 \u0643\u0627\u0641\u0644 \u0645\u0646\u0637\u0642\u0629 \u0627\u0644\u0632\u0631\u0627\u0639\u0629 \u062d\u0633\u0628 \u0642\u062f\u0631\u0629 \u0643\u0644 \u0645\u0635\u0628\u0627\u062d.'
    },
    elec: {
      fr: 'Calculez le co\u00fbt exact de l\'\u00e9lectricit\u00e9 de votre installation en MAD \u2014 par jour, par mois et par an.',
      ar: '\u0627\u062d\u0633\u0628 \u0627\u0644\u062a\u0643\u0644\u0641\u0629 \u0627\u0644\u062f\u0642\u064a\u0642\u0629 \u0644\u0644\u0643\u0647\u0631\u0628\u0627\u0621 \u0628\u0627\u0644\u062f\u0631\u0647\u0645 \u0627\u0644\u0645\u063a\u0631\u0628\u064a \u2014 \u064a\u0648\u0645\u064a\u0627\u064b \u0648\u0634\u0647\u0631\u064a\u0627\u064b \u0648\u0633\u0646\u0648\u064a\u0627\u064b.'
    },
    circuit: {
      fr: 'Calculez la taille du disjoncteur n\u00e9cessaire pour votre installation selon la r\u00e8gle des 80% de s\u00e9curit\u00e9 \u00e9lectrique.',
      ar: '\u0627\u062d\u0633\u0628 \u062d\u062c\u0645 \u0627\u0644\u0642\u0627\u0637\u0639 \u0627\u0644\u0643\u0647\u0631\u0628\u0627\u0626\u064a \u0627\u0644\u0645\u0637\u0644\u0648\u0628 \u0644\u0645\u0646\u0638\u0648\u0645\u062a\u0643 \u0628\u0627\u0633\u062a\u062e\u062f\u0627\u0645 \u0642\u0627\u0639\u062f\u0629 \u0627\u0644\u0623\u0645\u0627\u0646 80%.'
    },
    watts: {
      fr: 'Convertissez la puissance de vos lampes en BTU/h pour dimensionner correctement votre syst\u00e8me de climatisation.',
      ar: '\u062d\u0648\u0651\u0644 \u0642\u062f\u0631\u0629 \u0645\u0635\u0627\u0628\u064a\u062d\u0643 \u0645\u0646 \u0648\u0627\u0637 \u0625\u0644\u0649 BTU/\u0633\u0627\u0639\u0629 \u0644\u062a\u062d\u062f\u064a\u062f \u0633\u0639\u0629 \u0646\u0638\u0627\u0645 \u0627\u0644\u062a\u0643\u064a\u064a\u0641 \u0627\u0644\u0645\u0637\u0644\u0648\u0628.'
    }
  };

  const WT_LABELS = {
    fr: { us: { lbl: 'po', head: 'DIMENSIONS (POUCES)', res: 'Gallons US', alt: 'En litres', dim: 'Volume (po\u00b3)', formula: 'Volume = L \u00d7 l \u00d7 h (po\u00b3) \u00f7 231 = Gallons US \u00d7 3.785 = Litres' },
          eu: { lbl: 'cm', head: 'DIMENSIONS (CM)', res: 'Litres', alt: 'En gallons US', dim: 'Volume (cm\u00b3)', formula: 'Volume = L \u00d7 l \u00d7 h (cm\u00b3) \u00f7 1000 = Litres \u00f7 3.785 = Gallons US' } },
    ar: { us: { lbl: '\u0628\u0648\u0635\u0629', head: '\u0627\u0644\u0623\u0628\u0639\u0627\u062f (\u0628\u0648\u0635\u0629)', res: '\u063a\u0627\u0644\u0648\u0646 \u0623\u0645\u0631\u064a\u0643\u064a', alt: '\u0628\u0627\u0644\u0644\u062a\u0631', dim: '\u0627\u0644\u062d\u062c\u0645 (\u0628\u0648\u0635\u0629\u00b3)', formula: '\u0627\u0644\u062d\u062c\u0645 = \u0627\u0644\u0637\u0648\u0644 \u00d7 \u0627\u0644\u0639\u0631\u0636 \u00d7 \u0627\u0644\u0627\u0631\u062a\u0641\u0627\u0639 (\u0628\u0648\u0635\u0629\u00b3) \u00f7 231 = \u063a\u0627\u0644\u0648\u0646 \u00d7 3.785 = \u0644\u062a\u0631' },
          eu: { lbl: '\u0633\u0645', head: '\u0627\u0644\u0623\u0628\u0639\u0627\u062f (\u0633\u0645)', res: '\u0644\u062a\u0631', alt: '\u0628\u0627\u0644\u063a\u0627\u0644\u0648\u0646 \u0627\u0644\u0623\u0645\u0631\u064a\u0643\u064a', dim: '\u0627\u0644\u062d\u062c\u0645 (\u0633\u0645\u00b3)', formula: '\u0627\u0644\u062d\u062c\u0645 = \u0627\u0644\u0637\u0648\u0644 \u00d7 \u0627\u0644\u0639\u0631\u0636 \u00d7 \u0627\u0644\u0627\u0631\u062a\u0641\u0627\u0639 (\u0633\u0645\u00b3) \u00f7 1000 = \u0644\u062a\u0631 \u00f7 3.785 = \u063a\u0627\u0644\u0648\u0646' } }
  };

  const AIR_LABELS = {
    fr: {
      us: { len: 'pieds', vol: 'Volume salle (pi\u00b3)', code: 'CFM' },
      eu: { len: 'm\u00e8tres', vol: 'Volume salle (m\u00b3)', code: 'm\u00b3/h' }
    },
    ar: {
      us: { len: '\u0623\u0642\u062f\u0627\u0645', vol: '\u062d\u062c\u0645 \u0627\u0644\u063a\u0631\u0641\u0629 (\u0642\u062f\u0645\u00b3)', code: 'CFM' },
      eu: { len: '\u0623\u0645\u062a\u0627\u0631', vol: '\u062d\u062c\u0645 \u0627\u0644\u063a\u0631\u0641\u0629 (\u0645\u00b3)', code: 'm\u00b3/h' }
    }
  };
  const SUP_LABELS = {
    fr: {
      us: { len: 'ft', area: 'Surface (pi\u00b2)', vol: 'Volume salle (pi\u00b3)', peri: 'P\u00e9rim\u00e8tre base (ft)', walls: 'Surface murs + sol (pi\u00b2)' },
      eu: { len: 'm', area: 'Surface (m\u00b2)', vol: 'Volume salle (m\u00b3)', peri: 'P\u00e9rim\u00e8tre base (m)', walls: 'Surface murs + sol (m\u00b2)' }
    },
    ar: {
      us: { len: '\u0642\u062f\u0645', area: '\u0627\u0644\u0645\u0633\u0627\u062d\u0629 (\u0642\u062f\u0645\u00b2)', vol: '\u062d\u062c\u0645 \u0627\u0644\u063a\u0631\u0641\u0629 (\u0642\u062f\u0645\u00b3)', peri: '\u0645\u062d\u064a\u0637 \u0627\u0644\u0642\u0627\u0639\u062f\u0629 (\u0642\u062f\u0645)', walls: '\u0645\u0633\u0627\u062d\u0629 \u0627\u0644\u062c\u062f\u0631\u0627\u0646 + \u0627\u0644\u0623\u0631\u0636 (\u0642\u062f\u0645\u00b2)' },
      eu: { len: '\u0645', area: '\u0627\u0644\u0645\u0633\u0627\u062d\u0629 (\u0645\u00b2)', vol: '\u062d\u062c\u0645 \u0627\u0644\u063a\u0631\u0641\u0629 (\u0645\u00b3)', peri: '\u0645\u062d\u064a\u0637 \u0627\u0644\u0642\u0627\u0639\u062f\u0629 (\u0645)', walls: '\u0645\u0633\u0627\u062d\u0629 \u0627\u0644\u062c\u062f\u0631\u0627\u0646 + \u0627\u0644\u0623\u0631\u0636 (\u0645\u00b2)' }
    }
  };
  const CIRCUIT_I18N = {
    fr: { device: 'Appareil', qty: 'Quantit\u00e9', watts: 'Watts max', remove: 'Supprimer cet appareil' },
    ar: { device: '\u062c\u0647\u0627\u0632', qty: '\u0627\u0644\u0643\u0645\u064a\u0629', watts: '\u0648\u0627\u0637 \u0623\u0642\u0635\u0649', remove: '\u062d\u0630\u0641 \u0647\u0630\u0627 \u0627\u0644\u062c\u0647\u0627\u0632' }
  };
  const BTU_I18N = {
    fr: { unit: 'BTU/h', kwh: 'kWh/h', tons: 'tonnes r\u00e9frig.', ac: 'BTU/h ({t} T)', euUnit: 'kW (chaleur)', kjh: 'kJ/h', euAc: 'kW (A/C)', euAlt: 'BTU/h \u2261 {kw} kW' },
    ar: { unit: 'BTU/\u0633\u0627\u0639\u0629', kwh: 'kWh/\u0633\u0627\u0639\u0629', tons: '\u0637\u0646 \u062a\u0628\u0631\u064a\u062f', ac: 'BTU/\u0633\u0627\u0639\u0629 ({t} \u0637\u0646)', euUnit: 'kW (\u062d\u0631\u0627\u0631\u0629)', kjh: 'kJ/\u0633\u0627\u0639\u0629', euAc: 'kW (\u062a\u0643\u064a\u064a\u0641)', euAlt: 'BTU/\u0633\u0627\u0639\u0629 \u2261 {kw} kW' }
  };

  // Standard IEC/NFPA breaker ratings (A)
  const BREAKER_SIZES = [6, 10, 16, 20, 25, 32, 40, 50, 63, 80, 100, 125, 160, 200, 250, 300, 400, 500, 630, 800, 1000, 1250, 1600, 2000];
  const nextBreaker = (amps) => BREAKER_SIZES.find((s) => s >= amps) || Math.ceil(amps / 100) * 100;

  /* ---------- Language & units ---------- */
  function syncUrlLang() {
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('lang', lang);
      window.history.replaceState(null, '', url.pathname + url.search + url.hash);
    } catch (_) { /* file:// or restricted context */ }
  }

  function applyStaticI18n() {
    qsa('[data-fr]').forEach((el) => {
      const v = el.getAttribute('data-' + lang);
      if (v !== null) el.textContent = v;
    });
    document.documentElement.setAttribute('lang', lang);
    document.documentElement.setAttribute('dir', lang === 'ar' ? 'rtl' : 'ltr');
    document.body.classList.toggle('ar', lang === 'ar');
    document.title = META[lang].title;
    const desc = document.querySelector('meta[name="description"]');
    if (desc) desc.setAttribute('content', META[lang].description);
    const htitle = $('htitle');
    if (htitle) htitle.innerHTML = HERO_TITLES[lang];
    setTxt('hbadge', HERO_BADGES[lang]);
    const d = TAB_DESC[currentTab];
    if (d) setTxt('hsub', d[lang] || d.fr);
    qsa('.lang-btn').forEach((b) => {
      const active = b.dataset.lang === lang;
      b.classList.toggle('active', active);
      b.setAttribute('aria-pressed', String(active));
    });
    qsa('.unit-btn').forEach((b) => {
      const active = b.dataset.unit === unitSys;
      b.classList.toggle('active', active);
      b.setAttribute('aria-pressed', String(active));
    });
    // Update dynamic labels on device cards already added
    qsa('.circ-device').forEach((dev, i) => {
      const t = CIRCUIT_I18N[lang];
      setTxt('circ-title-' + (i + 1), t.device + ' ' + (i + 1));
      const lbls = dev.querySelectorAll('.circ-lbl');
      if (lbls[0]) lbls[0].textContent = t.qty;
      if (lbls[1]) lbls[1].textContent = t.watts;
      const rm = dev.querySelector('.circ-remove');
      if (rm) rm.setAttribute('aria-label', t.remove);
    });
  }

  function applyUnitLabels() {
    const wt = WT_LABELS[lang][unitSys];
    qsa('.wt-unit-lbl').forEach((el) => { el.textContent = wt.lbl; });
    setTxt('wt-dim-head', wt.head);
    setTxt('wt-res-unit', wt.res);
    setTxt('wt-alt-label', wt.alt);
    setTxt('wt-dim-label', wt.dim);
    setTxt('wt-formula-code', wt.formula);

    const air = AIR_LABELS[lang][unitSys];
    qsa('.air-unit-lbl').forEach((el) => { el.textContent = unitSys === 'us' ? 'ft' : 'm'; });
    setTxt('air-dim-label', lang === 'ar'
      ? (unitSys === 'us' ? '\u0623\u0628\u0639\u0627\u062f \u0627\u0644\u063a\u0631\u0641\u0629 (\u0642\u062f\u0645)' : '\u0623\u0628\u0639\u0627\u062f \u0627\u0644\u063a\u0631\u0641\u0629 (\u0645\u062a\u0631)')
      : (unitSys === 'us' ? 'DIMENSIONS SALLE (pieds)' : 'DIMENSIONS SALLE (m\u00e8tres)'));
    setTxt('air-vol-label', air.vol);
    setTxt('air-res-code', air.code);

    const s = SUP_LABELS[lang][unitSys];
    qsa('.sup-unit-lbl').forEach((el) => { el.textContent = s.len; });
    setTxt('sup-area-unit', s.area);
    setTxt('sup-vol-label', s.vol);
    setTxt('sup-peri-label', s.peri);
    setTxt('sup-walls-label', s.walls);
  }

  function setLang(l, updateUrl = true) {
    if (l !== 'fr' && l !== 'ar') return;
    lang = l;
    applyStaticI18n();
    applyUnitLabels();
    recalcUnits();
    if (updateUrl) syncUrlLang();
  }

  function setUnits(sys) {
    if (sys !== 'us' && sys !== 'eu') return;
    unitSys = sys;
    qsa('.unit-btn').forEach((b) => {
      const active = b.dataset.unit === sys;
      b.classList.toggle('active', active);
      b.setAttribute('aria-pressed', String(active));
    });
    applyUnitLabels();
    recalcUnits();
  }

  function recalcUnits() {
    calcWT();
    calcAir();
    calcSup();
    calcBTU();
    lumCalc();
  }

  /* ---------- Tabs ---------- */
  function show(id) {
    const tab = $('t-' + id);
    const panel = $('s-' + id);
    if (!tab || !panel) return;
    currentTab = id;
    qsa('.section').forEach((s) => {
      const active = s.id === 's-' + id;
      s.classList.toggle('active', active);
      s.hidden = !active;
      s.setAttribute('aria-hidden', String(!active));
    });
    qsa('.tab').forEach((t) => {
      const active = t.id === 't-' + id;
      t.classList.toggle('active', active);
      t.setAttribute('aria-selected', String(active));
      t.tabIndex = active ? 0 : -1;
    });
    const d = TAB_DESC[id];
    if (d) setTxt('hsub', d[lang] || d.fr);
  }

  /* ---------- Helpers ---------- */
  function resetSection(id) {
    const el = $('s-' + id);
    if (!el) return;
    el.querySelectorAll('input[type=number]:not([readonly])').forEach((i) => {
      i.value = i.defaultValue || '';
    });
    if (id === 'wt') calcWT();
    if (id === 'co2') calcCO2();
    if (id === 'humif') calcHumif();
    if (id === 'air') calcAir();
    if (id === 'sup') calcSup();
    if (id === 'elec') calcElec(false);
    if (id === 'watts') calcBTU();
  }

  /* ---------- 1. Reservoir ---------- */
  function calcWT() {
    const l = num('wt-l'), w = num('wt-w'), h = num('wt-h');
    if (!l || !w || !h) return;
    let litres, gallons, volDisplay;
    if (unitSys === 'us') {
      const in3 = l * w * h;
      gallons = in3 / 231;
      litres = gallons * 3.785411784;
      volDisplay = in3;
    } else {
      const cm3 = l * w * h;
      litres = cm3 / 1000;
      gallons = litres / 3.785411784;
      volDisplay = cm3;
    }
    const primary = unitSys === 'us' ? gallons : litres;
    const secondary = unitSys === 'us' ? litres : gallons;
    const secLabel = unitSys === 'us' ? 'L' : 'gal';
    pop($('wt-res'), primary, 1);
    setTxt('wt-gal', fmt(secondary, 1) + ' ' + secLabel);
    setTxt('wt-in3', fmt(volDisplay, 0) + ' ' + WT_LABELS[lang][unitSys].dim.replace('Volume ', '').replace('\u0627\u0644\u062d\u062c\u0645 ', ''));
    setTxt('wt-ps', Math.floor(gallons / 0.5) + ' ' + (lang === 'ar' ? '\u0646\u0628\u0627\u062a' : 'plantes'));
    setTxt('wt-pm', Math.floor(gallons / 1.5) + ' ' + (lang === 'ar' ? '\u0646\u0628\u0627\u062a' : 'plantes'));
    setTxt('wt-pl', Math.floor(gallons / 2.5) + ' ' + (lang === 'ar' ? '\u0646\u0628\u0627\u062a' : 'plantes'));
  }

  /* ---------- 2. CO2 (1 lb propane = 21,548 BTU) ---------- */
  const PROPANE_BTU_PER_LB = 21548;
  function calcCO2() {
    const res = num('co2-res'), gen = num('co2-gen');
    if (!res || !gen) return;
    const hours = (res * PROPANE_BTU_PER_LB) / gen;
    pop($('co2-res-val'), hours, 0);
    setTxt('co2-days', fmt(hours / 24, 1) + ' ' + (lang === 'ar' ? '\u064a\u0648\u0645' : 'j'));
    setTxt('co2-kbtu', fmt(res * 21.548, 0) + ' kBTU');
    setTxt('co2-intens', fmt(gen, 0) + ' BTU/h');
  }

  /* ---------- 3. Dehumidifier ---------- */
  function calcHumif() {
    const plants = num('hum-plants') || 1;
    const waterL = num('hum-water-l') || 0;
    const runoff = num('hum-runoff') || 10;
    const hvac = num('hum-hvac') || 25;
    const sweat = num('hum-sweat') || 97;
    const totalWater = waterL * plants;
    const imperialPint = totalWater * 1.75975;
    let total = imperialPint * (100 - runoff) / 100;
    if (hvac > 0) total *= (100 - hvac) / 100;
    if (sweat > 0) total *= sweat / 100;
    pop($('hum-res'), total, 2);
    [['hum-a70', 70], ['hum-a95', 95], ['hum-a130', 130], ['hum-a210', 210], ['hum-a320', 320]].forEach(([id, cap]) => {
      setTxt(id, (total / cap).toFixed(2));
    });
    setTxt('hum-total-water', fmt(totalWater, 2) + ' L');
  }

  /* ---------- 4. Air CFM ---------- */
  function calcAir() {
    const l = num('air-l'), w = num('air-w'), h = num('air-h');
    if (!l || !w || !h) return;
    let cfm, vol, cfm25, cfm50, volLabel, cfmLabel;
    if (unitSys === 'us') {
      vol = l * w * h;
      cfm = vol / 5;
      cfm25 = cfm * 1.25;
      cfm50 = cfm * 1.5;
      volLabel = fmt(vol, 0) + ' pi\u00b3';
      cfmLabel = 'CFM';
    } else {
      vol = l * w * h;
      cfm = (vol / 5) * 60;
      cfm25 = cfm * 1.25;
      cfm50 = cfm * 1.5;
      volLabel = fmt(vol, 1) + ' m\u00b3';
      cfmLabel = 'm\u00b3/h';
    }
    pop($('air-res'), cfm, 0);
    setTxt('air-vol', volLabel);
    setTxt('air-cfm25', fmt(cfm25, 0) + ' ' + cfmLabel);
    setTxt('air-cfm50', fmt(cfm50, 0) + ' ' + cfmLabel);
    setTxt('air-freq', fmt(unitSys === 'us' ? vol / cfm : vol / (cfm / 60), 1) + ' min');
  }

  /* ---------- 5. Room surface ---------- */
  function calcSup() {
    const w = num('sup-w') || 0, l = num('sup-l') || 0, h = num('sup-h') || 0;
    const rawArea = w * l;
    const area = Math.ceil(rawArea);
    const vol = Math.ceil(rawArea * h);
    const peri = 2 * (w + l);
    const walls = Math.ceil(2 * (w + l) * h + rawArea);
    const aUnit = unitSys === 'us' ? 'pi\u00b2' : 'm\u00b2';
    const vUnit = unitSys === 'us' ? 'pi\u00b3' : 'm\u00b3';
    pop($('sup-area'), area, 0);
    setTxt('sup-vol', fmt(vol, 0) + ' ' + vUnit);
    setTxt('sup-peri', fmt(peri, 1));
    setTxt('sup-walls', fmt(walls, 0) + ' ' + aUnit);
  }

  /* ---------- 6. Luminaire (always ft\u00b2 for the 30/50 W per ft\u00b2 rule) ---------- */
  function lumCalc() {
    const unit = $('lum-unit').value;
    const w = num('lum-w') || 36;
    const l = num('lum-l') || 36;
    const trays = num('lum-trays') || 1;
    let wf = w, lf = l;
    if (unit === 'po') { wf = w / 12; lf = l / 12; }
    else if (unit === 'm') { wf = w * 3.28084; lf = l * 3.28084; }
    const area = wf * lf * trays; // ft\u00b2
    $('lum-total').value = area.toFixed(3);
    setTxt('lum-sqft', area.toFixed(1));
    qsa('.lum-ubl').forEach((el) => { el.textContent = unit; });
    const totalMin = area * 30, totalOpt = area * 50;
    [315, 400, 600, 630, 750, 1000].forEach((watt) => {
      setTxt('l' + watt, String(Math.ceil(totalMin / watt)));
      setTxt('l' + watt + 'o', String(Math.ceil(totalOpt / watt)));
    });
  }

  /* ---------- 7. Electricity cost ---------- */
  function calcElec(alertOnEmpty = true) {
    const watt = num('el-type');
    const lamps = num('el-lamps') || 1;
    const hours = num('el-hours') || 12;
    const days = num('el-days') || 30;
    const rate = num('el-rate') || 0.0901;
    if (!watt) {
      if (alertOnEmpty) window.alert(lang === 'ar' ? '\u0627\u062e\u062a\u0631 \u0646\u0648\u0639 \u0627\u0644\u0625\u0636\u0627\u0621\u0629' : 'Veuillez choisir un type d\'\u00e9clairage');
      return;
    }
    const kwh = watt * hours * days * lamps / 1000;
    const cost = kwh * rate;
    const costDay = cost / days;
    pop($('el-total'), cost, 2);
    setTxt('el-kwh', fmt(kwh, 2) + ' kWh');
    setTxt('el-day', fmt(costDay, 2) + ' MAD');
    setTxt('el-month', fmt(costDay * 30.4375, 2) + ' MAD');
    setTxt('el-year', fmt(costDay * 365.25, 2) + ' MAD');
  }

  /* ---------- 8. Circuit breaker ---------- */
  function deviceRow(index, qty = 4, watts = 600) {
    const t = CIRCUIT_I18N[lang];
    const qid = 'circ-qty-' + index;
    const wid = 'circ-watts-' + index;
    return `
      <div class="circ-device" data-index="${index}">
        <div class="circ-head">
          <span class="circ-title" id="circ-title-${index}">${t.device} ${index}</span>
          <button type="button" class="circ-remove" data-action="remove-device" aria-label="${t.remove}">&times;</button>
        </div>
        <div class="circ-fields">
          <div class="fg fg-tight">
            <label class="circ-lbl" for="${qid}">${t.qty}</label>
            <input type="number" class="circ-qty" id="${qid}" value="${qty}" min="1" max="9999" data-recalc="circuit">
          </div>
          <div class="fg fg-tight">
            <label class="circ-lbl" for="${wid}">${t.watts}</label>
            <input type="number" class="circ-watts" id="${wid}" value="${watts}" min="1" max="99999" data-recalc="circuit">
          </div>
        </div>
      </div>`;
  }

  function addCircDevice() {
    circCount++;
    $('circ-devices').insertAdjacentHTML('beforeend', deviceRow(circCount));
    calcCircuit();
  }

  function resetCircuit() {
    circCount = 1;
    $('circ-devices').innerHTML = deviceRow(1);
    calcCircuit();
  }

  function calcCircuit() {
    const volt = num('circ-volt') || 120;
    let totalW = 0;
    qsa('.circ-device').forEach((dev) => {
      const qty = Number(dev.querySelector('.circ-qty').value) || 0;
      const watts = Number(dev.querySelector('.circ-watts').value) || 0;
      totalW += qty * watts;
    });
    const amp100 = totalW / volt;
    const ampMin = Math.ceil(amp100 * 1.25); // 80% rule
    pop($('circ-breaker'), nextBreaker(ampMin), 0);
    setTxt('circ-watts', fmt(totalW, 0) + ' W');
    setTxt('circ-amp100', fmt(amp100, 2) + ' A');
    setTxt('circ-ampmin', ampMin + ' A');
  }

  /* ---------- 9. Watts \u2192 BTU ---------- */
  function calcBTU() {
    const watt = num('btus-watt') || 1000;
    const n = num('btus-n') || 1;
    const totalW = watt * n;
    const btu = Math.ceil(totalW * 3.412141633);
    const tons = btu / 12000;
    const btuAC = btu * 1.25;
    const t = BTU_I18N[lang];
    const unitEl = $('btu-res').closest('.card-result').querySelector('.res-unit');
    if (unitSys === 'us') {
      pop($('btu-res'), btu, 0);
      unitEl.textContent = t.unit;
      setTxt('btu-watts', fmt(totalW, 0) + ' W');
      setTxt('btu-kwh', fmt(totalW / 1000, 3) + ' ' + t.kwh);
      setTxt('btu-tons', fmt(tons, 2) + ' ' + t.tons);
      setTxt('btu-ac', fmt(btuAC, 0) + ' ' + t.ac.replace('{t}', fmt(btuAC / 12000, 2)));
    } else {
      const kw = totalW / 1000;
      pop($('btu-res'), kw, 3);
      unitEl.textContent = t.euUnit;
      setTxt('btu-watts', fmt(totalW, 0) + ' W');
      setTxt('btu-kwh', fmt(btu * 1.05506, 0) + ' ' + t.kjh);
      setTxt('btu-tons', fmt(kw * 1.25, 3) + ' ' + t.euAc);
      setTxt('btu-ac', t.euAlt.replace('{kw}', fmt(kw, 2)));
    }
  }

  /* ---------- Event delegation ---------- */
  const ACTIONS = {
    lang: (el) => setLang(el.dataset.lang),
    unit: (el) => setUnits(el.dataset.unit),
    tab: (el) => show(el.dataset.tab),
    calc: (el) => {
      ({
        wt: calcWT, co2: calcCO2, humif: calcHumif, air: calcAir, sup: calcSup,
        lum: lumCalc, elec: () => calcElec(true), circuit: calcCircuit, btu: calcBTU,
        'add-device': addCircDevice, 'reset-circuit': resetCircuit
      }[el.dataset.calc] || (() => {}))();
    },
    reset: (el) => resetSection(el.dataset.section),
    'remove-device': (el) => {
      const dev = el.closest('.circ-device');
      if (dev) dev.remove();
      qsa('.circ-device').forEach((d, i) => {
        d.dataset.index = String(i + 1);
        const title = d.querySelector('.circ-title');
        if (title) title.id = 'circ-title-' + (i + 1);
        const q = d.querySelector('.circ-qty');
        const w = d.querySelector('.circ-watts');
        if (q) { q.id = 'circ-qty-' + (i + 1); const lb = d.querySelector('label[for]'); if (lb) lb.setAttribute('for', q.id); }
        if (w) { w.id = 'circ-watts-' + (i + 1); const lbs = d.querySelectorAll('label[for]'); if (lbs[1]) lbs[1].setAttribute('for', w.id); }
      });
      circCount = qsa('.circ-device').length;
      calcCircuit();
    }
  };
  const RECALC = {
    wt: calcWT, co2: calcCO2, humif: calcHumif, air: calcAir, sup: calcSup,
    lum: lumCalc, elec: () => calcElec(false), circuit: calcCircuit, btu: calcBTU
  };

  document.addEventListener('click', (ev) => {
    const el = ev.target.closest('[data-action]');
    if (el && ACTIONS[el.dataset.action]) ACTIONS[el.dataset.action](el);
  });
  document.addEventListener('input', (ev) => {
    const fn = RECALC[ev.target.dataset.recalc];
    if (fn) fn();
  });
  document.addEventListener('change', (ev) => {
    const fn = RECALC[ev.target.dataset.recalc];
    if (fn) fn();
  });
  document.addEventListener('keydown', (ev) => {
    const tab = ev.target.closest('[role="tab"]');
    if (!tab) return;
    const tabs = qsa('[role="tab"]');
    const idx = tabs.indexOf(tab);
    let next = idx;
    if (ev.key === 'ArrowRight' || ev.key === 'ArrowDown') next = (idx + 1) % tabs.length;
    else if (ev.key === 'ArrowLeft' || ev.key === 'ArrowUp') next = (idx - 1 + tabs.length) % tabs.length;
    else if (ev.key === 'Home') next = 0;
    else if (ev.key === 'End') next = tabs.length - 1;
    else return;
    ev.preventDefault();
    show(tabs[next].dataset.tab);
    tabs[next].focus();
  });

  /* ---------- Init ---------- */
  setTxt('copy-year', String(new Date().getFullYear()));
  $('circ-devices').innerHTML = deviceRow(1);
  const initialLang = new URLSearchParams(window.location.search).get('lang') === 'ar' ? 'ar' : 'fr';
  lang = initialLang;
  applyStaticI18n();
  applyUnitLabels();
  show('wt');
  recalcUnits();
  calcCO2();
  calcHumif();
  calcElec(false);
  calcCircuit();
})();
