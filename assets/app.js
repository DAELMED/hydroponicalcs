/* Hydroponicalcs DAELMED — application logic
 * Vanilla JS, no dependencies, no inline handlers.
 * Calculations live in assets/calculators.js (HydroCalc).
 */
'use strict';

(() => {
  const HC = window.HydroCalc;
  const $ = (id) => document.getElementById(id);
  const qsa = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const setTxt = (id, value) => { const el = $(id); if (el && el.textContent !== value) el.textContent = value; };
  const num = (id) => Number($(id) && $(id).value);
  const fmt = (n, dec = 2) => (n === null || n === undefined || isNaN(n)) ? '\u2014' : Number(n).toFixed(dec);

  let INIT_DONE = false;
  function pop(el, val, dec = 1) {
    if (!el) return;
    const text = (val === null || val === undefined || isNaN(val)) ? '\u2014' : Number(val).toFixed(dec);
    if (el.textContent === text) return;
    el.textContent = text;
    if (!INIT_DONE) return;
    el.classList.remove('pop');
    requestAnimationFrame(() => el.classList.add('pop'));
  }

  /* ---------- State ---------- */
  let lang = 'fr';
  let unitSys = 'eu';
  let currentTab = 'wt';
  let themePref = 'dark';
  let circCount = 1;
  const LAST = {}; // last successful result per calculator (for copy button)
  const STORE_KEY = 'hc-prefs-v1';
  const THEME_KEY = 'hc-theme';
  const SAVE_KEY = 'hc-save-enabled';
  const SCENARIO_KEY = 'hc-scenarios-v1';
  let CFG = HC.CONSTANTS; // effective constants (defaults or advanced overrides)
  const canStore = (() => { try { const k='__hc__'; localStorage.setItem(k,'1'); localStorage.removeItem(k); return true; } catch (_) { return false; } })();
  let saveEnabled = true;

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
      ar: '\u0623\u062f\u0648\u0627\u062a \u062d\u0623\u0633\u0628\u0627\u062a \u0627\u062d\u062a\u0631\u0627\u0641\u064a\u0629 \u0644\u0625\u062f\u0627\u0631\u0629 \u0627\u0644\u0632\u0631\u0627\u0639\u0629 \u0627\u0644\u0645\u0627\u0626\u064a\u0629 \u2014 \u0625\u0636\u0627\u0621\u0629\u060c CO\u2082\u060c \u0643\u0647\u0631\u0628\u0627\u0621\u060c \u0631\u0637\u0648\u0628\u0629 \u0648\u0627\u0644\u0645\u0632\u064a\u062f.'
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
      ar: '\u0627\u062d\u0633\u0628 CFM \u0627\u0644\u0644\u0627\u0632\u0645\u0629 \u0644\u062a\u062c\u062f\u064a\u062f \u0647\u0648\u0627\u0621 \u0627\u0644\u063a\u0631\u0641\u0629 \u0643\u0644 5 \u062f\u0642\u0627\u0626\u0642 \u0648\u062a\u062c\u0646\u0628 \u0627\u0644\u0645\u0646\u0627\u0627\u0637\u0642 \u0627\u0644\u0631\u0627\u0643\u062f\u0629 \u0648\u0645\u0634\u0627\u0643\u0644 \u0627\u0644\u0639\u0641\u0646.'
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
    check: {
      fr: 'Contr\u00f4lez automatiquement les seuils de s\u00e9curit\u00e9 : charge du circuit, renouvellement d\'air, d\u00e9shumidification, r\u00e9servoir et \u00e9clairage.',
      ar: '\u062a\u062d\u0642\u0642 \u0622\u0644\u064a\u064b \u0645\u0646 \u062d\u062f\u0648\u062f \u0627\u0644\u0623\u0645\u0627\u0646: \u062d\u0645\u0644 \u0627\u0644\u062f\u0627\u0626\u0631\u0629\u060c \u062a\u0647\u0648\u064a\u0629 \u0627\u0644\u0647\u0648\u0627\u0621\u060c \u0645\u0632\u064a\u0644 \u0627\u0644\u0631\u0637\u0648\u0628\u0629\u060c \u0627\u0644\u062e\u0632\u0627\u0646 \u0648\u0627\u0644\u0625\u0636\u0627\u0621\u0629.'
    },
    sheet: {
      fr: 'Une fiche technique imprimable qui rassemble les r\u00e9sultats des 9 calculateurs et le bilan de conformit\u00e9 de votre projet.',
      ar: '\u0645\u0644\u0641 \u062a\u0642\u0646\u064a \u062c\u0627\u0647\u0632 \u0644\u0644\u0637\u0628\u0627\u0639\u0629 \u064a\u062c\u0645\u0639 \u0646\u062a\u0627\u0626\u062c \u0627\u0644\u062d\u0627\u0633\u0628\u0627\u062a \u0627\u0644\u062a\u0633\u0639 \u0648\u0645\u0644\u062e\u0635 \u0641\u062d\u0635 \u0627\u0644\u062a\u0649\u0627\u0641\u0642 \u0644\u0645\u0634\u0631\u0648\u0639\u0643.'
    },
    watts: {
      fr: 'Convertissez la puissance de vos lampes en BTU/h pour dimensionner correctement votre syst\u00e8me de climatisation.',
      ar: '\u062d\u0648\u0651\u0644 \u0642\u062f\u0631\u0629 \u0645\u0635\u0627\u0628\u064a\u062d\u0643 \u0645\u0646 \u0648\u0627\u0637 \u0625\u0644\u0649 BTU/\u0633\u0627\u0639\u0629 \u0644\u062a\u062d\u062f\u064a\u062f \u0633\u0639\u0629 \u0646\u0638\u0627\u0645 \u0627\u0644\u062a\u0643\u064a\u064a\u0641 \u0627\u0644\u0645\u0637\u0644\u0648\u0628.'
    }
  };

  const WT_LABELS = {
    fr: { us: { lbl: 'po', head: 'DIMENSIONS (POUCES)', res: 'Gallons US', alt: 'En litres', dim: 'Volume (po\u00b3)', formula: 'Volume = L \u00d7 l \u00d7 h (po\u00b3) \u00f7 231 = Gallons US \u00d7 3.785 = Litres', intro: 'Trouvez la capacit\u00e9 totale de votre r\u00e9servoir en gallons US.' },
          eu: { lbl: 'cm', head: 'DIMENSIONS (CM)', res: 'Litres', alt: '\u00c9quivalent (m\u00b3)', dim: 'Volume (cm\u00b3)', formula: 'Volume = L \u00d7 l \u00d7 h (cm\u00b3) \u00f7 1000 = Litres', intro: 'Trouvez la capacit\u00e9 totale de votre r\u00e9servoir en litres.' } },
    ar: { us: { lbl: '\u0628\u0648\u0635\u0629', head: '\u0627\u0644\u0623\u0628\u0639\u0627\u062f (\u0628\u0648\u0635\u0629)', res: '\u063a\u0627\u0644\u0648\u0646 \u0623\u0645\u0631\u064a\u0643\u064a', alt: '\u0628\u0627\u0644\u0644\u062a\u0631', dim: '\u0627\u0644\u062d\u062c\u0645 (\u0628\u0648\u0635\u0629\u00b3)', formula: '\u0627\u0644\u062d\u062c\u0645 = \u0627\u0644\u0637\u0648\u0644 \u00d7 \u0627\u0644\u0639\u0631\u0636 \u00d7 \u0627\u0644\u0627\u0631\u062a\u0641\u0627\u0639 (\u0628\u0648\u0635\u0629\u00b3) \u00f7 231 = \u063a\u0627\u0644\u0648\u0646 \u00d7 3.785 = \u0644\u062a\u0631', intro: '\u0627\u062d\u0633\u0628 \u0627\u0644\u0633\u0639\u0629 \u0627\u0644\u0643\u0627\u0645\u0644\u0629 \u0644\u062e\u0632\u0627\u0646\u0643 \u0628\u0627\u0644\u063a\u0627\u0644\u0648\u0646 \u0627\u0644\u0623\u0645\u0631\u064a\u0643\u064a.' },
          eu: { lbl: '\u0633\u0645', head: '\u0627\u0644\u0623\u0628\u0639\u0627\u062f (\u0633\u0645)', res: '\u0644\u062a\u0631', alt: '\u0645\u0643\u0627\u0641\u0626 (\u0645\u00b3)', dim: '\u0627\u0644\u062d\u062c\u0645 (\u0633\u0645\u00b3)', formula: '\u0627\u0644\u062d\u062c\u0645 = \u0627\u0644\u0637\u0648\u0644 \u00d7 \u0627\u0644\u0639\u0631\u0636 \u00d7 \u0627\u0644\u0627\u0631\u062a\u0641\u0627\u0639 (\u0633\u0645\u00b3) \u00f7 1000 = \u0644\u062a\u0631', intro: '\u0627\u062d\u0633\u0628 \u0627\u0644\u0633\u0639\u0629 \u0627\u0644\u0643\u0627\u0645\u0644\u0629 \u0644\u062e\u0632\u0627\u0646\u0643 \u0628\u0627\u0644\u0644\u064a\u062a\u0631\u0627\u062a.' } }
  };

  const AIR_LABELS = {
    fr: { us: { vol: 'Volume salle (pi\u00b3)', code: 'CFM', intro: 'Calculez les pieds cubes par minute (CFM) n\u00e9cessaires pour renouveler l\u2019air de votre salle de culture.' },
          eu: { vol: 'Volume salle (m\u00b3)', code: 'm\u00b3/h', intro: 'Calculez les m\u00e8tres cubes par heure (m\u00b3/h) n\u00e9cessaires pour renouveler l\u2019air de votre salle de culture.' } },
    ar: { us: { vol: '\u062d\u062c\u0645 \u0627\u0644\u063a\u0631\u0641\u0629 (\u0642\u062f\u0645\u00b3)', code: 'CFM', intro: '\u0627\u062d\u0633\u0628 \u0627\u0644\u0623\u0642\u062f\u0627\u0645 \u0627\u0644\u0645\u0643\u0639\u0628\u0629 \u0641\u064a \u0627\u0644\u062f\u0642\u064a\u0642\u0629 (CFM) \u0627\u0644\u0644\u0627\u0632\u0645\u0629 \u0644\u062a\u062c\u062f\u064a\u062f \u0647\u0648\u0627\u0621 \u063a\u0631\u0641\u0629 \u0627\u0644\u0646\u0645\u0648.' },
          eu: { vol: '\u062d\u062c\u0645 \u0627\u0644\u063a\u0631\u0641\u0629 (\u0645\u00b3)', code: 'm\u00b3/h', intro: '\u0627\u062d\u0633\u0628 \u0627\u0644\u0645\u062a\u0631\u0627\u062a \u0627\u0644\u0645\u0643\u0639\u0628\u0629 \u0641\u064a \u0627\u0644\u0633\u0627\u0639\u0629 (m\u00b3/h) \u0627\u0644\u0644\u0627\u0632\u0645\u0629 \u0644\u062a\u062c\u062f\u064a\u062f \u0647\u0648\u0627\u0621 \u063a\u0631\u0641\u0629 \u0627\u0644\u0646\u0645\u0648.' } }
  };
  const SUP_LABELS = {
    fr: {
      us: { len: 'ft', area: 'Surface (pi\u00b2)', vol: 'Volume salle (pi\u00b3)', peri: 'P\u00e9rim\u00e8tre base (ft)', walls: 'Surface murs + sol (pi\u00b2)', desc: 'Utilisez la m\u00eame unit\u00e9 pour toutes les dimensions (pieds). Les r\u00e9sultats seront en pi\u00b2 et pi\u00b3.' },
      eu: { len: 'm', area: 'Surface (m\u00b2)', vol: 'Volume salle (m\u00b3)', peri: 'P\u00e9rim\u00e8tre base (m)', walls: 'Surface murs + sol (m\u00b2)', desc: 'Utilisez la m\u00eame unit\u00e9 pour toutes les dimensions (m\u00e8tres). Les r\u00e9sultats seront en m\u00b2 et m\u00b3.' }
    },
    ar: {
      us: { len: '\u0642\u062f\u0645', area: '\u0627\u0644\u0645\u0633\u0627\u062d\u0629 (\u0642\u062f\u0645\u00b2)', vol: '\u062d\u062c\u0645 \u0627\u0644\u063a\u0631\u0641\u0629 (\u0642\u062f\u0645\u00b3)', peri: '\u0645\u062d\u064a\u0637 \u0627\u0644\u0642\u0627\u0639\u062f\u0629 (\u0642\u062f\u0645)', walls: '\u0645\u0633\u0627\u062d\u0629 \u0627\u0644\u062c\u062f\u0631\u0627\u0646 + \u0627\u0644\u0623\u0631\u0636 (\u0642\u062f\u0645\u00b2)', desc: '\u0627\u0633\u062a\u062e\u062f\u0645 \u0646\u0641\u0633 \u0627\u0644\u0648\u062d\u062f\u0629 (\u0627\u0644\u0642\u062f\u0645) \u0644\u062c\u0645\u064a\u0639 \u0627\u0644\u0623\u0628\u0639\u0627\u062f. \u062a\u0643\u0648\u0646 \u0627\u0644\u0646\u062a\u0627\u0626\u062c \u0628\u0627\u0644\u0642\u062f\u0645\u00b2 \u0648\u0627\u0644\u0642\u062f\u0645\u00b3.' },
      eu: { len: '\u0645', area: '\u0627\u0644\u0645\u0633\u0627\u062d\u0629 (\u0645\u00b2)', vol: '\u062d\u062c\u0645 \u0627\u0644\u063a\u0631\u0641\u0629 (\u0645\u00b3)', peri: '\u0645\u062d\u064a\u0637 \u0627\u0644\u0642\u0627\u0639\u062f\u0629 (\u0645)', walls: '\u0645\u0633\u0627\u062d\u0629 \u0627\u0644\u062c\u062f\u0631\u0627\u0646 + \u0627\u0644\u0623\u0631\u0636 (\u0645\u00b2)', desc: '\u0627\u0633\u062a\u062e\u062f\u0645 \u0646\u0641\u0633 \u0627\u0644\u0648\u062d\u062f\u0629 (\u0627\u0644\u0645\u062a\u0631) \u0644\u062c\u0645\u064a\u0639 \u0627\u0644\u0623\u0628\u0639\u0627\u062f. \u062a\u0643\u0648\u0646 \u0627\u0644\u0646\u062a\u0627\u0626\u062c \u0628\u0627\u0644\u0645\u062a\u0631\u00b2 \u0648\u0627\u0644\u0645\u062a\u0631\u00b3.' }
    }
  };
  /* Unit-conversion constants (UI boundary only — core formulas stay inch/lb-based) */
  const KG_PER_LB = 0.45359237;
  const LB_PER_KG = 1 / KG_PER_LB;
  const BTU_PER_KW = 3412.141633;
  const MJ_PER_KBTU = 1.05505585;
  const SQM_PER_SQFT = 0.09290304;
  const SQFT_PER_SQM = 1 / SQM_PER_SQFT;
  const pintToL = () => 1 / (CFG.PINTS_PER_LITRE || 1.75975);
  const acBtuValue = () => num('chk-ac-btu') * (unitSys === 'eu' ? BTU_PER_KW : 1);

  /* Unit-aware display strings for every label that embeds a measurement unit */
  const UNIT_TEXT = {
    fr: {
      us: {
        wtAltUnit: 'L',
        wtPs: 'Plantes (petites, ½ gal)', wtPm: 'Plantes (moyennes, 1.5 gal)', wtPl: 'Plantes (grandes, 2.5 gal)',
        wtRule: 'Règle hydroponique : petites plantes ½ gal, moyennes 1½ gal, grandes 2½ gal par plante.',
        co2Tank: 'lbs', co2Gen: 'BTU', co2Energy: 'Propane utilisé (lbs/BTU)', co2EnergyUnit: 'kBTU',
        co2Intens: 'Intensité (BTU/h)', co2IntensUnit: 'BTU/h',
        co2Formula: 'Temps (h) = (Réservoir_lbs × 21 548) ÷ BTU_générateur',
        co2Desc: '1 lb de propane ≈ 21 548 BTU. Évitez de manquer de propane : calculez toujours avant de remplir votre salle.',
        humifRes: 'pintes/jour à retirer', humifShort: 'pt/j', humifChart: 'Modèles A70 → A320 vs charge (pintes/jour)',
        airTab: 'Ventilation CFM', airHead: "Changements d'Air CFM", airDesc: 'Ventilation',
        airFormula: 'CFM_min = Volume (pi³) ÷ 5 min  |  +25% gaine  |  +50% filtre + coudes',
        lumArea: 'pi²', lumDensityMin: '30W/pi²', lumDensityOpt: '50W/pi²',
        lumFormula: 'Minimum = Superficie × 30W/pi²  |  Optimal = Superficie × 50W/pi²',
        lumDesc: 'Ampoule horizontale. 30W/pi² = croissance minimum, 50W/pi² = rendement optimal en floraison.',
        advWUnit: 'W/pi²', acUnit: 'BTU/h',
        chkReservoirRef: '1,5 gal/plante', chkLightingRef: '30/50 W/pi²',
        sheetLightingMin: 'Mini (30 W/pi²)', sheetLightingOpt: 'Optimal (50 W/pi²)',
        sheetArea: 'Surface (pi²)', sheetHumif: 'pt/j', sheetHeat: 'BTU/h',
        helpCo2: 'Poids de propane disponible (lbs). 1 lb = 21 548 BTU ; la durée dépend de la puissance du générateur.',
        helpLum: 'Surface de culture par table. La règle 30 / 50 W par pi² s’applique toujours en pieds carrés, même si vous saisissez en pouces ou en mètres.',
        faqDensity: '<li><strong>Pourquoi la règle 30 / 50 W/pi² en pieds carrés ?</strong> La densité lumineuse de référence est définie par pied carré ; même en saisissant en mètres, la surface est convertie en pi² avant calcul.</li>',
        wattsTitle: 'Convertisseur Watts → BTU/h',
        wattsIntro: 'Convertissez la puissance de vos ampoules de culture en BTU/heure pour dimensionner votre climatisation.',
        wattsFormula: 'BTU/h = Watts × 3.41214  |  Tonne réfrig. = BTU/h ÷ 12 000',
        wattsDesc: '1 Watt = 3.41214 BTU/h. Dimensionnez toujours votre A/C à 125 % des BTU générés par vos lampes pour tenir compte de la chaleur de l’air et des équipements.',
        wattsKwhLbl: 'En kWh (par heure)', wattsTonsLbl: 'Tonnes de réfrigération requises',
        wattsHeroDesc: 'Convertissez la puissance de vos lampes en BTU/h pour dimensionner correctement votre système de climatisation.'
      },
      eu: {
        wtAltUnit: 'm³',
        wtPs: 'Plantes (petites, 1,9 L)', wtPm: 'Plantes (moyennes, 5,7 L)', wtPl: 'Plantes (grandes, 9,5 L)',
        wtRule: 'Règle hydroponique : petites plantes 1,9 L, moyennes 5,7 L, grandes 9,5 L par plante.',
        co2Tank: 'kg', co2Gen: 'kW', co2Energy: 'Énergie propane (MJ)', co2EnergyUnit: 'MJ',
        co2Intens: 'Puissance (kW)', co2IntensUnit: 'kW',
        co2Formula: 'Temps (h) = (Réservoir_kg × 50,1 MJ/kg) ÷ (Générateur_kW × 3,6 MJ/h)',
        co2Desc: '1 kg de propane ≈ 50,1 MJ ; la durée dépend de la puissance du générateur en kW. Calculez toujours avant de remplir votre salle.',
        humifRes: 'L/jour à retirer', humifShort: 'L/j', humifChart: 'Modèles A70 → A320 vs charge (L/jour)',
        airTab: 'Ventilation (m³/h)', airHead: "Renouvellement d'Air (m³/h)", airDesc: 'Ventilation',
        airFormula: 'Débit_min (m³/h) = Volume (m³) ÷ 5 min × 60  |  +25% gaine  |  +50% filtre + coudes',
        lumArea: 'm²', lumDensityMin: '323 W/m²', lumDensityOpt: '538 W/m²',
        lumFormula: 'Minimum = Superficie × 323 W/m²  |  Optimal = Superficie × 538 W/m²',
        lumDesc: 'Ampoule horizontale. 323 W/m² = croissance minimum, 538 W/m² = rendement optimal en floraison.',
        advWUnit: 'W/m²', acUnit: 'kW',
        chkReservoirRef: '5,7 L/plante', chkLightingRef: '323/538 W/m²',
        sheetLightingMin: 'Mini (323 W/m²)', sheetLightingOpt: 'Optimal (538 W/m²)',
        sheetArea: 'Surface (m²)', sheetHumif: 'L/j', sheetHeat: 'kW',
        helpCo2: 'Masse de propane disponible (kg). 1 kg ≈ 50,1 MJ ; la durée dépend de la puissance du générateur en kW.',
        helpLum: 'Surface de culture par table. La règle 323 / 538 W par m² s’applique en mètres carrés (équivalent 30 / 50 W/pi²), quelle que soit l’unité de saisie.',
        faqDensity: '<li><strong>Pourquoi la règle 323 / 538 W/m² ?</strong> La densité de référence (30 / 50 W/pi²) est convertie en mètres carrés pour l’affichage européen ; le dimensionnement des lampes reste inchangé.</li>',
        wattsTitle: 'Convertisseur Watts → kW (chaleur)',
        wattsIntro: 'Convertissez la puissance de vos ampoules de culture en kW et kJ/h pour dimensionner votre climatisation.',
        wattsFormula: 'kW = Watts ÷ 1000  |  kJ/h = Watts × 3,6  |  A/C = kW × 1,25',
        wattsDesc: '1 W = 0,001 kW = 3,6 kJ/h. Dimensionnez toujours votre A/C à 125 % de la charge thermique des lampes pour tenir compte de la chaleur de l’air et des équipements.',
        wattsKwhLbl: 'Équivalent (kJ/h)', wattsTonsLbl: 'A/C recommandé (125 %)',
        wattsHeroDesc: 'Convertissez la puissance de vos lampes en kW et kJ/h pour dimensionner correctement votre système de climatisation.'
      }
    },
    ar: {
      us: {
        wtAltUnit: 'لتر',
        wtPs: 'نباتات صغيرة (½ غالون)', wtPm: 'نباتات متوسطة (1.5 غالون)', wtPl: 'نباتات كبيرة (2.5 غالون)',
        wtRule: 'قاعدة الزراعة المائية: نباتات صغيرة ½ غالون، متوسطة 1½، كبيرة 2½ غالون لكل نبتة.',
        co2Tank: 'رطل', co2Gen: 'BTU', co2Energy: 'بروبان مستهلك (رطل/BTU)', co2EnergyUnit: 'كBTU',
        co2Intens: 'كثافة الاستخدام (BTU/ساعة)', co2IntensUnit: 'BTU/ساعة',
        co2Formula: 'الوقت (ساعة) = (الخزان_رطل × 21,548) ÷ مولّد_BTU',
        co2Desc: '1 رطل بروبان ≈ 21,548 وحدة حرارية. احسب دائماً قبل بدء الدورة لتجنب نقص البروبان.',
        humifRes: 'باينت/يوم للإزالة', humifShort: 'باينت/يوم', humifChart: 'طرازات A70 → A320 مقابل الحمل (باينت/يوم)',
        airTab: 'تغيير الهواء CFM', airHead: 'تغيير الهواء CFM', airDesc: 'تهوية CFM',
        airFormula: 'CFM = الحجم (قدم³) ÷ 5 دقائق  |  +25% قنوات  |  +50% فلتر + منعطفات',
        lumArea: 'قدم²', lumDensityMin: '30 واط/قدم²', lumDensityOpt: '50 واط/قدم²',
        lumFormula: 'الحد الأدنى = المساحة × 30 واط/قدم²  |  الأمثل = المساحة × 50 واط/قدم²',
        lumDesc: 'المصباح في وضع أفقي. 30 واط/قدم² للحد الأدنى، 50 واط/قدم² لأمثل إنتاج في مرحلة الإزهار.',
        advWUnit: 'واط/قدم²', acUnit: 'BTU/ساعة',
        chkReservoirRef: '1,5 غالون/نبتة', chkLightingRef: '30/50 واط/قدم²',
        sheetLightingMin: 'الحد الأدنى (30 واط/قدم²)', sheetLightingOpt: 'الأمثل (50 واط/قدم²)',
        sheetArea: 'المساحة (قدم²)', sheetHumif: 'باينت/يوم', sheetHeat: 'BTU/ساعة',
        helpCo2: 'وزن البروبان المتاح بالرطل. 1 رطل = 21,548 BTU؛ وتعتمد مدة التشغيل على قدرة مولّد CO₂.',
        helpLum: 'مساحة الزراعة لكل طاولة. تُطبّق قاعدة 30 / 50 واط لكل قدم² دائماً بالأقدام المربعة حتى لو أدخلت القيم بالأمتار أو البوصات.',
        faqDensity: '<li><strong>لماذا قاعدة 30 / 50 واط/قدم²؟</strong> كثافة الإضاءة المرجعية معرّفة لكل قدم مربع؛ حتى عند الإدخال بالأمتار تُحوّل المساحة إلى قدم² قبل الحساب.</li>',
        wattsTitle: 'محول واط → وحدة حرارية/ساعة',
        wattsIntro: 'حوّل قدرة مصابيح الزراعة من واط إلى BTU/ساعة لتحديد سعة تكييف الهواء المطلوبة.',
        wattsFormula: 'BTU/ساعة = واط × 3.41214  |  طن تبريد = BTU/ساعة ÷ 12 000',
        wattsDesc: '1 واط = 3.41214 وحدة حرارية/ساعة. قم دائماً بتصميم نظام التكييف بسعة 125% من الحرارة الناتجة لمراعاة حرارة الهواء والمعدات.',
        wattsKwhLbl: 'كيلوواط·ساعة (في الساعة)', wattsTonsLbl: 'أطنان التبريد المطلوبة',
        wattsHeroDesc: 'حوّل قدرة مصابيحك من واط إلى BTU/ساعة لتحديد سعة نظام التكييف بدقة.'
      },
      eu: {
        wtAltUnit: 'م³',
        wtPs: 'نباتات صغيرة (1,9 لتر)', wtPm: 'نباتات متوسطة (5,7 لتر)', wtPl: 'نباتات كبيرة (9,5 لتر)',
        wtRule: 'قاعدة الزراعة المائية: نباتات صغيرة 1,9 لتر، متوسطة 5,7 لتر، كبيرة 9,5 لتر لكل نبتة.',
        co2Tank: 'كغ', co2Gen: 'كيلوواط', co2Energy: 'طاقة البروبان (ميغاجول)', co2EnergyUnit: 'ميغاجول',
        co2Intens: 'القدرة (كيلوواط)', co2IntensUnit: 'كيلوواط',
        co2Formula: 'الوقت (ساعة) = (الخزان_كغ × 50.1 ميغاجول/كغ) ÷ (المولّد_كيلوواط × 3.6 ميغاجول/ساعة)',
        co2Desc: '1 كغ بروبان ≈ 50.1 ميغاجول؛ وتعتمد مدة التشغيل على قدرة المولّد بالكيلوواط. احسب دائماً قبل بدء الدورة.',
        humifRes: 'لتر/يوم للإزالة', humifShort: 'لتر/يوم', humifChart: 'طرازات A70 → A320 مقابل الحمل (لتر/يوم)',
        airTab: 'تهوية (م³/ساعة)', airHead: 'تجديد الهواء (م³/ساعة)', airDesc: 'تهوية',
        airFormula: 'التدفق (م³/ساعة) = الحجم (م³) ÷ 5 دقائق × 60  |  +25% قنوات  |  +50% فلتر + منعطفات',
        lumArea: 'م²', lumDensityMin: '323 واط/م²', lumDensityOpt: '538 واط/م²',
        lumFormula: 'الحد الأدنى = المساحة × 323 واط/م²  |  الأمثل = المساحة × 538 واط/م²',
        lumDesc: 'المصباح في وضع أفقي. 323 واط/م² للحد الأدنى، 538 واط/م² لأمثل إنتاج في مرحلة الإزهار.',
        advWUnit: 'واط/م²', acUnit: 'كيلوواط',
        chkReservoirRef: '5,7 لتر/نبتة', chkLightingRef: '323/538 واط/م²',
        sheetLightingMin: 'الحد الأدنى (323 واط/م²)', sheetLightingOpt: 'الأمثل (538 واط/م²)',
        sheetArea: 'المساحة (م²)', sheetHumif: 'لتر/يوم', sheetHeat: 'كيلوواط',
        helpCo2: 'كتلة البروبان المتاحة بالكيلوغرام. 1 كغ ≈ 50.1 ميغاجول؛ وتعتمد مدة التشغيل على قدرة المولّد بالكيلوواط.',
        helpLum: 'مساحة الزراعة لكل طاولة. تُطبّق قاعدة 323 / 538 واط لكل م² (المكافئة 30 / 50 واط/قدم²)، بغض النظر عن وحدة الإدخال.',
        faqDensity: '<li><strong>لماذا قاعدة 323 / 538 واط/م²؟</strong> الكثافة المرجعية (30 / 50 واط/قدم²) محوّلة إلى أمتار مربعة للعرض الأوروبي؛ ويبقى حساب عدد المصابيح كما هو.</li>',
        wattsTitle: 'محول واط → كيلوواط (حرارة)',
        wattsIntro: 'حوّل قدرة مصابيح الزراعة من واط إلى كيلوواط وكيلوجول/ساعة لتحديد سعة تكييف الهواء المطلوبة.',
        wattsFormula: 'كيلوواط = واط ÷ 1000  |  كيلوجول/ساعة = واط × 3.6  |  التكييف = كيلوواط × 1.25',
        wattsDesc: '1 واط = 0.001 كيلوواط = 3.6 كيلوجول/ساعة. صمّم التكييف دائماً بسعة 125% من الحمل الحراري للمصابيح لمراعاة حرارة الهواء والمعدات.',
        wattsKwhLbl: 'ما يعادل (كيلوجول/ساعة)', wattsTonsLbl: 'التكييف الموصى به (125%)',
        wattsHeroDesc: 'حوّل قدرة مصابيحك من واط إلى كيلوواط وكيلوجول/ساعة لتحديد سعة نظام التكييف بدقة.'
      }
    }
  };
  const ut = () => (UNIT_TEXT[lang] || UNIT_TEXT.fr)[unitSys];
  WT_LABELS.fr.eu.formula = 'Volume = L × l × h (cm³) ÷ 1000 = Litres';
  WT_LABELS.ar.eu.formula = 'الحجم = الطول × العرض × الارتفاع (سم³) ÷ 1000 = لتر';

  /* Surface unit for the luminaire total follows the selected table-dimension unit */
  function lumAreaInfo() {
    const u = $('lum-unit') ? $('lum-unit').value : (unitSys === 'eu' ? 'm' : 'po');
    if (u === 'm') return { label: 'm²', key: 'm2', factor: SQM_PER_SQFT, dec: 2 };
    if (u === 'pi') return { label: lang === 'ar' ? '\u0642\u062f\u0645\u00b2' : 'pi\u00b2', key: 'ft2', factor: 1, dec: 1 };
    return { label: lang === 'ar' ? '\u0628\u0648\u0635\u0629\u00b2' : 'po\u00b2', key: 'in2', factor: 144, dec: 1 };
  }
  function setLumAreaLabels() {
    const info = lumAreaInfo();
    qsa('.lum-ubft,.lum-ubft2').forEach((el) => { el.textContent = info.label; });
    return info;
  }

  const CIRCUIT_I18N = {
    fr: { device: 'Appareil', qty: 'Quantit\u00e9', watts: 'Watts max', remove: 'Supprimer cet appareil' },
    ar: { device: '\u062c\u0647\u0627\u0632', qty: '\u0627\u0644\u0643\u0645\u064a\u0629', watts: '\u0648\u0627\u0637 \u0623\u0642\u0635\u0649', remove: '\u062d\u0630\u0641 \u0647\u0630\u0627 \u0627\u0644\u062c\u0647\u0627\u0632' }
  };
  const BTU_I18N = {
    fr: { unit: 'BTU/h', kwh: 'kWh/h', tons: 'tonnes r\u00e9frig.', ac: 'BTU/h ({t} T)', euUnit: 'kW (chaleur)', kjh: 'kJ/h', euAc: 'kW (A/C)', euAlt: '{kw} kW \u00d7 1,25 = {ac} kW' },
    ar: { unit: 'BTU/\u0633\u0627\u0639\u0629', kwh: 'kWh/\u0633\u0627\u0639\u0629', tons: '\u0637\u0646 \u062a\u0628\u0631\u064a\u062f', ac: 'BTU/\u0633\u0627\u0639\u0629 ({t} \u0637\u0646)', euUnit: 'kW (\u062d\u0631\u0627\u0631\u0629)', kjh: 'kJ/\u0633\u0627\u0639\u0629', euAc: 'kW (\u062a\u0643\u064a\u064a\u0641)', euAlt: '{kw} \u0643\u064a\u0644\u0648\u0648\u0627\u0637 \u00d7 1.25 = {ac} \u0643\u064a\u0644\u0648\u0648\u0627\u0637' }
  };
  const COPY_I18N = {
    fr: { label: 'Copier le r\u00e9sultat', done: 'Copi\u00e9 !', fail: 'Copie impossible' },
    ar: { label: '\u0646\u0633\u062e \u0627\u0644\u0646\u062a\u064a\u062c\u0629', done: '\u062a\u0645 \u0627\u0644\u0646\u0633\u062e!', fail: '\u062a\u0639\u0630\u0631 \u0627\u0644\u0646\u0633\u062e' }
  };
  const UI_I18N = {
    fr: {
      morocco: 'Pr\u00e9r\u00e9glage Maroc appliqu\u00e9 (220V / 0,90 MAD)', clearSaved: 'Donn\u00e9es locales effac\u00e9es', 
      share: 'Lien copi\u00e9', shareFail: 'Impossible de copier le lien',
      print: 'Impression...', saveOn: 'Sauvegarde auto: ON', saveOff: 'Sauvegarde auto: OFF',
      scenarioSaved: 'Sc\u00e9nario enregistr\u00e9', scenarioLoaded: 'Sc\u00e9nario charg\u00e9', scenarioEmpty: 'Aucun sc\u00e9nario enregistr\u00e9',
      statusSafe: 'Marge OK', statusWarn: 'Proche de la limite', statusDanger: 'Surcharge',
      copied: 'Fiche copiée', exportOk: 'Export téléchargé', importOk: 'Scénario importé', importFail: 'Fichier invalide',
      qrTitle: 'QR code du lien de partage', qrHint: 'Scannez pour ouvrir cette configuration sur un autre appareil (généré localement).'
    },
    ar: {
      morocco: '\u062a\u0645 \u062a\u0637\u0628\u064a\u0642 \u0625\u0639\u062f\u0627\u062f \u0627\u0644\u0645\u063a\u0631\u0628 (220V / 0.90 \u062f\u0631\u0647\u0645)', clearSaved: '\u062a\u0645 \u0645\u0633\u062d \u0627\u0644\u0628\u064a\u0627\u0646\u0627\u062a \u0627\u0644\u0645\u062d\u0644\u064a\u0629',
      share: '\u062a\u0645 \u0646\u0633\u062e \u0627\u0644\u0631\u0627\u0628\u0637', shareFail: '\u062a\u0639\u0630\u0631 \u0646\u0633\u062e \u0627\u0644\u0631\u0627\u0628\u0637',
      print: '\u062c\u0627\u0631\u064a \u0627\u0644\u0637\u0628\u0627\u0639\u0629...', saveOn: '\u062d\u0641\u0638 \u062a\u0644\u0642\u0627\u0626\u064a: \u062a\u0634\u063a\u064a\u0644', saveOff: '\u062d\u0641\u0638 \u062a\u0644\u0642\u0627\u0626\u064a: \u0625\u064a\u0642\u0627\u0641',
      scenarioSaved: '\u062a\u0645 \u062d\u0641\u0638 \u0627\u0644\u0633\u064a\u0646\u0627\u0631\u064a\u0648', scenarioLoaded: '\u062a\u0645 \u062a\u062d\u0645\u064a\u0644 \u0627\u0644\u0633\u064a\u0646\u0627\u0631\u064a\u0648', scenarioEmpty: '\u0644\u0627 \u064a\u0648\u062c\u062f \u0633\u064a\u0646\u0627\u0631\u064a\u0648 \u0645\u062d\u0641\u0648\u0638',
      statusSafe: '\u0647\u0627\u0645\u0634 \u0622\u0645\u0646', statusWarn: '\u0642\u0631\u064a\u0628 \u0645\u0646 \u0627\u0644\u062d\u062f', statusDanger: '\u062d\u0645\u0644 \u0632\u0627\u0626\u062f',
      copied: '\u062a\u0645 \u0646\u0633\u062e \u0627\u0644\u0645\u0644\u0641',
      exportOk: '\u062a\u0645 \u062a\u0646\u0632\u064a\u0644 \u0627\u0644\u0645\u0644\u0641', importOk: '\u062a\u0645 \u0627\u0633\u062a\u064a\u0631\u0627\u062f \u0627\u0644\u0633\u064a\u0646\u0627\u0631\u064a\u0648', importFail: '\u0645\u0644\u0641 \u063a\u064a\u0631 \u0635\u0627\u0644\u062d',
      qrTitle: '\u0631\u0645\u0632 QR \u0644\u0631\u0627\u0628\u0637 \u0627\u0644\u0645\u0634\u0627\u0631\u0643\u0629', qrHint: '\u0627\u0645\u0633\u062d \u0627\u0644\u0631\u0645\u0632 \u0644\u0641\u062a\u062d \u0647\u0630\u0647 \u0627\u0644\u062a\u0648\u064a\u0644\u0629 \u0639\u0644\u0649 \u062c\u0647\u0627\u0632 \u0622\u062e\u0631 (\u064a\u064f\u0644\u0648\u0651\u062f \u0645\u062d\u0644\u064a\u0627\u064b).'
    }
  };
  const ERR_I18N = {
    fr: {
      positive: (f) => `Valeur invalide \u00ab ${f} \u00bb : saisissez un nombre strictement positif.`,
      non_negative: (f) => `Valeur invalide \u00ab ${f} \u00bb : saisissez un nombre \u2265 0.`,
      percent: (f) => `Valeur invalide \u00ab ${f} \u00bb : le pourcentage doit \u00eatre entre 0 et 100.`,
      too_large: (f) => `Valeur trop \u00e9lev\u00e9e \u00ab ${f} \u00bb : v\u00e9rifiez la saisie.`,
      unit: () => 'Unit\u00e9 ou syst\u00e8me de mesure non reconnu.',
      devices: () => 'Ajoutez au moins un appareil avec quantit\u00e9 et puissance valides.',
      generic: () => 'V\u00e9rifiez les valeurs saisies.'
    },
    ar: {
      positive: (f) => `قيمة غير صالحة « ${f} »: يرجى إدخال عدد أكبر من الصفر.`,
      non_negative: (f) => `قيمة غير صالحة « ${f} »: يرجى إدخال عدد ≥ 0.`,
      percent: (f) => `قيمة غير صالحة « ${f} »: يجب أن تكون النسبة بين 0 و 100.`,
      too_large: (f) => `قيمة كبيرة جداً « ${f} »: يرجى التحقق من الإدخال.`,
      unit: () => 'وحدة القياس غير معروفة.',
      devices: () => 'أضف جهازاً واحداً على الأقل بكمية وقدرة صحيحتين.',
      generic: () => 'يرجى التحقق من القيم المدخلة.'
    }
  };
  const DESIGN_I18N = {
    fr: {
      chipPass: 'Marge OK', chipWarn: 'À surveiller', chipFail: 'Dépassement',
      statusPass: 'Conforme', statusWarn: 'Alertes', statusFail: 'Hors seuil',
      gaugeRes: 'Plantes / capacité réservoir', gaugeHumif: 'Charge déshumidificateur',
      gaugeAir: 'Renouvellement d\'air', gaugeElec: 'Coût mensuel / budget',
      gaugeCircuit: 'Charge sur le disjoncteur', gaugeCool: 'A/C installée / requise',
      noteOk: 'Dans la plage recommandée', noteWarn: 'Proche de la limite', noteFail: 'Dépasse le seuil',
      range: (min, max) => ` (plage autorisée : ${min} à ${max})`,
      fixPositive: ' (saisissez une valeur > 0)', fixNonNegative: ' (saisissez une valeur ≥ 0)',
      fixPercent: ' (saisissez une valeur entre 0 et 100)'
    },
    ar: {
      chipPass: 'هامش آمن', chipWarn: 'يُراقَب', chipFail: 'تجاوز',
      statusPass: 'مطابق', statusWarn: 'تحذيرات', statusFail: 'غير مطابق',
      gaugeRes: 'النباتات / سعة الخزان', gaugeHumif: 'حمل مزيل الرطوبة',
      gaugeAir: 'تجديد الهواء', gaugeElec: 'التكلفة الشهرية / الميزانية',
      gaugeCircuit: 'الحمل على القاطع', gaugeCool: 'التكييف المركّب / المطلوب',
      noteOk: 'ضمن المدى الموصى به', noteWarn: 'قريب من الحد', noteFail: 'يتجاوز الحد',
      range: (min, max) => ` (المدى المسموح: ${min} إلى ${max})`,
      fixPositive: ' (أدخل قيمة أكبر من 0)', fixNonNegative: ' (أدخل قيمة ≥ 0)',
      fixPercent: ' (أدخل نسبة بين 0 و 100)'
    }
  };
  const CHIP_MAP = {
    wt: 'reservoir', humif: 'dehumidifier', air: 'ventilation', lum: 'lighting',
    elec: 'tariff', circuit: 'circuit', btu: 'cooling', check: '__overall__'
  };
  const FIELD_LABELS = HC.FIELD_LABELS;

  const SHEET_I18N = {
    fr: {
      groups: { room: 'Salle de culture', reservoir: 'Réservoir & plants', lighting: 'Éclairage', energy: 'Énergie & coût', climate: 'Climat & CO₂', electrical: 'Distribution électrique' },
      rows: {
        dimensions: 'Dimensions', area: 'Surface', volume: 'Volume', walls: 'Murs + sol',
        resVolume: 'Capacité', litres: 'Équivalent litres', plantsSmall: 'Plantes petite taille', plantsMedium: 'Plantes taille moyenne', plantsLarge: 'Plantes grande taille',
        areaSqFt: 'Surface (pi²)', lampWatt: 'Puissance lampe', lamps: 'Lampes', lumMin: 'Mini (30 W/pi²)', lumOpt: 'Optimal (50 W/pi²)',
        kwh: 'Consommation', costDay: 'Coût / jour', costMonth: 'Coût / mois', costYear: 'Coût / an', tariff: 'Tarif',
        air: 'Renouvellement', air25: 'Avec +25% gaines', air50: 'Avec +50% filtres', humidifierLoad: 'Charge déshumidificateur', recommendedModel: 'Modèle conseillé',
        heatBtu: 'Chaleur lamps', acRequired: 'A/C requis (125%)', acInstalled: 'A/C installé', co2Hours: 'CO₂ autonomie', co2Days: 'CO₂ jours',
        voltage: 'Tension', totalW: 'Puissance totale', amp100: 'Courant (100%)', breaker: 'Disjoncteur'
      },
      status: { pass: 'CONFORME', warn: 'À VÉRIFIER', fail: 'NON CONFORME' },
      empty: '—'
    },
    ar: {
      groups: { room: 'غرفة الزراعة', reservoir: 'الخزان والنباتات', lighting: 'الإضاءة', energy: 'الطاقة والتكلفة', climate: 'المناخ وCO₂', electrical: 'التوزيع الكهربائي' },
      rows: {
        dimensions: 'الأبعاد', area: 'المساحة', volume: 'الحجم', walls: 'الجدران + الأرض',
        resVolume: 'السعة', litres: 'بالليتر', plantsSmall: 'نباتات صغيرة', plantsMedium: 'نباتات متوسطة', plantsLarge: 'نباتات كبيرة',
        areaSqFt: 'المساحة (قدم²)', lampWatt: 'قدرة المصباح', lamps: 'عدد المصابيح', lumMin: 'الحد الأدنى (30 واط/قدم²)', lumOpt: 'الأمثل (50 واط/قدم²)',
        kwh: 'الاستهلاك', costDay: 'التكلفة / يوم', costMonth: 'التكلفة / شهر', costYear: 'التكلفة / سنة', tariff: 'التعرفة',
        air: 'تجديد الهواء', air25: 'مع +25% قنوات', air50: 'مع +50% مرشحات', humidifierLoad: 'حمل مزيل الرطوبة', recommendedModel: 'الطراز المقترح',
        heatBtu: 'حرارة المصابيح', acRequired: 'التكييف المطلوب (125%)', acInstalled: 'التكييف المركّب', co2Hours: 'استقلالية CO₂', co2Days: 'أيام CO₂',
        voltage: 'الجهد', totalW: 'القدرة الإجمالية', amp100: 'التيار (100%)', breaker: 'القاطع'
      },
      status: { pass: 'مطابق', warn: 'يحتاج تحققاً', fail: 'غير مطابق' },
      empty: '—'
    }
  };
  const CHECK_I18N = {
    fr: {
      names: {
        circuit: 'Charge continue du circuit (règle des 80 %)',
        ventilation: 'Renouvellement d\'air de la salle',
        dehumidifier: 'Capacité du déshumidificateur',
        reservoir: 'Réservoir vs nombre de plantes',
        lighting: 'Densité lumineuse',
        cooling: 'Capacité A/C vs charge thermique',
        tariff: 'Tarif électrique (ONEE Maroc)'
      },
      status: { pass: 'OK', warn: 'LIMITE', fail: 'ALERTE' },
      overall: { pass: 'INSTALLATION CONFORME', warn: 'POINTS À VÉRIFIER', fail: 'NON CONFORME' },
      threshold: 'Seuil', measured: 'Mesuré'
    },
    ar: {
      names: {
        circuit: 'حمل الدائرة المستمر (قاعدة 80%)',
        ventilation: 'تجديد هواء الغرفة',
        dehumidifier: 'سعة مزيل الرطوبة',
        reservoir: 'الخزان مقابل عدد النباتات',
        lighting: 'كثافة الإضاءة',
        cooling: 'سعة التكييف مقابل الحمل الحراري',
        tariff: 'تعرفة الكهرباء (ONEE المغرب)'
      },
      status: { pass: 'سليم', warn: 'حدّي', fail: 'تحذير' },
      overall: { pass: 'المنشأة مطابقة', warn: 'نقاط تحتاج تحققاً', fail: 'غير مطابقة' },
      threshold: 'الحد', measured: 'القيمة'
    }
  };

  const HELP_I18N = {
    fr: {
      'wt-l': 'Dimensions intérieures du réservoir. En mode US, saisissez des pouces ; en mode EU, des centimètres. Le volume est calculé avant la marge de remplissage.',
      'co2-res': 'Poids de propane disponible (lb). 1 lb = 21 548 BTU ; la durée dépend de la puissance du générateur.',
      'hum-plants': 'Nombre total de plantes en culture. Utilisé avec l’eau par plante pour estimer la transpiration quotidienne.',
      'hum-runoff': 'Pourcentage d’eau d’irrigation qui s’écoule hors du bac et ne s’évapore pas dans la salle.',
      'air-l': 'Longueur, largeur et hauteur intérieures de la salle. Le renouvellement complet est calculé selon la durée configurée dans Paramètres avancés.',
      'lum-w': 'Surface de culture par table. La règle 30 / 50 W par pi² s’applique toujours en pieds carrés, même si vous saisissez en mètres.',
      'el-rate': 'Tarif en MAD/kWh. Par défaut 0,0901 MAD/kWh (ONEE résidentiel) ; le préréglage Maroc utilise 0,90 MAD/kWh, à adapter à votre facture.',
      'circ-volt': 'Tension nominale du circuit (220 V au Maroc). Le calibre retenu suit la règle des 80 % de charge continue.',
      'btus-watt': 'Puissance électrique convertie en chaleur (1 W = 3,41214 BTU/h). Prévoyez 125 % de marge pour le dimensionnement A/C.',
      'chk-ac-btu': 'Capacité de climatisation déjà installée, comparée au besoin calculé (125 % de la charge thermique des lampes).'
    },
    ar: {
      'wt-l': 'الأبعاد الداخلية للخزان. في النظام الأمريكي أدخل البوصات، وفي النظام الأوروبي السنتيمترات. يُحسب الحجم قبل هامش التعبئة.',
      'co2-res': 'وزن البروبان المتاح بالرطل. 1 رطل = 21,548 BTU؛ وتعتمد مدة التشغيل على قدرة مولّد CO₂.',
      'hum-plants': 'إجمالي عدد النباتات. يُستخدم مع كمية الماء لكل نبتة لتقدير التعرق اليومي.',
      'hum-runoff': 'نسبة ماء الري التي تصرف خارج الحوض ولا تتبخر داخل الغرفة.',
      'air-l': 'الطول والعرض والارتفاع الداخلي للغرفة. يُحسب تجديد الهواء الكامل حسب المدة المضبوطة في الإعدادات المتقدمة.',
      'lum-w': 'مساحة الزراعة لكل طاولة. تُطبّق قاعدة 30 / 50 واط لكل قدم² دائماً بالأقدام المربعة حتى لو أدخلت القيم بالأمتار.',
      'el-rate': 'التعرفة بالدرهم لكل kWh. الافتراضي 0.0901 درهم (ONEE المنزلي)؛ وضبط المغرب يستخدم 0.90 درهم، وعدّله حسب فاتورتك.',
      'circ-volt': 'الجهد الاسمي للدائرة (220 فولت بالمغرب). يُختار القاطع وفق قاعدة 80% للحمل المستمر.',
      'btus-watt': 'القدرة الكهربائية المحوّلة إلى حرارة (1 واط = 3.41214 BTU/ساعة). احسب التكييف بسعة 125% من الحمل الحراري.',
      'chk-ac-btu': 'سعة التكييف المركّبة، وتُقارن بالحاجة المحسوبة (125% من الحرارة الناتجة عن المصابيح).'
    }
  };
  const WHATSNEW_I18N = {
    fr: `<p><strong>Hydroponicalcs 1.3.3 — unités EU complètes</strong></p>
      <ul class="modal-list">
        <li><strong>Aucune unité US figée en mode EU</strong> : réservoir (L, m³, cm³), CO₂ (kg, kW, MJ), déshumidificateur (L/j), ventilation (m³/h), éclairage (m², W/m²), conformité, graphiques, aide et Fiche Projet basculent tous ensemble.</li>
        <li><strong>Conversion cohérente US ↔ EU</strong> : dimensions, propane, générateur, climatisation et densités lumineuses sont convertis à chaque changement de système, sans toucher aux formules de calcul.</li>
        <li><strong>CSP &amp; graphiques</strong> : 17 vues Chart.js locales, zéro style en ligne sur les <code>&lt;canvas&gt;</code>, aucune requête externe.</li>
      </ul>`,
    ar: `<p><strong>هيدروبونيكالكس 1.3.3 — الوحدات الأوروبية الكاملة</strong></p>
      <ul class="modal-list">
        <li><strong>لا وحدات أمريكية ثابتة في الوضع الأوروبي</strong>: الخزان (لتر، م³، سم³)، CO₂ (كغ، كيلوواط، ميغاجول)، مزيل الرطوبة (لتر/يوم)، التهوية (م³/ساعة)، الإضاءة (م²، واط/م²)، فحوص التوافق والرسوم والمساعدة وملف المشروع تتبّع جميعها النظام النشط.</li>
        <li><strong>تحويل متناسق US ↔ EU</strong>: تُحوّل الأبعاد والبروبان وقدرة المولّد والتكييف وكثافة الإضاءة عند كل تبديل، من دون تعديل معادلات الحساب.</li>
        <li><strong>امتثال CSP والرسوم</strong>: 17 عرضاً بـ Chart.js محلياً، بلا أي نمط مضمّن على <code>&lt;canvas&gt;</code> أو طلب خارجي.</li>
      </ul>`
  };
  const WHATSNEW_KEY = 'hc-whatsnew-v1.3.3';
  const FAQ_I18N = {
    fr: `<p><strong>Questions fréquentes</strong></p>
      <ul class="modal-list">
        <li><strong>Pourquoi 21 548 BTU/lb pour le propane ?</strong> C'est le pouvoir calorifique inférieur retenu pour le propane ; 22 000 BTU/lb est une arrondie courante qui surestime l'autonomie CO₂.</li>
        <li><strong>Pourquoi la règle 30 / 50 W/pi² en pieds carrés ?</strong> La densité lumineuse de référence est définie par pied carré ; même en saisissant en mètres, la surface est convertie en pi² avant calcul.</li>
        <li><strong>Quelle tarif électrique choisir ?</strong> Le défaut est 0,0901 MAD/kWh (ONEE résidentiel). Le préréglage Maroc propose 0,90 MAD/kWh : ajustez-le à votre facture réelle ou utilisez les Paramètres avancés.</li>
        <li><strong>Les résultats sont-ils envoyés sur un serveur ?</strong> Non. Tous les calculs, exports, QR codes et sauvegardes s'exécutent localement dans votre navigateur, sans compte ni connexion externe.</li>
        <li><strong>Les contrôles remplacent-ils un électricien ?</strong> Non : ils servent au prédimensionnement. Faites valider le tableau électrique, la ventilation et le CO₂ par un professionnel agréé.</li>
        <li><strong>Les graphiques chargent-ils une bibliothèque externe ?</strong> Non : Chart.js 4.5.1 (MIT) est servi depuis le même domaine dans <code>assets/vendor/</code> et mis en cache hors-ligne, sans aucun appel CDN.</li>
      </ul>
      <p><a class="modal-link" href="https://daelmed.ma/" target="_blank" rel="noopener noreferrer">Contacter DAELMED pour un conseil ou un devis ↗</a></p>`,
    ar: `<p><strong>الأسئلة الشائعة</strong></p>
      <ul class="modal-list">
        <li><strong>لماذا 21,548 BTU/رطل للبروبان؟</strong> وهي القيمة الحرارية الدنيا المعتمدة للبروبان؛ أما 22,000 BTU/رطل فتقريب شائع يبالغ في تقدير استقلالية CO₂.</li>
        <li><strong>لماذا قاعدة 30 / 50 واط لكل قدم²؟</strong> كثافة الإضاءة المرجعية معرّفة بالقدم المربع؛ حتى عند الإدخال بالأمتار تُحوّل المساحة إلى أقدام مربعة قبل الحساب.</li>
        <li><strong>ما التعرفة الكهربائية المناسبة؟</strong> الافتراضي 0.0901 درهم/kWh (ONEE المنزلي)، وضبط المغرب يقترح 0.90 درهم: عدّلها وفق فاتورتك الفعلية أو من الإعدادات المتقدمة.</li>
        <li><strong>هل تُرسل النتائج إلى خادم؟</strong> لا. جميع الحسابات والتصديرات ورموز QR والحفظ تتم محلياً في متصفحك دون حساب أو اتصال خارجي.</li>
        <li><strong>هل تغني الفحوصات عن مهندس أو كهربائي؟</strong> لا، هي للتصميم المبدئي فقط؛ يُرجى اعتماد التركيب الكهربائي والتهوية وCO₂ من مختص مرخص.</li>
        <li><strong>هل تُحمّل الرسوم البيانية مكتبة خارجية؟</strong> لا: Chart.js 4.5.1 (MIT) يُقدَّم من نفس النطاق داخل <code>assets/vendor/</code> ويُحفظ للتشغيل دون اتصال، بلا أي طلب إلى CDN.</li>
      </ul>
      <p><a class="modal-link" href="https://daelmed.ma/" target="_blank" rel="noopener noreferrer">اطلب استشارة أو عرض سعر من DAELMED ↗</a></p>`
  };

  /* ---------- Validation UX ---------- */
  function errorHost(section) {
    const panel = $('s-' + section);
    if (panel) return panel.querySelector('.card:not(.card-result)');
    const anchor = $({ 'rev-elec': 'rev-budget', 'rev-circuit': 'rev-breaker' }[section]);
    return anchor ? anchor.closest('.reverse-card') : null;
  }
  function showError(section, err, ids = []) {
    const card = errorHost(section);
    if (!card) return;
    let box = card.querySelector('.field-error');
    if (!box) {
      box = document.createElement('div');
      box.className = 'field-error';
      box.setAttribute('role', 'alert');
      card.appendChild(box);
    }
    const f = FIELD_LABELS[lang][err.field] || err.field || '';
    const dict = ERR_I18N[lang];
    const d = DESIGN_I18N[lang];
    const el = ids.map($).find(Boolean);
    const min = el && el.getAttribute('min');
    const max = el && el.getAttribute('max');
    let hint = (min && max) ? d.range(min, max) : '';
    if (!hint) {
      const spec = HC.SCHEMA && HC.SCHEMA[err.field];
      if (spec && spec.kind === 'percent') hint = d.fixPercent;
      else if (spec && spec.kind === 'positive') hint = d.fixPositive;
      else if (spec && spec.kind === 'non_negative') hint = d.fixNonNegative;
    }
    box.textContent = (dict[err.code] || dict.generic)(f) + hint;
    box.hidden = false;
    ids.forEach((id) => { const el = $(id); if (el) el.setAttribute('aria-invalid', 'true'); });
  }

  function clearError(section, ids = []) {
    const card = errorHost(section);
    const box = card && card.querySelector('.field-error');
    if (box) { box.textContent = ''; box.hidden = true; }
    ids.forEach((id) => { const el = $(id); if (el) el.removeAttribute('aria-invalid'); });
  }

  const AR_UNITS = {
    'pi²': '\u0642\u062f\u0645\u00b2', 'pi³': '\u0642\u062f\u0645\u00b3',
    'po²': '\u0628\u0648\u0635\u0629\u00b2', 'po³': '\u0628\u0648\u0635\u0629\u00b3',
    'cm³': '\u0633\u0645\u00b3', 'm²': '\u0645\u00b2', 'm³': '\u0645\u00b3',
    'ft': '\u0642\u062f\u0645', 'L': '\u0644\u062a\u0631', 'gal': '\u063a\u0627\u0644\u0648\u0646',
    'pt/j': '\u0628\u0627\u064a\u0646\u062a/\u064a\u0648\u0645',
    'BTU/h': 'BTU/\u0633\u0627\u0639\u0629', 'kBTU/h': 'kBTU/\u0633\u0627\u0639\u0629'
  };
  const arUnit = (s) => (lang === 'ar' && AR_UNITS[s]) ? AR_UNITS[s] : s;

  function safe(key, ids, fn, render) {
    try {
      const result = fn();
      if (lang === 'ar') {
        ['volLabel', 'cfmLabel', 'aUnit', 'vUnit', 'volUnit', 'secLabel'].forEach((k) => {
          if (typeof result[k] === 'string') result[k] = arUnit(result[k]);
        });
      }
      render(result);
      LAST[key] = result;
      clearError(key, ids);
    } catch (err) {
      delete LAST[key];
      if (err instanceof HC.ValidationError) showError(key, err, ids);
      else { console.error(err); showError(key, { code: 'generic' }, ids); }
    }
  }

  /* ---------- Theme ---------- */
  function systemTheme() {
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  }
  function resolveTheme(pref) { return pref === 'auto' ? systemTheme() : (pref === 'light' ? 'light' : 'dark'); }
  function applyTheme(pref, persist = true) {
    themePref = (pref === 'light' || pref === 'auto') ? pref : 'dark';
    const resolved = resolveTheme(themePref);
    document.documentElement.setAttribute('data-theme', resolved);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', resolved === 'light' ? '#eef3f1' : '#0e141b');
    qsa('.theme-btn').forEach((b) => {
      const active = b.dataset.theme === themePref;
      b.classList.toggle('active', active);
      b.setAttribute('aria-pressed', String(active));
    });
    if (persist && canStore) try { localStorage.setItem(THEME_KEY, themePref); } catch (_) {}
    if (window.HCCharts) window.HCCharts.refresh();
  }
  function initTheme() {
    let pref = 'dark';
    try { pref = localStorage.getItem(THEME_KEY) || 'dark'; } catch (_) {}
    applyTheme(pref, false);
    if (window.matchMedia) {
      const mq = window.matchMedia('(prefers-color-scheme: light)');
      const onChange = () => { if (themePref === 'auto') applyTheme('auto', false); };
      if (mq.addEventListener) mq.addEventListener('change', onChange); else if (mq.addListener) mq.addListener(onChange);
    }
  }

  /* ---------- Preferences & URL state ---------- */
  function readPrefs() {
    if (!canStore) return null;
    try { return JSON.parse(localStorage.getItem(STORE_KEY) || 'null'); } catch (_) { return null; }
  }
  function writePrefs() {
    if (!canStore || !saveEnabled) return;
    try {
      const values = {};
      qsa('[data-recalc]').forEach((el) => { if (el.id && !el.readOnly) values[el.id] = el.value; });
      const devices = qsa('.circ-device').map((row) => { const q = row.querySelector('[id^="circ-qty-"]'); const w = row.querySelector('[id^="circ-watts-"]'); return [q ? q.value : '1', w ? w.value : '0']; });
      localStorage.setItem(STORE_KEY, JSON.stringify({ v: 2, lang, unitSys, tab: currentTab, values, devices }));
    } catch (_) {}
  }
  let saveTimer = null;
  function scheduleSave() { clearTimeout(saveTimer); saveTimer = setTimeout(writePrefs, 250); }
  function setSaveEnabled(on, persist = true) {
    saveEnabled = !!on;
    if (persist && canStore) try { localStorage.setItem(SAVE_KEY, saveEnabled ? '1' : '0'); } catch (_) {}
    const btn = $('btn-toggle-save');
    if (btn) {
      const key = saveEnabled ? 'saveOn' : 'saveOff';
      const t = UI_I18N[lang][key];
      btn.dataset.fr = UI_I18N.fr[key];
      btn.dataset.ar = UI_I18N.ar[key];
      btn.setAttribute('aria-pressed', String(saveEnabled));
      const span = btn.querySelector('.tl');
      if (span) { span.dataset.fr = UI_I18N.fr[key]; span.dataset.ar = UI_I18N.ar[key]; span.textContent = t; }
      else { btn.textContent = t; }
    }
    if (!saveEnabled && canStore) try { localStorage.removeItem(STORE_KEY); } catch (_) {}
  }
  function showToolStatus(msg) { const el = $('tool-status'); if (!el) return; el.textContent = msg; clearTimeout(showToolStatus._t); showToolStatus._t = setTimeout(() => { if (el.textContent === msg) el.textContent = ''; }, 2200); }
  function restorePrefs(prefs) {
    if (!prefs || (prefs.v !== 1 && prefs.v !== 2)) return;
    if (prefs.unitSys === 'us' || prefs.unitSys === 'eu') unitSys = prefs.unitSys;
    if (prefs.tab && $('s-' + prefs.tab)) currentTab = prefs.tab;
    if (Array.isArray(prefs.devices) && prefs.devices.length) {
      $('circ-devices').innerHTML = prefs.devices.map((d, i) => deviceRow(i + 1, d[0] ?? 1, d[1] ?? 0)).join('');
      circCount = prefs.devices.length;
    }
    if (prefs.values && typeof prefs.values === 'object') {
      Object.entries(prefs.values).forEach(([id, val]) => {
        const el = $(id);
        if (el && !el.readOnly && (el.tagName === 'INPUT' || el.tagName === 'SELECT')) el.value = String(val);
      });
    }
  }

  function syncUrlState() {
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('lang', lang);
      url.searchParams.set('tab', currentTab);
      url.searchParams.set('unit', unitSys);
      url.searchParams.set('theme', themePref);
      url.searchParams.delete('s');
      window.history.replaceState(null, '', url.pathname + '?' + url.searchParams.toString() + url.hash);
    } catch (_) { /* file:// or restricted context */ }
  }

  /* ---------- Language & units ---------- */

  function applyStaticI18n(doRecalc = true) {
    qsa('[data-fr]').forEach((el) => {
      const v = el.getAttribute('data-' + lang);
      if (v !== null && el.textContent !== v) el.textContent = v;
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
    if (currentTab === 'air') setTxt('hsub', AIR_LABELS[lang][unitSys].intro);
    else if (d) setTxt('hsub', d[lang] || d.fr);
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
    qsa('.btn-copy').forEach((b) => {
      b.textContent = COPY_I18N[lang].label;
      b.classList.remove('copied');
    });
    qsa('.help-btn').forEach((b) => b.setAttribute('aria-label', lang === 'ar' ? 'مساعدة' : 'Aide'));
    qsa('.circ-device').forEach((dev, i) => {
      const t = CIRCUIT_I18N[lang];
      setTxt('circ-title-' + (i + 1), t.device + ' ' + (i + 1));
      const lbls = dev.querySelectorAll('.circ-lbl');
      if (lbls[0]) lbls[0].textContent = t.qty;
      if (lbls[1]) lbls[1].textContent = t.watts;
      const rm = dev.querySelector('.circ-remove');
      if (rm) rm.setAttribute('aria-label', t.remove);
    });
    // Re-render localized validation messages if visible
    if (LAST.humif) renderHumif(LAST.humif);
    refreshIndicators();
    if (doRecalc) recalcAll();
  }

  function applyUnitLabels() {
    const u = ut();
    const wt = WT_LABELS[lang][unitSys];
    qsa('.wt-unit-lbl').forEach((el) => { el.textContent = wt.lbl; });
    setTxt('wt-dim-head', wt.head);
    setTxt('wt-res-unit', wt.res);
    setTxt('wt-alt-label', wt.alt);
    setTxt('wt-dim-label', wt.dim);
    setTxt('wt-formula-code', wt.formula);
    setTxt('wt-formula-desc', u.wtRule);
    setTxt('wt-intro', wt.intro);
    setTxt('wt-ps-label', u.wtPs);
    setTxt('wt-pm-label', u.wtPm);
    setTxt('wt-pl-label', u.wtPl);

    qsa('.co2-res-unit').forEach((el) => { el.textContent = u.co2Tank; });
    qsa('.co2-gen-unit').forEach((el) => { el.textContent = u.co2Gen; });
    setTxt('co2-kbtu-label', u.co2Energy);
    setTxt('co2-intens-label', u.co2Intens);
    setTxt('co2-formula-code', u.co2Formula);
    setTxt('co2-formula-desc', u.co2Desc);
    const co2Res = $('co2-res'), co2Gen = $('co2-gen');
    if (co2Res) co2Res.placeholder = unitSys === 'eu' ? '2.27' : '5';
    if (co2Gen) co2Gen.placeholder = unitSys === 'eu' ? '2.93' : '10000';

    setTxt('hum-res-unit', u.humifRes);
    setTxt('hum-chart-title', u.humifChart);
    const numLbl = (n) => lang === 'fr' ? fmt(n, 1).replace('.', ',') : fmt(n, 1);
    const models = (CFG.DEHUMIDIFIER_MODELS || []).map((m) => `${m.id}=${numLbl(unitSys === 'eu' ? m.capacity * pintToL() : m.capacity)}`).join(', ');
    setTxt('hum-formula-desc', lang === 'ar'
      ? `الطرازات: ${models} ${u.humifShort}. اختر حسب الحمل المحسوب.`
      : `Modèles : ${models} ${u.humifShort}. Choisissez selon votre charge calculée.`);

    const air = AIR_LABELS[lang][unitSys];
    setTxt('air-intro', air.intro);
    qsa('.air-unit-lbl').forEach((el) => { el.textContent = unitSys === 'us' ? 'ft' : 'm'; });
    setTxt('air-dim-label', lang === 'ar'
      ? (unitSys === 'us' ? '\u0623\u0628\u0639\u0627\u062f \u0627\u0644\u063a\u0631\u0641\u0629 (\u0642\u062f\u0645)' : '\u0623\u0628\u0639\u0627\u062f \u0627\u0644\u063a\u0631\u0641\u0629 (\u0645\u062a\u0631)')
      : (unitSys === 'us' ? 'DIMENSIONS SALLE (pieds)' : 'DIMENSIONS SALLE (m\u00e8tres)'));
    setTxt('air-vol-label', air.vol);
    setTxt('air-res-code', air.code);
    setTxt('air-tab-title', u.airTab);
    setTxt('air-head-title', u.airHead);
    setTxt('air-formula-code', u.airFormula);
    if (currentTab === 'air') setTxt('hsub', air.intro);

    const s = SUP_LABELS[lang][unitSys];
    qsa('.sup-unit-lbl').forEach((el) => { el.textContent = s.len; });
    setTxt('sup-area-unit', s.area);
    setTxt('sup-vol-label', s.vol);
    setTxt('sup-peri-label', s.peri);
    setTxt('sup-walls-label', s.walls);
    setTxt('sup-formula-desc', s.desc);

    setLumAreaLabels();
    setTxt('lum-formula-code', u.lumFormula);
    setTxt('lum-formula-desc', u.lumDesc);
    qsa('.adv-wmin-unit,.adv-wopt-unit').forEach((el) => { el.textContent = u.advWUnit; });
    qsa('.ac-btu-unit').forEach((el) => { el.textContent = u.acUnit; });
    const wMin = $('adv-wmin'), wOpt = $('adv-wopt'), ac = $('chk-ac-btu');
    if (wMin) { wMin.min = unitSys === 'eu' ? '54' : '5'; wMin.max = unitSys === 'eu' ? '2152' : '200'; }
    if (wOpt) { wOpt.min = unitSys === 'eu' ? '54' : '5'; wOpt.max = unitSys === 'eu' ? '3229' : '300'; }
    if (ac) ac.step = unitSys === 'eu' ? '0.01' : '1';

    qsa('.watts-title').forEach((el) => { el.textContent = u.wattsTitle; });
    qsa('.watts-intro').forEach((el) => { el.textContent = u.wattsIntro; });
    qsa('.watts-formula-code').forEach((el) => { el.textContent = u.wattsFormula; });
    qsa('.watts-formula-desc').forEach((el) => { el.textContent = u.wattsDesc; });
    qsa('.watts-kwh-lbl').forEach((el) => { el.textContent = u.wattsKwhLbl; });
    qsa('.watts-tons-lbl').forEach((el) => { el.textContent = u.wattsTonsLbl; });
    if (currentTab === 'watts') setTxt('hsub', u.wattsHeroDesc);
  }

  function setLang(l, updateUrl = true) {
    if (l !== 'fr' && l !== 'ar') return;
    lang = l;
    applyStaticI18n(false);
    applyUnitLabels();
    recalcAll();
    if (updateUrl) syncUrlState();
    scheduleSave();
  }

  function convertDimInputs(from, to) {
    if (from === to) return;
    const conv = (ids, factor, dec) => ids.forEach((id) => {
      const el = $(id);
      if (!el) return;
      const v = Number(el.value);
      if (!Number.isFinite(v) || v <= 0) return;
      el.value = String(Number((v * factor).toFixed(dec)));
    });
    const toMetric = to === 'eu';
    conv(['wt-l', 'wt-w', 'wt-h'], toMetric ? 2.54 : 1 / 2.54, toMetric ? 0 : 1);
    conv(['air-l', 'air-w', 'air-h', 'sup-w', 'sup-l', 'sup-h'], toMetric ? 0.3048 : 1 / 0.3048, 2);
    const lumUnit = $('lum-unit');
    if (lumUnit) {
      const cur = lumUnit.value;
      const target = toMetric ? 'm' : 'po';
      const toM = { po: 0.0254, pi: 0.3048, m: 1 };
      const fromM = { po: 1 / 0.0254, pi: 1 / 0.3048, m: 1 };
      if (cur !== target && toM[cur] && fromM[target]) {
        const factor = toM[cur] * fromM[target];
        conv(['lum-w', 'lum-l'], factor, toMetric ? 2 : 1);
        lumUnit.value = target;
      }
    }
    // Propane tank, generator power, A/C capacity and lighting densities follow the system
    conv(['co2-res'], toMetric ? KG_PER_LB : LB_PER_KG, 2);
    conv(['co2-gen', 'chk-ac-btu'], toMetric ? 1 / BTU_PER_KW : BTU_PER_KW, 2);
    conv(['adv-wmin', 'adv-wopt'], toMetric ? SQFT_PER_SQM : 1 / SQFT_PER_SQM, 0);
  }
  function setUnits(sys) {
    if (sys !== 'us' && sys !== 'eu') return;
    if (sys !== unitSys) convertDimInputs(unitSys, sys);
    unitSys = sys;
    qsa('.unit-btn').forEach((b) => {
      const active = b.dataset.unit === sys;
      b.classList.toggle('active', active);
      b.setAttribute('aria-pressed', String(active));
    });
    applyUnitLabels();
    recalcAll();
    syncUrlState();
    scheduleSave();
  }

  function recalcUnits() {
    calcWT(); calcAir(); calcSup(); calcBTU(); lumCalc();
  }

  function applyAdvanced() {
    const wFactor = unitSys === 'eu' ? 1 / SQFT_PER_SQM : 1;
    CFG = HC.withConstants({
      WATTS_MIN_PER_SQFT: num('adv-wmin') * wFactor,
      WATTS_OPT_PER_SQFT: num('adv-wopt') * wFactor,
      AIR_CHANGE_MIN: num('adv-air'),
      PINTS_PER_LITRE: num('adv-pint'),
      PROPANE_BTU_PER_LB: num('adv-propane'),
      BREAKER_SAFETY_FACTOR: num('adv-safety')
    });
  }
  function resetAdvanced() {
    const defs = HC.CONSTANTS;
    const wFactor = unitSys === 'eu' ? SQFT_PER_SQM : 1;
    const set = (id, v) => { const el = $(id); if (el) el.value = String(v); };
    set('adv-wmin', Math.round(defs.WATTS_MIN_PER_SQFT * wFactor));
    set('adv-wopt', Math.round(defs.WATTS_OPT_PER_SQFT * wFactor));
    set('adv-air', defs.AIR_CHANGE_MIN); set('adv-pint', defs.PINTS_PER_LITRE);
    set('adv-propane', defs.PROPANE_BTU_PER_LB); set('adv-safety', defs.BREAKER_SAFETY_FACTOR);
    recalcAll(); syncUrlState(); scheduleSave();
  }
  /* ---------- Chart.js integration (v1.3.3) ---------- */
  const CHART_INPUT_IDS = ['hum-plants', 'co2-res', 'co2-gen', 'sup-w', 'sup-l', 'sup-h',
    'lum-trays', 'lum-w', 'lum-l', 'rev-budget', 'rev-breaker', 'rev-volt2', 'chk-ac-btu', 'el-rate'];
  function chartContext() {
    const inputs = {};
    CHART_INPUT_IDS.forEach((id) => { const el = $(id); if (el) inputs[id] = el.value; });
    return {
      lang, unitSys, LAST, CFG, inputs,
      compliance: LAST.compliance || currentCompliance(),
      actions: {
        showHumifModel(id) {
          const rec = $('hum-rec');
          if (rec) { rec.classList.remove('chart-pulse'); void rec.offsetWidth; rec.classList.add('chart-pulse'); }
          showToolStatus(id + ' · ' + (lang === 'ar' ? 'طراز محدد' : 'modèle sélectionné'));
        },
        setRevBreaker(size) {
          const el = $('rev-breaker');
          if (!el) return;
          el.value = String(size);
          reverseCirc();
          syncCharts();
          syncUrlState();
          scheduleSave();
        },
        jumpCheck(id) {
          show('check');
          const item = id && document.querySelector('.check-item[data-check="' + id + '"]');
          if (item) item.classList.add('is-active');
        },
        cyclePlanField() {
          const ids = ['sup-w', 'sup-l', 'sup-h'];
          const idx = ids.findIndex((id) => document.activeElement && document.activeElement.id === id);
          const el = $(ids[(idx + 1) % ids.length]);
          if (el) el.focus();
        }
      }
    };
  }
  function syncCharts() {
    if (window.HCCharts) window.HCCharts.updateAll();
  }
  // Load the local Chart.js bundle after first paint so the core calculators stay fast.
  function loadCharts() {
    if (window.Chart && window.HCCharts) {
      window.HCCharts.init(chartContext);
      syncCharts();
      return;
    }
    const vendor = document.createElement('script');
    vendor.src = 'assets/vendor/chart.umd.js';
    vendor.onload = () => {
      const module = document.createElement('script');
      module.src = 'assets/charts.js';
      module.onload = () => { window.HCCharts.init(chartContext); syncCharts(); };
      document.head.appendChild(module);
    };
    document.head.appendChild(vendor);
  }
  function scheduleCharts() {
    if (window.requestIdleCallback) window.requestIdleCallback(loadCharts, { timeout: 400 });
    else window.setTimeout(loadCharts, 0);
  }
  function recalcAll() {
    applyAdvanced();
    recalcUnits();
    calcCO2(); calcHumif(); calcElec(false); calcCircuit();
    reverseElec(); reverseCirc();
    recalcChecks();
    recalcSheet();
    refreshIndicators();
  }

  /* ---------- Instrument indicators (live strip, status chips, gauges, compact hero) ---------- */
  let heroCompact = false;
  function updateHeroCompact() {
    document.body.classList.toggle('compact-hero', heroCompact || (window.scrollY > 60));
  }
  function statusWord(status) {
    return DESIGN_I18N[lang]['status' + status.charAt(0).toUpperCase() + status.slice(1)] || DESIGN_I18N[lang].statusWarn;
  }
  function noteWord(status) {
    return DESIGN_I18N[lang]['note' + status.charAt(0).toUpperCase() + status.slice(1)] || DESIGN_I18N[lang].noteOk;
  }
  function setChip(key, status) {
    const chip = $(key + '-chip');
    if (!chip) return;
    const d = DESIGN_I18N[lang];
    const map = { pass: ['chipPass', 'chip-pass'], warn: ['chipWarn', 'chip-warn'], fail: ['chipFail', 'chip-fail'] };
    const m = map[status];
    if (!m) { chip.hidden = true; return; }
    chip.hidden = false;
    chip.className = 'status-chip ' + m[1];
    setTxt(key + '-chip', d[m[0]]);
  }
  function setGauge(key, cfg) {
    const g = $('gauge-' + key);
    if (!g) return;
    g.hidden = !cfg.visible;
    if (!cfg.visible) return;
    const status = cfg.status || 'pass';
    setTxt('gauge-' + key + '-label', cfg.label || '');
    setTxt('gauge-' + key + '-val', cfg.value || '');
    setTxt('gauge-' + key + '-note', cfg.note || noteWord(status));
    const fill = $('gauge-' + key + '-fill');
    if (fill) fill.className = 'mini-gauge-fill ' + widthClass(cfg.pct || 0) + ' chip-' + status;
  }
  function refreshIndicators() {
    const d = DESIGN_I18N[lang];
    const comp = currentCompliance();
    LAST.compliance = comp;
    const wt = LAST.wt, air = LAST.air, circ = LAST.circuit, hum = LAST.humif, el = LAST.elec, btu = LAST.btu;
    setTxt('live-vol', wt ? fmt(wt.primary, 0) : '\u2014');
    setTxt('live-vol-unit', WT_LABELS[lang][unitSys].res);
    setTxt('live-breaker', circ ? fmt(circ.breaker, 0) : '\u2014');
    setTxt('live-air', air ? fmt(air.cfm, 0) : '\u2014');
    setTxt('live-air-unit', AIR_LABELS[lang][unitSys].code);
    const lst = $('live-status');
    if (lst) {
      lst.className = 'live-val mono-ltr chip-' + comp.status;
      setTxt('live-status', statusWord(comp.status));
    }
    Object.entries(CHIP_MAP).forEach(([key, checkId]) => {
      const ch = checkId === '__overall__' ? { status: comp.status } : comp.checks.find((c) => c.id === checkId);
      setChip(key, ch ? ch.status : null);
    });
    if (wt) {
      const pct = (num('hum-plants') / Math.max(1, wt.plantsMedium)) * 100;
      setGauge('wt', { visible: true, pct, label: d.gaugeRes, value: fmt(pct, 0) + '%',
        status: pct <= 100 ? 'pass' : pct <= 125 ? 'warn' : 'fail' });
    } else setGauge('wt', { visible: false });
    if (hum) {
      const cap = hum.recommended ? ({ A70: 70, A95: 95, A130: 130, A210: 210, A320: 320 }[hum.recommended.id] || 320) : 320;
      const units = hum.recommended ? Math.max(1, Math.ceil(hum.ratios[hum.recommended.id])) : Math.max(1, Math.ceil(hum.ratios.A320));
      const pct = cap > 0 ? (hum.total / (cap * units)) * 100 : 0;
      setGauge('humif', { visible: true, pct, label: d.gaugeHumif, value: fmt(Math.min(pct, 999), 0) + '%',
        status: pct > 100 ? 'fail' : pct >= 85 ? 'warn' : 'pass' });
    } else setGauge('humif', { visible: false });
    if (air) {
      const pct = air.freq > 0 ? (CFG.AIR_CHANGE_MIN / air.freq) * 100 : 0;
      const status = air.freq <= CFG.AIR_CHANGE_MIN ? 'pass' : air.freq <= CFG.AIR_CHANGE_MIN * 1.6 ? 'warn' : 'fail';
      setGauge('air', { visible: true, pct, label: d.gaugeAir, value: fmt(air.freq, 1) + ' min', status });
    } else setGauge('air', { visible: false });
    if (circ) {
      const pct = circ.breaker > 0 ? (circ.amp100 / circ.breaker) * 100 : 0;
      const status = pct <= 80 ? 'pass' : pct <= 90 ? 'warn' : 'fail';
      setGauge('circuit', { visible: true, pct, label: d.gaugeCircuit, value: fmt(Math.min(pct, 999), 0) + '%', status,
        note: status === 'fail' ? UI_I18N[lang].statusDanger : status === 'warn' ? UI_I18N[lang].statusWarn : UI_I18N[lang].statusSafe });
    } else setGauge('circuit', { visible: false });
    const budget = num('rev-budget');
    if (el && budget > 0) {
      const pct = (el.costMonth / budget) * 100;
      setGauge('elec', { visible: true, pct, label: d.gaugeElec, value: fmt(el.costMonth, 2) + ' MAD',
        status: pct <= 100 ? 'pass' : pct <= 120 ? 'warn' : 'fail' });
    } else setGauge('elec', { visible: false });
    const acBtu = acBtuValue();
    if (btu && acBtu > 0) {
      const pct = btu.btuAC > 0 ? (acBtu / btu.btuAC) * 100 : 0;
      setGauge('btu', { visible: true, pct, label: d.gaugeCool, value: fmt(pct, 0) + '%',
        status: pct >= 100 ? 'pass' : pct >= 90 ? 'warn' : 'fail' });
    } else setGauge('btu', { visible: false });
    syncCharts();
  }

  /* ---------- Tabs ---------- */
  function show(id, opts = {}) {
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
    if (id === 'check') recalcChecks();
    if (id === 'sheet') recalcSheet();
    refreshIndicators();
    if (opts.sync !== false) { heroCompact = true; updateHeroCompact(); syncUrlState(); scheduleSave(); }
  }

  /* ---------- Helpers ---------- */
  const UNIT_DEFAULTS = {
    eu: { 'wt-l': 120, 'wt-w': 60, 'wt-h': 45, 'co2-res': 2.27, 'co2-gen': 2.93,
          'air-l': 3, 'air-w': 3, 'air-h': 2.4,
          'sup-w': 3, 'sup-l': 3, 'sup-h': 2.4, 'lum-w': 1.2, 'lum-l': 0.6 },
    us: { 'wt-l': 48, 'wt-w': 24, 'wt-h': 18, 'co2-res': 5, 'co2-gen': 10000,
          'air-l': 10, 'air-w': 10, 'air-h': 8,
          'sup-w': 10, 'sup-l': 10, 'sup-h': 8, 'lum-w': 36, 'lum-l': 36 }
  };
  function resetSection(id) {
    const el = $('s-' + id);
    if (!el) return;
    const defs = UNIT_DEFAULTS[unitSys] || UNIT_DEFAULTS.eu;
    el.querySelectorAll('input[type=number]:not([readonly])').forEach((i) => {
      i.value = defs[i.id] !== undefined ? String(defs[i.id]) : (i.defaultValue || '');
    });
    const lumU = $('lum-unit');
    if (lumU && el.contains(lumU)) lumU.value = unitSys === 'eu' ? 'm' : 'po';
    qsa('input,select', el).forEach((i) => i.removeAttribute('aria-invalid'));
    const box = el.querySelector('.field-error');
    if (box) { box.textContent = ''; box.hidden = true; }
    const map = { wt: calcWT, co2: calcCO2, humif: calcHumif, air: calcAir, sup: calcSup,
      lum: lumCalc, elec: () => calcElec(false), watts: calcBTU, check: recalcChecks,
      'rev-elec': reverseElec, 'rev-circuit': reverseCirc };
    if (map[id]) map[id]();
    scheduleSave();
  }

  /* ---------- 1. Reservoir ---------- */
  function calcWT() {
    const ids = ['wt-l', 'wt-w', 'wt-h'];
    safe('wt', ids, () => HC.calculateReservoir({ l: num('wt-l'), w: num('wt-w'), h: num('wt-h'), unitSys }, CFG), (r) => {
      const wt = WT_LABELS[lang][unitSys];
      pop($('wt-res'), r.primary, 1);
      const altVal = unitSys === 'eu' ? r.litres / 1000 : r.secondary;
      setTxt('wt-gal', fmt(altVal, unitSys === 'eu' ? 3 : 1) + ' ' + ut().wtAltUnit);
      setTxt('wt-in3', fmt(r.volDisplay, 0) + ' ' + wt.dim.replace('Volume ', '').replace('\u0627\u0644\u062d\u062c\u0645 ', ''));
      const pl = lang === 'ar' ? '\u0646\u0628\u0627\u062a' : 'plantes';
      setTxt('wt-ps', r.plantsSmall + ' ' + pl);
      setTxt('wt-pm', r.plantsMedium + ' ' + pl);
      setTxt('wt-pl', r.plantsLarge + ' ' + pl);
    });
  }

  /* ---------- 2. CO2 ---------- */
  function calcCO2() {
    const ids = ['co2-res', 'co2-gen'];
    const eu = unitSys === 'eu';
    safe('co2', ids, () => HC.calculateCO2({
      res: num('co2-res') * (eu ? LB_PER_KG : 1),
      gen: num('co2-gen') * (eu ? BTU_PER_KW : 1)
    }, CFG), (r) => {
      const u = ut();
      pop($('co2-res-val'), r.hours, 0);
      setTxt('co2-days', fmt(r.days, 1) + ' ' + (lang === 'ar' ? '\u064a\u0648\u0645' : 'j'));
      setTxt('co2-kbtu', fmt(eu ? r.kbtu * MJ_PER_KBTU : r.kbtu, eu ? 1 : 0) + ' ' + u.co2EnergyUnit);
      setTxt('co2-intens', fmt(eu ? r.intensity / BTU_PER_KW : r.intensity, eu ? 2 : 0) + ' ' + u.co2IntensUnit);
    });
  }

  /* ---------- 3. Dehumidifier ---------- */
  function renderHumif(r) {
    const eu = unitSys === 'eu';
    const conv = (pints) => eu ? pints * pintToL() : pints;
    const shortUnit = ut().humifShort;
    pop($('hum-res'), conv(r.total), 2);
    const boxes = qsa('.model-box');
    ['hum-a70', 'hum-a95', 'hum-a130', 'hum-a210', 'hum-a320'].forEach((id) => setTxt(id, fmt(r.ratios[id.replace('hum-', '').toUpperCase()], 2)));
    setTxt('hum-total-water', fmt(r.totalWater, 2) + ' L');
    boxes.forEach((b) => {
      const id = b.querySelector('.model-val')?.id;
      const name = b.querySelector('.model-name')?.textContent || '';
      const match = r.recommended && (id === 'hum-' + r.recommended.id.toLowerCase() || name.includes(r.recommended.id));
      b.classList.toggle('recommended', Boolean(match));
    });
    const rec = $('hum-rec');
    if (rec) {
      if (r.recommended) {
        const units = Math.ceil(r.ratios[r.recommended.id]);
        rec.innerHTML = lang === 'ar'
          ? `الطراز الموصى به: <strong>${r.recommended.id}</strong> (وحدة ${units}) لتحمل رطوبة ${fmt(conv(r.total), 2)} ${shortUnit}.`
          : `Modèle recommandé : <strong>${r.recommended.id}</strong> (${units} unité${units > 1 ? 's' : ''}) pour ${fmt(conv(r.total), 2)} ${shortUnit}.`;
      } else {
        const n320 = Math.ceil(r.ratios.A320);
        const topCap = fmt(conv(320), eu ? 1 : 0) + ' ' + shortUnit;
        rec.innerHTML = lang === 'ar'
          ? `الرطوبة تتجاوز سعة أكبر طراز (${topCap}): يلزم <strong>${n320}× A320</strong> أو تكثيف التهوية.`
          : `Charge supérieure au plus grand modèle (${topCap}) : prévoir <strong>${n320}× A320</strong> ou renforcer la ventilation.`;
      }
    }
    const fill = $('hum-load-fill'); const note = $('hum-load-note'); const pctEl = $('hum-load-pct');
    const cap = r.recommended ? ({ A70: 70, A95: 95, A130: 130, A210: 210, A320: 320 }[r.recommended.id] || 320) : 320;
    const unitsNeeded = r.recommended ? Math.max(1, Math.ceil(r.ratios[r.recommended.id])) : Math.max(1, Math.ceil(r.ratios.A320));
    const pctLoad = cap > 0 ? Math.min(180, (r.total / (cap * unitsNeeded)) * 100) : 0;
    if (fill || note || pctEl) {
      if (fill) fill.className = 'load-meter-fill ' + widthClass(pctLoad) + (pctLoad > 100 ? ' danger' : pctLoad >= 85 ? ' warn' : '');
      if (pctEl) pctEl.textContent = fmt(Math.min(pctLoad, 999), 0) + '%';
      if (note) note.textContent = (lang === 'ar' ? 'السعة المرجعية: ' : 'Capacité de référence : ') + (r.recommended ? r.recommended.id : 'A320') + ' × ' + unitsNeeded + ' · ' + (pctLoad > 100 ? (lang === 'ar' ? 'تحتاج سعة أكبر' : 'Capacité insuffisante') : pctLoad >= 85 ? (lang === 'ar' ? 'قريب من الحد' : 'Proche de la limite') : (lang === 'ar' ? 'ضمن السعة' : 'Dans la capacité'));
    }
  }

  function calcHumif() {
    const ids = ['hum-plants', 'hum-water-l', 'hum-runoff', 'hum-hvac', 'hum-sweat'];
    safe('humif', ids, () => HC.calculateHumidifier({
      plants: num('hum-plants'), waterL: num('hum-water-l'),
      runoff: num('hum-runoff'), hvac: num('hum-hvac'), sweat: num('hum-sweat')
    }, CFG), renderHumif);
  }

  /* ---------- 4. Air CFM ---------- */
  function calcAir() {
    const ids = ['air-l', 'air-w', 'air-h'];
    safe('air', ids, () => HC.calculateAir({ l: num('air-l'), w: num('air-w'), h: num('air-h'), unitSys }, CFG), (r) => {
      pop($('air-res'), r.cfm, 0);
      setTxt('air-vol', fmt(r.vol, unitSys === 'us' ? 0 : 1) + ' ' + r.volLabel);
      setTxt('air-cfm25', fmt(r.cfm25, 0) + ' ' + r.cfmLabel);
      setTxt('air-cfm50', fmt(r.cfm50, 0) + ' ' + r.cfmLabel);
      setTxt('air-freq', fmt(r.freq, 1) + ' min');
    });
  }

  /* ---------- 5. Room surface ---------- */
  function calcSup() {
    const ids = ['sup-w', 'sup-l', 'sup-h'];
    safe('sup', ids, () => HC.calculateRoom({ w: num('sup-w'), l: num('sup-l'), h: num('sup-h'), unitSys }), (r) => {
      pop($('sup-area'), r.area, 0);
      setTxt('sup-vol', fmt(r.vol, 0) + ' ' + r.vUnit);
      setTxt('sup-peri', fmt(r.peri, 1));
      setTxt('sup-walls', fmt(r.walls, 0) + ' ' + r.aUnit);
    });
  }

  /* ---------- 6. Luminaire ---------- */
  function lumCalc() {
    const ids = ['lum-w', 'lum-l', 'lum-trays'];
    safe('lum', ids, () => HC.calculateLuminaire({ unit: $('lum-unit').value, w: num('lum-w'), l: num('lum-l'), trays: num('lum-trays') }, CFG), (r) => {
      const info = setLumAreaLabels();
      $('lum-total').value = (r.areaSqFt * info.factor).toFixed(info.dec === 2 ? 3 : 2);
      setTxt('lum-sqft', fmt(r.areaSqFt * info.factor, info.dec));
      qsa('.lum-ubl').forEach((el) => { el.textContent = $('lum-unit').value; });
      CFG.LUMINAIRE_WATTS.forEach((watt) => {
        setTxt('l' + watt, String(r.byWatt[watt].min));
        setTxt('l' + watt + 'o', String(r.byWatt[watt].opt));
      });
    });
  }

  /* ---------- Quantized widths (CSP style-src 'self' — no inline styles) ---------- */
  function stepPct(pct) { return Math.max(0, Math.min(100, Math.round((Number(pct) || 0) / 5) * 5)); }
  function widthClass(pct) { return 'w-' + stepPct(pct); }

  /* ---------- 7. Electricity ---------- */
  function calcElec(showErrors = false) {
    const ids = ['el-type', 'el-lamps', 'el-hours', 'el-days', 'el-rate'];
    try {
      const r = HC.calculateElectricity({
        watt: num('el-type'), lamps: num('el-lamps'), hours: num('el-hours'),
        days: num('el-days'), rate: num('el-rate')
      });
      LAST.elec = r;
      clearError('elec', ids);
      pop($('el-total'), r.cost, 2);
      setTxt('el-kwh', fmt(r.kwh, 2) + ' kWh');
      setTxt('el-day', fmt(r.costDay, 2) + ' MAD');
      setTxt('el-month', fmt(r.costMonth, 2) + ' MAD');
      setTxt('el-year', fmt(r.costYear, 2) + ' MAD');
    } catch (err) {
      delete LAST.elec;
      if (showErrors || err instanceof HC.ValidationError) showError('elec', err instanceof HC.ValidationError ? err : { code: 'generic' }, ids);
    }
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
    const ids = ['circ-volt'];
    const devices = qsa('.circ-device').map((dev) => ({
      qty: Number(dev.querySelector('.circ-qty').value),
      watts: Number(dev.querySelector('.circ-watts').value)
    }));
    qsa('.circ-device').forEach((dev, i) => {
      ids.push('circ-qty-' + (i + 1), 'circ-watts-' + (i + 1));
    });
    safe('circuit', ids, () => HC.calculateCircuit({ volt: num('circ-volt'), devices }, CFG), (r) => {
      pop($('circ-breaker'), r.breaker, 0);
      setTxt('circ-watts', fmt(r.totalW, 0) + ' W');
      setTxt('circ-amp100', fmt(r.amp100, 2) + ' A');
      setTxt('circ-ampmin', r.ampMin + ' A');
      const pct = r.breaker > 0 ? Math.min(180, (r.amp100 / r.breaker) * 100) : 0;
      const fill = $('circ-load-fill'); const note = $('circ-load-note'); const pctEl = $('circ-load-pct');
      if (fill) fill.className = 'load-meter-fill ' + widthClass(pct) + (pct > 100 ? ' danger' : pct >= 80 ? ' warn' : '');
      if (pctEl) pctEl.textContent = fmt(Math.min(pct, 999), 0) + '%';
      if (note) note.textContent = pct > 100 ? UI_I18N[lang].statusDanger : pct >= 80 ? UI_I18N[lang].statusWarn : UI_I18N[lang].statusSafe;
    });
  }

  /* ---------- 9. Watts \u2192 BTU ---------- */
  function calcBTU() {
    const ids = ['btus-watt', 'btus-n'];
    safe('btu', ids, () => HC.calculateBTU({ watt: num('btus-watt'), n: num('btus-n'), unitSys }, CFG), (r) => {
      const t = BTU_I18N[lang];
      const unitEl = $('btu-res').closest('.card-result').querySelector('.res-unit');
      if (unitSys === 'us') {
        pop($('btu-res'), r.btu, 0);
        unitEl.textContent = t.unit;
        setTxt('btu-watts', fmt(r.totalW, 0) + ' W');
        setTxt('btu-kwh', fmt(r.kw, 3) + ' ' + t.kwh);
        setTxt('btu-tons', fmt(r.tons, 2) + ' ' + t.tons);
        setTxt('btu-ac', fmt(r.btuAC, 0) + ' ' + t.ac.replace('{t}', fmt(r.btuAC / CFG.BTU_PER_TON, 2)));
      } else {
        pop($('btu-res'), r.kw, 3);
        unitEl.textContent = t.euUnit;
        setTxt('btu-watts', fmt(r.totalW, 0) + ' W');
        setTxt('btu-kwh', fmt(r.kj, 0) + ' ' + t.kjh);
        setTxt('btu-tons', fmt(r.acKw, 3) + ' ' + t.euAc);
        setTxt('btu-ac', t.euAlt.replace('{kw}', fmt(r.kw, 2)).replace('{ac}', fmt(r.acKw, 3)));
      }
    });
  }

  /* ---------- Reverse calculators ---------- */
  function reverseElec() {
    const ids = ['rev-budget', 'rev-watt', 'rev-hours', 'rev-days', 'rev-tariff'];
    safe('rev-elec', ids, () => HC.reverseBudget({
      budget: num('rev-budget'), watt: num('rev-watt'), hours: num('rev-hours'),
      days: num('rev-days'), tariff: num('rev-tariff')
    }, CFG), (r) => {
      setTxt('rev-lamps', String(r.lamps));
      setTxt('rev-cost', fmt(r.cost, 2) + ' MAD');
      setTxt('rev-rem', fmt(r.remainingBudget, 2) + ' MAD');
      setTxt('rev-per-lamp', fmt(r.costPerLamp, 2) + ' MAD');
    });
  }
  function reverseCirc() {
    const ids = ['rev-breaker', 'rev-volt2'];
    const devices = qsa('.circ-device').map((dev) => ({
      qty: Number(dev.querySelector('.circ-qty').value),
      watts: Number(dev.querySelector('.circ-watts').value)
    }));
    safe('rev-circuit', ids, () => HC.reverseCircuit({
      breaker: num('rev-breaker'), volt: num('rev-volt2'), devices
    }, CFG), (r) => {
      setTxt('rev-maxamps', fmt(r.maxAmps, 2) + ' A');
      setTxt('rev-maxwatts', fmt(r.maxWatts, 0) + ' W');
      setTxt('rev-used', fmt(r.usedW, 0) + ' W');
      setTxt('rev-remwatts', fmt(r.remainingWatts, 0) + ' W');
    });
  }

  /* ---------- 10. Compliance checks ---------- */
  function collectResults() {
    return {
      reservoir: LAST.wt || null, co2: LAST.co2 || null, humidifier: LAST.humif || null,
      air: LAST.air || null, room: LAST.sup || null, luminaire: LAST.lum || null,
      electricity: LAST.elec || null, circuit: LAST.circuit || null, btu: LAST.btu || null
    };
  }
  function collectInputs() {
    const len = SUP_LABELS[lang][unitSys].len;
    return {
      roomDimensions: `${num('sup-w')} × ${num('sup-l')} × ${num('sup-h')} ${len}`,
      lampWatt: num('btus-watt'), lamps: num('el-lamps'),
      humifPlants: num('hum-plants'), acBtu: acBtuValue(),
      tariff: num('el-rate'), volt: num('circ-volt')
    };
  }
  function currentCompliance() {
    return HC.assessCompliance(collectInputs(), collectResults(), CFG);
  }

  function localizedCheck(ch) {
    const eu = unitSys === 'eu';
    const c = { ...ch };
    if (ch.id === 'dehumidifier' && eu) { const f = pintToL(); c.value *= f; c.threshold *= f; }
    else if (ch.id === 'reservoir') {
      c.ref = eu
        ? fmt(1.5 * CFG.LITRES_PER_GALLON, 1) + (lang === 'ar' ? ' لتر/نبتة' : ' L/plante')
        : (lang === 'ar' ? '1,5 غالون/نبتة' : '1,5 gal/plante');
    } else if (ch.id === 'lighting') {
      const factor = eu ? SQFT_PER_SQM : 1;
      c.value *= factor; c.threshold *= factor;
      const dMin = Math.round(CFG.WATTS_MIN_PER_SQFT * factor);
      const dOpt = Math.round(CFG.WATTS_OPT_PER_SQFT * factor);
      const wUnit = eu ? (lang === 'ar' ? 'واط/م²' : 'W/m²') : (lang === 'ar' ? 'واط/قدم²' : 'W/pi²');
      c.ref = `${dMin}/${dOpt} ${wUnit}`;
    }
    return c;
  }
  function recalcChecks() {
    const c = currentCompliance();
    LAST.compliance = c;
    if (currentTab !== 'check') return;
    const t = CHECK_I18N[lang];
    setTxt('chk-status', t.overall[c.status]);
    setTxt('chk-count', `${c.passed} OK · ${c.warnings} ${lang === 'ar' ? 'تحذير' : 'alerte(s)'} · ${c.failures} ${lang === 'ar' ? 'خطأ' : 'échec(s)'}`);
    const list = $('chk-list');
    if (!list) return;
    list.innerHTML = c.checks.map(localizedCheck).map((ch) => {
      const name = t.names[ch.id] || ch.id;
      const val = fmt(ch.value, ch.id === 'circuit' || ch.id === 'reservoir' || ch.id === 'cooling' || (unitSys === 'eu' && (ch.id === 'dehumidifier' || ch.id === 'lighting')) ? 1 : 2);
      const detail = `${lang === 'ar' ? 'المرجع' : 'Réf.'} ${ch.ref} · ${t.threshold} ≤ ${fmt(ch.threshold, 1)}`;
      return `<div class="check-item check-${ch.status}" data-check="${ch.id}">
        <span class="check-badge">${t.status[ch.status]}</span>
        <div class="check-body"><div class="check-name">${name}</div><div class="check-detail">${detail}</div></div>
        <span class="check-value">${val}</span>
      </div>`;
    }).join('');
  }

  /* ---------- 11. Unified project sheet ---------- */
  function formatSheetValue(key, value) {
    if (value === null || value === undefined || value === '') return SHEET_I18N[lang].empty;
    if (typeof value === 'string') return value;
    if (key === 'areaSqFt' && unitSys === 'eu') return fmt(value, 2);
    const decimals = /cost|kwh|litres|resVolume|air|areaSqFt|humidifierLoad|heatBtu|acRequired|acInstalled|co2Hours|co2Days|amp100/.test(key) ? 1 : 0;
    return fmt(value, decimals);
  }
  function sheetRowLabels() {
    const t = SHEET_I18N[lang];
    const area = lumAreaInfo();
    const wFactor = unitSys === 'eu' ? SQFT_PER_SQM : 1;
    const dMin = Math.round(CFG.WATTS_MIN_PER_SQFT * wFactor);
    const dOpt = Math.round(CFG.WATTS_OPT_PER_SQFT * wFactor);
    const wUnit = unitSys === 'eu' ? (lang === 'ar' ? '\u0648\u0627\u0637/\u0645\u00b2' : 'W/m\u00b2') : (lang === 'ar' ? '\u0648\u0627\u0637/\u0642\u062f\u0645\u00b2' : 'W/pi\u00b2');
    return {
      ...t.rows,
      areaSqFt: `${lang === 'ar' ? '\u0627\u0644\u0645\u0633\u0627\u062d\u0629' : 'Surface'} (${area.label})`,
      lumMin: `${lang === 'ar' ? '\u0627\u0644\u062d\u062f \u0627\u0644\u0623\u062f\u0646\u0649' : 'Mini'} (${dMin} ${wUnit})`,
      lumOpt: `${lang === 'ar' ? '\u0627\u0644\u0623\u0645\u062b\u0644' : 'Optimal'} (${dOpt} ${wUnit})`
    };
  }
  function localizeSheet(sheet) {
    const u = ut();
    const area = lumAreaInfo();
    const eu = unitSys === 'eu';
    const groups = sheet.groups.map((grp) => ({
      ...grp,
      rows: grp.rows.map((r) => {
        let value = r.value, unit = arUnit(r.unit);
        const hasVal = value != null && value !== '';
        if (r.key === 'areaSqFt') {
          if (hasVal) value = Number(value) * area.factor;
          unit = area.label;
        } else if (eu && r.key === 'humidifierLoad') {
          if (hasVal) value = Number(value) * pintToL();
          unit = u.sheetHumif;
        } else if (eu && /^(heatBtu|acRequired|acInstalled)$/.test(r.key)) {
          if (hasVal) value = Number(value) / BTU_PER_KW;
          unit = u.sheetHeat;
        }
        return unit === r.unit && value === r.value ? r : { ...r, value, unit };
      })
    }));
    return {
      ...sheet,
      groups,
      flat: groups.reduce((acc, grp) => {
        grp.rows.forEach((r) => { acc[r.key] = { value: r.value, unit: r.unit }; });
        return acc;
      }, {})
    };
  }
  function buildSheet() {
    const inputs = collectInputs();
    const compliance = currentCompliance();
    return localizeSheet(HC.buildProjectSheet({ unitSys, inputs, results: collectResults(), compliance }));
  }
  function recalcSheet() {
    const sheet = buildSheet();
    LAST.sheet = sheet;
    if (currentTab !== 'sheet') return;
    const t = SHEET_I18N[lang];
    const stamp = $('sheet-stamp');
    if (stamp) stamp.textContent = `${t.status[complianceStatus(sheet)]} · ${new Date().toLocaleDateString(lang === 'ar' ? 'ar-MA' : 'fr-MA')}`;
    setTxt('sheet-print-date', new Date().toLocaleDateString(lang === 'ar' ? 'ar-MA' : 'fr-MA'));
    const grid = $('sheet-grid');
    if (!grid) return;
    const rows = sheetRowLabels();
    grid.innerHTML = sheet.groups.map((grp) => `
      <div class="sheet-group">
        <div class="sheet-group-title">${t.groups[grp.key] || grp.key}</div>
        ${grp.rows.map((r) => `<div class="sheet-row"><span class="sheet-key">${rows[r.key] || r.key}</span><span class="sheet-val">${formatSheetValue(r.key, r.value)}${r.unit ? ' ' + r.unit : ''}</span></div>`).join('')}
      </div>`).join('');
  }
  function complianceStatus(sheet) { return sheet && sheet.compliance ? sheet.compliance.status : 'warn'; }
  function copySheet() {
    const sheet = LAST.sheet || buildSheet();
    const t = SHEET_I18N[lang];
    const rows = sheetRowLabels();
    const lines = ['Hydroponicalcs DAELMED® — ' + t.groups.room + ' / ' + t.groups.energy];
    sheet.groups.forEach((grp) => {
      lines.push('[' + (t.groups[grp.key] || grp.key) + ']');
      grp.rows.forEach((r) => lines.push('  ' + (rows[r.key] || r.key) + ': ' + formatSheetValue(r.key, r.value) + (r.unit ? ' ' + r.unit : '')));
    });
    lines.push(t.status[complianceStatus(sheet)]);
    const text = lines.join('\n');
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).catch(() => {});
    else { const ta = document.createElement('textarea'); ta.value = text; ta.className = 'offscreen-ta'; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch (_) {} ta.remove(); }
    showToolStatus(UI_I18N[lang].copied || 'Copié !');
  }

  /* ---------- Copy result ---------- */
  function copyResult(key) {
    const r = LAST[key];
    if (!r) return;
    const u = ut();
    const eu = unitSys === 'eu';
    const area = lumAreaInfo();
    const lines = {
      wt: [`${WT_LABELS[lang][unitSys].res}: ${fmt(r.primary, 1)}`, `${u.wtAltUnit}: ${fmt(eu ? r.litres / 1000 : r.secondary, eu ? 3 : 1)}`, `${lang === 'ar' ? 'نباتات' : 'plantes'}: ${r.plantsSmall}/${r.plantsMedium}/${r.plantsLarge}`],
      co2: [`${lang === 'ar' ? 'ساعات التشغيل' : 'Heures'}: ${fmt(r.hours, 0)}`, `${lang === 'ar' ? 'أيام' : 'Jours'}: ${fmt(r.days, 1)}`,
        `${u.co2EnergyUnit}: ${fmt(eu ? r.kbtu * MJ_PER_KBTU : r.kbtu, eu ? 1 : 0)}`,
        `${u.co2IntensUnit}: ${fmt(eu ? r.intensity / BTU_PER_KW : r.intensity, eu ? 2 : 0)}`],
      humif: [`${u.humifShort}: ${fmt(eu ? r.total * pintToL() : r.total, 2)}`, `${lang === 'ar' ? 'الطراز' : 'Mod\u00e8le'}: ${r.recommended ? r.recommended.id : 'A320 ×' + Math.ceil(r.total / 320)}`],
      air: [`${r.cfmLabel}: ${fmt(r.cfm, 0)}`, `+25%: ${fmt(r.cfm25, 0)}`, `+50%: ${fmt(r.cfm50, 0)}`],
      sup: [`${SUP_LABELS[lang][unitSys].area}: ${r.area}`, `${SUP_LABELS[lang][unitSys].vol}: ${fmt(r.vol, 0)}`, `${SUP_LABELS[lang][unitSys].walls}: ${fmt(r.walls, 0)}`],
      lum: [`${lang === 'ar' ? '\u0627\u0644\u0645\u0633\u0627\u062d\u0629' : 'Surface'} (${area.label}): ${fmt(r.areaSqFt * area.factor, area.dec)}`, ...HC.CONSTANTS.LUMINAIRE_WATTS.map((w) => `${w}W: ${r.byWatt[w].min}/${r.byWatt[w].opt}`)],
      elec: [`kWh: ${fmt(r.kwh, 2)}`, `MAD: ${fmt(r.cost, 2)}`, `${lang === 'ar' ? 'شهرياً' : 'Mois'}: ${fmt(r.costMonth, 2)} MAD`],
      circuit: [`${lang === 'ar' ? 'قاطع' : 'Disjoncteur'}: ${r.breaker} A`, `W: ${fmt(r.totalW, 0)}`, `A: ${fmt(r.amp100, 2)} (min ${r.ampMin} A)`],
      btu: eu
        ? [`kW: ${fmt(r.kw, 3)}`, `kJ/h: ${fmt(r.kj, 0)}`, `${lang === 'ar' ? 'تكييف' : 'A/C'}: ${fmt(r.acKw, 3)} kW`]
        : [`BTU/h: ${fmt(r.btu, 0)}`, `kW: ${fmt(r.kw, 3)}`, `${lang === 'ar' ? 'تكييف' : 'A/C'}: ${fmt(r.btuAC, 0)} BTU/h`],
      check: (LAST.compliance ? LAST.compliance.checks.map(localizedCheck) : []).map((c) => `${c.id}: ${c.status} (${fmt(c.value, 1)})`)
    };
    if (!lines[key]) return;
    const text = 'Hydroponicalcs DAELMED\u00ae — ' + lines[key].join(' | ');
    const btn = $(`s-${key === 'btu' ? 'watts' : key}`)?.querySelector('.btn-copy');
    const done = () => {
      if (btn) { btn.textContent = COPY_I18N[lang].done; btn.classList.add('copied'); setTimeout(() => { btn.textContent = COPY_I18N[lang].label; btn.classList.remove('copied'); }, 1800); }
    };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done).catch(() => {});
    else {
      const ta = document.createElement('textarea');
      ta.value = text; document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); done(); } catch (_) {}
      ta.remove();
    }
  }

  /* ---------- Presets ---------- */
  const PRESETS = {
    small: {
      unit: 'us', tab: 'wt',
      wt: [48, 24, 18], co2: [5, 10000], humif: [10, 2, 10, 25, 97],
      air: [10, 10, 8], sup: [10, 10, 8], lum: ['pi', 10, 10, 1],
      elec: ['1050', 1, 12, 30, 0.0901], circuit: ['120', [[1, 1000]]], btu: ['1000', 1]
    },
    medium: {
      unit: 'eu', tab: 'sup',
      wt: [122, 122, 46], co2: [9.07, 11.72], humif: [40, 2, 10, 25, 97],
      air: [3, 3, 2.4], sup: [3, 3, 2.4], lum: ['m', 3, 3, 1],
      elec: ['630', 4, 12, 30, 0.0901], circuit: ['220', [[4, 600]]], btu: ['600', 4]
    },
    large: {
      unit: 'us', tab: 'air',
      wt: [96, 48, 24], co2: [50, 100000], humif: [100, 2, 10, 25, 97],
      air: [20, 12, 8], sup: [20, 12, 8], lum: ['pi', 20, 12, 1],
      elec: ['1050', 8, 14, 30, 0.0901], circuit: ['240', [[8, 1050]]], btu: ['1000', 8]
    }
  };
  function applyPreset(name) {
    const p = PRESETS[name];
    if (!p) return;
    setUnits(p.unit);
    const set = (id, v) => { const el = $(id); if (el) el.value = v; };
    set('wt-l', p.wt[0]); set('wt-w', p.wt[1]); set('wt-h', p.wt[2]);
    set('co2-res', p.co2[0]); set('co2-gen', p.co2[1]);
    set('hum-plants', p.humif[0]); set('hum-water-l', p.humif[1]); set('hum-runoff', p.humif[2]);
    set('hum-hvac', p.humif[3]); set('hum-sweat', p.humif[4]);
    set('air-l', p.air[0]); set('air-w', p.air[1]); set('air-h', p.air[2]);
    set('sup-w', p.sup[0]); set('sup-l', p.sup[1]); set('sup-h', p.sup[2]);
    set('lum-unit', p.lum[0]); set('lum-w', p.lum[1]); set('lum-l', p.lum[2]); set('lum-trays', p.lum[3]);
    set('el-type', p.elec[0]); set('el-lamps', p.elec[1]); set('el-hours', p.elec[2]);
    set('el-days', p.elec[3]); set('el-rate', p.elec[4]);
    set('circ-volt', p.circuit[0]);
    $('circ-devices').innerHTML = p.circuit[1].map(([q, w], i) => deviceRow(i + 1, q, w)).join('');
    circCount = p.circuit[1].length;
    set('btus-watt', p.btu[0]); set('btus-n', p.btu[1]);
    recalcAll();
    show(p.tab);
  }

  /* ---------- Event delegation ---------- */
  const SHARE_FIELDS = qsa('[data-recalc]').map((el) => el.id).filter(Boolean);
  function getAllValues() {
    const values = {};
    qsa('[data-recalc]').forEach((el) => { if (el.id && !el.readOnly) values[el.id] = el.value; });
    const devices = qsa('.circ-device').map((row) => { const q = row.querySelector('[id^="circ-qty-"]'); const w = row.querySelector('[id^="circ-watts-"]'); return [q ? q.value : '1', w ? w.value : '0']; });
    return { fields: values, devices };
  }
  function applyValues(payload) {
    if (!payload || typeof payload !== 'object') return;
    const values = payload.fields && typeof payload.fields === 'object'
      ? payload.fields : (payload.values && typeof payload.values === 'object' ? payload.values : payload);
    if (Array.isArray(payload.devices) && payload.devices.length) { $('circ-devices').innerHTML = payload.devices.map((d, i) => deviceRow(i + 1, d[0] ?? 1, d[1] ?? 0)).join(''); circCount = payload.devices.length; }
    Object.entries(values).forEach(([id, val]) => { const el = $(id); if (el && !el.readOnly && (el.tagName === 'INPUT' || el.tagName === 'SELECT')) el.value = String(val); });
  }
  function encodeShare(payload) {
    return btoa(unescape(encodeURIComponent(JSON.stringify(payload)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function decodeShare(raw) {
    if (!raw) return null;
    try {
      const b64 = raw.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((raw.length + 3) % 4);
      const data = JSON.parse(decodeURIComponent(escape(atob(b64))));
      if (data && data.v === 2 && Array.isArray(data.f)) {
        const fields = {};
        SHARE_FIELDS.forEach((id, i) => { if (data.f[i] != null && data.f[i] !== '') fields[id] = String(data.f[i]); });
        return { fields, devices: [] };
      }
      return data && data.values ? data.values : data;
    } catch (_) { return null; }
  }
  function buildShareUrl() {
    const url = new URL(window.location.href);
    url.searchParams.set('lang', lang); url.searchParams.set('tab', currentTab); url.searchParams.set('unit', unitSys); url.searchParams.set('theme', themePref);
    try {
      const compact = { v: 2, f: SHARE_FIELDS.map((id) => { const el = $(id); return el && !el.readOnly ? el.value : ''; }) };
      url.searchParams.set('s', encodeShare(compact));
    } catch (_) {}
    return url.toString();
  }
  async function shareLink() {
    const url = buildShareUrl();
    try { await navigator.clipboard.writeText(url); showToolStatus(UI_I18N[lang].share); }
    catch (_) { const ta = document.createElement('textarea'); ta.value = url; ta.className='offscreen-ta'; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); showToolStatus(UI_I18N[lang].share); } catch (e) { showToolStatus(UI_I18N[lang].shareFail); } ta.remove(); }
  }
  /* ---------- Scenario export / import & QR ---------- */
  function scenarioPayload() {
    return {
      app: 'Hydroponicalcs DAELMED', v: 2, exportedAt: new Date().toISOString(),
      lang, unitSys, tab: currentTab, theme: themePref,
      ...getAllValues()
    };
  }
  function downloadFile(name, content, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToolStatus(UI_I18N[lang].exportOk);
  }
  function exportJson() {
    downloadFile('hydroponicalcs-scenario.json', JSON.stringify(scenarioPayload(), null, 2), 'application/json;charset=utf-8');
  }
  function csvCell(v) {
    const s = String(v == null ? '' : v);
    return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }
  function exportCsv() {
    const p = scenarioPayload();
    const rows = [['key', 'value'], ['app', p.app], ['v', p.v], ['lang', p.lang], ['unitSys', p.unitSys], ['tab', p.tab], ['theme', p.theme]];
    Object.entries(p.fields).forEach(([k, v]) => rows.push([k, v]));
    (p.devices || []).forEach(([q, w], i) => {
      rows.push(['device-' + (i + 1) + '-qty', q]);
      rows.push(['device-' + (i + 1) + '-watts', w]);
    });
    downloadFile('hydroponicalcs-scenario.csv', rows.map((r) => r.map(csvCell).join(',')).join('\r\n'), 'text/csv;charset=utf-8');
  }
  function parseCsv(text) {
    const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/).filter((l) => l.trim());
    const out = { fields: {}, devices: [] };
    const devMap = {};
    for (let i = 1; i < lines.length; i++) {
      const parts = lines[i].match(/(?:"(?:[^"]|"")*"|[^,]*)(?:,|$)/g) || [];
      const key = (parts[0] || '').replace(/^"|"$/g, '').trim();
      const val = (parts.slice(1).join(',') || '').replace(/^"|"$/g, '').replace(/""/g, '"').trim();
      if (!key) continue;
      if (['app', 'v', 'exportedAt', 'lang', 'unitSys', 'tab', 'theme'].includes(key)) out[key] = val;
      else if (/^device-\d+-(qty|watts)$/.test(key)) {
        const m = key.match(/^device-(\d+)-(qty|watts)$/);
        const n = Number(m[1]) - 1;
        if (!devMap[n]) devMap[n] = ['1', '0'];
        devMap[n][m[2] === 'qty' ? 0 : 1] = val;
      } else out.fields[key] = val;
    }
    out.devices = Object.keys(devMap).sort((a, b) => Number(a) - Number(b)).map((k) => devMap[k]);
    return out;
  }
  function importPayload(data) {
    if (!data || typeof data !== 'object') return false;
    const values = data.fields && typeof data.fields === 'object' ? data.fields : data;
    const known = new Set(qsa('[data-recalc]').map((el) => el.id).filter(Boolean));
    let matched = 0;
    Object.entries(values).forEach(([id, val]) => { if (known.has(id)) { const el = $(id); if (el && (el.tagName === 'INPUT' || el.tagName === 'SELECT')) { el.value = String(val); matched++; } } });
    if (!matched && !(Array.isArray(data.devices) && data.devices.length)) return false;
    if (data.lang === 'ar' || data.lang === 'fr') lang = data.lang;
    if (data.unitSys === 'us' || data.unitSys === 'eu') unitSys = data.unitSys;
    if (data.theme === 'light' || data.theme === 'dark' || data.theme === 'auto') applyTheme(data.theme, true);
    if (Array.isArray(data.devices) && data.devices.length) { $('circ-devices').innerHTML = data.devices.map((d, i) => deviceRow(i + 1, d[0] ?? 1, d[1] ?? 0)).join(''); circCount = data.devices.length; }
    applyStaticI18n(false); applyUnitLabels();
    qsa('.unit-btn').forEach((b) => { const active = b.dataset.unit === unitSys; b.classList.toggle('active', active); b.setAttribute('aria-pressed', String(active)); });
    show(data.tab && $('s-' + data.tab) ? data.tab : currentTab, { sync: false });
    recalcAll(); syncUrlState(); scheduleSave();
    showToolStatus(UI_I18N[lang].importOk);
    return true;
  }
  function importFile(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      let okImport = false;
      try {
        const text = String(reader.result || '');
        const data = /\.json$/i.test(file.name) || text.trim().startsWith('{') ? JSON.parse(text) : parseCsv(text);
        okImport = importPayload(data);
      } catch (_) { okImport = false; }
      if (!okImport) showToolStatus(UI_I18N[lang].importFail);
    };
    reader.onerror = () => showToolStatus(UI_I18N[lang].importFail);
    reader.readAsText(file);
  }
  function openModal(title, html) {
    const m = $('modal'); if (!m) return;
    setTxt('modal-title', title);
    $('modal-body').innerHTML = html;
    m.hidden = false;
    m.querySelector('.modal-close')?.focus();
  }
  function closeModal() { const m = $('modal'); if (m) m.hidden = true; }
  function showQrModal() {
    if (!window.HCQR) return;
    const url = buildShareUrl();
    let body = `<p>${lang === 'ar' ? 'الرابط طويل جداً لرمز QR؛ استخدم نسخ الرابط.' : 'Lien trop long pour un QR code : utilisez la copie du lien.'}</p>`;
    try {
      const svg = window.HCQR.toSvg(window.HCQR.encode(url));
      body = `<div class="qr-frame">${svg}</div>
        <p>${UI_I18N[lang].qrHint}</p>
        <p class="qr-link">${url.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</p>`;
    } catch (_) {}
    openModal(UI_I18N[lang].qrTitle, `<div class="qr-box">${body}
      <div class="modal-actions"><button type="button" class="preset-btn" data-action="share-link"><span class="tl" data-fr="Copier le lien" data-ar="نسخ الرابط">Copier le lien</span></button></div>
    </div>`);
  }

  /* ---------- Contextual help & What's new ---------- */
  function initHelpButtons() {
    Object.keys(HELP_I18N.fr).forEach((id) => {
      const label = document.querySelector(`label[for="${id}"]`);
      if (!label || label.parentNode.querySelector('.help-btn')) return;
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'help-btn'; b.dataset.action = 'help'; b.dataset.help = id;
      b.textContent = '?'; b.setAttribute('aria-expanded', 'false');
      b.setAttribute('aria-controls', 'help-popover');
      b.setAttribute('aria-label', lang === 'ar' ? 'مساعدة' : 'Aide');
      label.appendChild(b);
    });
  }
  function closeHelp() {
    const p = $('help-popover'); if (p) p.hidden = true;
    qsa('.help-btn').forEach((b) => b.setAttribute('aria-expanded', 'false'));
  }
  function showHelp(id) {
    const u = ut();
    const text = id === 'co2-res' ? u.helpCo2 : id === 'lum-w' ? u.helpLum : (HELP_I18N[lang] || HELP_I18N.fr)[id];
    const p = $('help-popover');
    if (!text || !p) return;
    const label = document.querySelector(`label[for="${id}"]`);
    let title = id;
    if (label) {
      const clone = label.cloneNode(true);
      qsa('.help-btn', clone).forEach((b) => b.remove());
      title = clone.textContent.replace(/\s+/g, ' ').trim();
    }
    setTxt('help-title', title);
    setTxt('help-text', text);
    p.hidden = false;
    qsa('.help-btn').forEach((b) => b.setAttribute('aria-expanded', String(b.dataset.help === id)));
  }
  function showWhatsNew(markSeen = true) {
    if (markSeen && canStore) try { localStorage.setItem(WHATSNEW_KEY, '1'); } catch (_) {}
    openModal(lang === 'ar' ? 'ما الجديد في الإصدار 1.3.3' : 'Nouveautés — version 1.3.3', WHATSNEW_I18N[lang]);
  }

  function loadScenarios() { if (!canStore) return {}; try { return JSON.parse(localStorage.getItem(SCENARIO_KEY) || '{}') || {}; } catch (_) { return {}; } }
  function scenarioLabel(key) { const data = loadScenarios(); return (data[key] && data[key].name) || key; }
  function refreshScenarioOptions() {
    const sel = $('scenario-select'); if (!sel) return;
    qsa('option', sel).forEach((o) => { const k = o.value; o.textContent = scenarioLabel(k); });
  }
  function saveScenario() { if (!canStore) { showToolStatus(UI_I18N[lang].shareFail); return; } const key = ($('scenario-select') && $('scenario-select').value) || 'A'; const data = loadScenarios(); const existing = data[key] || {}; data[key] = { v: 2, name: existing.name || key, lang, unitSys, tab: currentTab, theme: themePref, values: getAllValues(), savedAt: new Date().toISOString() }; try { localStorage.setItem(SCENARIO_KEY, JSON.stringify(data)); refreshScenarioOptions(); showToolStatus(UI_I18N[lang].scenarioSaved + ' (' + scenarioLabel(key) + ')'); } catch (_) {} }
  function loadScenario() { const key = ($('scenario-select') && $('scenario-select').value) || 'A'; const data = loadScenarios(); const sc = data[key]; if (!sc) { showToolStatus(UI_I18N[lang].scenarioEmpty + ' (' + key + ')'); return; } if (sc.lang === 'ar' || sc.lang === 'fr') lang = sc.lang; if (sc.unitSys === 'us' || sc.unitSys === 'eu') unitSys = sc.unitSys; if (sc.tab && $('s-' + sc.tab)) currentTab = sc.tab; if (sc.theme) applyTheme(sc.theme, true); applyValues(sc.values || {}); applyStaticI18n(false); applyUnitLabels(); qsa('.unit-btn').forEach((b) => { const active = b.dataset.unit === unitSys; b.classList.toggle('active', active); b.setAttribute('aria-pressed', String(active)); }); show(currentTab, { sync: false }); recalcAll(); syncUrlState(); scheduleSave(); showToolStatus(UI_I18N[lang].scenarioLoaded + ' (' + scenarioLabel(key) + ')'); }
  function renameScenario() {
    if (!canStore) return;
    const key = ($('scenario-select') && $('scenario-select').value) || 'A';
    const data = loadScenarios();
    const current = (data[key] && data[key].name) || key;
    const name = window.prompt((lang === 'ar' ? 'اسم السيناريو' : 'Nom du scénario'), current);
    if (!name) return;
    data[key] = { ...(data[key] || { v: 2, lang, unitSys, tab: currentTab, theme: themePref, values: getAllValues() }), name: name.trim().slice(0, 40) || key };
    try { localStorage.setItem(SCENARIO_KEY, JSON.stringify(data)); refreshScenarioOptions(); showToolStatus((lang === 'ar' ? 'تمت إعادة التسمية: ' : 'Renommé : ') + scenarioLabel(key)); } catch (_) {}
  }
  function clearSaved() { if (canStore) try { localStorage.removeItem(STORE_KEY); localStorage.removeItem(SCENARIO_KEY); localStorage.removeItem(THEME_KEY); localStorage.removeItem(SAVE_KEY); } catch (_) {} showToolStatus(UI_I18N[lang].clearSaved); }
  function applyMoroccoPreset() { setUnits('eu'); const v = $('circ-volt'); if (v) v.value = '220'; const rate = $('el-rate'); if (rate) rate.value = '0.90'; recalcAll(); syncUrlState(); scheduleSave(); showToolStatus(UI_I18N[lang].morocco); }
  function toggleSave() { setSaveEnabled(!saveEnabled, true); showToolStatus(UI_I18N[lang][saveEnabled ? 'saveOn' : 'saveOff']); }
  function printPage() { window.print(); }

  const ACTIONS = {
    theme: (el) => { applyTheme(el.dataset.theme); syncUrlState(); },
    lang: (el) => setLang(el.dataset.lang),
    unit: (el) => setUnits(el.dataset.unit),
    tab: (el) => show(el.dataset.tab),
    preset: (el) => applyPreset(el.dataset.preset),
    copy: (el) => copyResult(el.dataset.copy),
    calc: (el) => {
      ({
        wt: calcWT, co2: calcCO2, humif: calcHumif, air: calcAir, sup: calcSup,
        lum: lumCalc, elec: () => calcElec(true), circuit: calcCircuit, btu: calcBTU,
        check: recalcChecks, sheet: recalcSheet,
        'rev-elec': reverseElec, 'rev-circuit': reverseCirc,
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
    },
    'share-link': () => shareLink(),
    'qr-link': () => showQrModal(),
    'export-json': () => exportJson(),
    'export-csv': () => exportCsv(),
    import: () => $('import-file')?.click(),
    'modal-close': () => closeModal(),
    help: (el) => { if ($('help-popover') && !$('help-popover').hidden && $('help-popover').dataset.id === el.dataset.help) closeHelp(); else { const p = $('help-popover'); if (p) p.dataset.id = el.dataset.help; showHelp(el.dataset.help); } },
    'help-close': () => closeHelp(),
    whatsnew: () => showWhatsNew(),
    faq: () => openModal(lang === 'ar' ? 'الأسئلة الشائعة' : 'Questions fréquentes',
      FAQ_I18N[lang].replace(/<li><strong>[^<]*30 \/ 50 (?:W\/pi²|واط\/قدم²)[^<]*<\/strong>.*?<\/li>/, ut().faqDensity)),
    'copy-sheet': () => copySheet(),
    'adv-reset': () => resetAdvanced(),
    print: () => printPage(),
    'clear-saved': () => clearSaved(),
    morocco: () => applyMoroccoPreset(),
    'toggle-save': () => toggleSave(),
    'scenario-save': () => saveScenario(),
    'scenario-load': () => loadScenario(),
    'scenario-rename': () => renameScenario()
  };
  const RECALC = {
    wt: calcWT, co2: calcCO2, humif: calcHumif, air: calcAir, sup: calcSup,
    lum: lumCalc, elec: () => calcElec(false), circuit: calcCircuit, btu: calcBTU,
    check: recalcChecks, sheet: recalcSheet,
    adv: recalcAll, 'rev-elec': reverseElec, 'rev-circuit': reverseCirc
  };

  document.addEventListener('click', (ev) => {
    if (ev.target && ev.target.id === 'modal') { closeModal(); return; }
    const el = ev.target.closest('[data-action]');
    if (el && ACTIONS[el.dataset.action]) { ACTIONS[el.dataset.action](el); refreshIndicators(); }
  });
  document.addEventListener('input', (ev) => {
    const fn = RECALC[ev.target.dataset.recalc];
    if (fn) { fn(); refreshIndicators(); }
    if (ev.target.matches('input,select,textarea')) scheduleSave();
  });
  document.addEventListener('change', (ev) => {
    const fn = RECALC[ev.target.dataset.recalc];
    if (fn) { fn(); refreshIndicators(); }
    if (ev.target.matches('input,select,textarea')) scheduleSave();
  });
  document.addEventListener('change', (ev) => {
    if (ev.target && ev.target.id === 'import-file') { importFile(ev.target.files && ev.target.files[0]); ev.target.value = ''; }
  });
  document.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape') {
      if ($('modal') && !$('modal').hidden) { closeModal(); return; }
      if ($('help-popover') && !$('help-popover').hidden) { closeHelp(); return; }
    }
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
  initTheme();
  setTxt('copy-year', String(new Date().getFullYear()));
  $('circ-devices').innerHTML = deviceRow(1);
  // Status chips, compact gauges and copy buttons on each result card
  function initResultCards() {
    const gaugeKeys = ['wt', 'humif', 'air', 'elec', 'circuit', 'btu'];
    qsa('.card-result').forEach((card) => {
      const panel = card.closest('.section');
      const key = panel ? panel.id.replace('s-', '').replace('watts', 'btu') : '';
      if (!key) return;
      const label = card.querySelector(':scope > .card-label');
      if (label) {
        const head = document.createElement('div');
        head.className = 'card-result-head';
        label.parentNode.insertBefore(head, label);
        head.appendChild(label);
        const chip = document.createElement('span');
        chip.className = 'status-chip';
        chip.id = key + '-chip';
        chip.hidden = true;
        head.appendChild(chip);
      }
      const unit = card.querySelector(':scope > .res-unit');
      if (unit && gaugeKeys.includes(key)) {
        const g = document.createElement('div');
        g.className = 'mini-gauge';
        g.id = 'gauge-' + key;
        g.hidden = true;
        const gh = document.createElement('div');
        gh.className = 'mini-gauge-head';
        const gl = document.createElement('span');
        gl.id = 'gauge-' + key + '-label';
        const gv = document.createElement('strong');
        gv.id = 'gauge-' + key + '-val';
        gv.className = 'mono-ltr';
        gh.appendChild(gl); gh.appendChild(gv);
        const track = document.createElement('div');
        track.className = 'mini-gauge-track';
        const fill = document.createElement('div');
        fill.className = 'mini-gauge-fill w-0';
        fill.id = 'gauge-' + key + '-fill';
        track.appendChild(fill);
        const note = document.createElement('div');
        note.className = 'mini-gauge-note';
        note.id = 'gauge-' + key + '-note';
        g.appendChild(gh); g.appendChild(track); g.appendChild(note);
        unit.parentNode.insertBefore(g, unit.nextSibling);
      }
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn-copy';
      btn.dataset.action = 'copy';
      btn.dataset.copy = key;
      btn.textContent = COPY_I18N[lang].label;
      card.appendChild(btn);
    });
    // Isolate numbers/units from RTL text flow
    qsa('.res-val,.bk-val,.live-val,.model-val,.sheet-val').forEach((el) => el.classList.add('mono-ltr'));
  }
  initResultCards();
  if (window.addEventListener) window.addEventListener('scroll', updateHeroCompact, { passive: true });

  const params = new URLSearchParams(window.location.search);
  if (canStore) { try { const se = localStorage.getItem(SAVE_KEY); if (se === '0') saveEnabled = false; } catch (_) {} }
  const prefs = readPrefs();
  const restored = Boolean(prefs && saveEnabled && (prefs.v === 1 || prefs.v === 2));
  if (restored) restorePrefs(prefs);
  const qLang = params.get('lang');
  const qUnit = params.get('unit');
  const qTab = params.get('tab');
  const qTheme = params.get('theme');
  const qShare = params.get('s');
  const shared = decodeShare(qShare);
  if (qLang === 'ar' || qLang === 'fr') lang = qLang;
  if (qUnit === 'us' || qUnit === 'eu') {
    if (!shared && qUnit !== unitSys) convertDimInputs(restored ? unitSys : 'eu', qUnit);
    unitSys = qUnit;
  }
  if (qTab && $('s-' + qTab)) { currentTab = qTab; heroCompact = true; }
  if (qTheme === 'light' || qTheme === 'dark' || qTheme === 'auto') applyTheme(qTheme, false);
  if (shared) applyValues(shared);

  initHelpButtons();
  applyStaticI18n(false);
  applyUnitLabels();
  qsa('.unit-btn').forEach((b) => {
    const active = b.dataset.unit === unitSys;
    b.classList.toggle('active', active);
    b.setAttribute('aria-pressed', String(active));
  });
  setSaveEnabled(saveEnabled, false);
  refreshScenarioOptions();
  show(currentTab, { sync: false });
  updateHeroCompact();
  recalcAll();
  syncUrlState();
  if (canStore && !params.toString()) {
    let seen = false;
    try { seen = localStorage.getItem(WHATSNEW_KEY) === '1'; } catch (_) {}
    if (!seen) showWhatsNew(true);
  }
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  }
  INIT_DONE = true;
  if (document.readyState === 'complete') scheduleCharts();
  else window.addEventListener('load', scheduleCharts, { once: true });
})();
