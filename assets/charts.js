/* Hydroponicalcs DAELMED — interactive Chart.js views (vendored locally, CSP-safe)
 * Chart.js 4.5.1 (MIT) — assets/vendor/chart.umd.js.
 * Palette comes from CSS custom properties; charts update live with inputs,
 * support FR/AR, RTL numeric isolation, pointer/touch/keyboard readouts,
 * reduced motion and A4 print without any inline style attributes.
 */
'use strict';

(() => {
  const Chart = window.Chart;
  if (!Chart) return;

  const instances = new Map();
  const specs = new Map();
  let getContext = () => ({});
  let lang = 'fr';
  let unitSys = 'us';

  /* UI-boundary conversions (core formulas stay inch/lb-based) */
  const LB_PER_KG = 1 / 0.45359237;
  const BTU_PER_KW = 3412.141633;
  const MJ_PER_KBTU = 1.05505585;
  const SQM_PER_SQFT = 0.09290304;
  const SQFT_PER_SQM = 1 / SQM_PER_SQFT;
  const pintToL = (cfg) => 1 / (cfg.PINTS_PER_LITRE || 1.75975);
  let motionOK = !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  /* ---------- Palette from CSS variables (light/dark themes stay in sync) ---------- */
  function cssVar(name, fallback) {
    const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    return v || fallback;
  }
  function rgba(color, alpha) {
    const hex = color.replace('#', '');
    if (!/^[0-9a-f]{6}$/i.test(hex)) return color;
    const r = parseInt(hex.slice(0, 2), 16), g = parseInt(hex.slice(2, 4), 16), b = parseInt(hex.slice(4, 6), 16);
    return `rgba(${r},${g},${b},${alpha})`;
  }
  function palette() {
    return {
      copper: cssVar('--green', '#c97a2b'),
      copperText: cssVar('--green-text', '#e6a45c'),
      ok: cssVar('--ok', '#1e8e5a'),
      blue: cssVar('--blue', '#6fb7e8'),
      amber: cssVar('--amber', '#e8a847'),
      red: cssVar('--red', '#ef7b7b'),
      text: cssVar('--text', '#dce6ef'),
      muted: cssVar('--muted', '#94a9bb'),
      border: cssVar('--border', '#273746'),
      surface: cssVar('--bg-2', '#121b25')
    };
  }
  function toneColor(tone, p) {
    return ({
      pass: p.ok, green: p.ok, ok: p.ok,
      warn: p.amber, amber: p.amber,
      fail: p.red, red: p.red,
      blue: p.blue, copper: p.copper,
      muted: p.muted
    })[tone] || p.copper;
  }
  const uiFont = () => (lang === 'ar' ? "'Noto Kufi Arabic', sans-serif" : "'Plus Jakarta Sans', sans-serif");

  /* ---------- Bilingual dictionary ---------- */
  const T = {
    fr: {
      hours: 'Heures', days: 'Jours', lbs: 'lb propane', kbtu: 'kBTU', pts: 'pt/j',
      small: 'Petites (½ gal)', medium: 'Moyennes (1,5 gal)', large: 'Grandes (2,5 gal)',
      plants: 'Plantes', capacity: 'Capacité', demand: 'Demande', margin: 'Marge',
      activePoint: 'Réglage actuel', units: 'unités', cover: 'Couverture', designMin: 'Min. design (125%)',
      renewal: 'Renouvellement', limit: 'Limite', direct: 'Base', duct: '+25% gaine', filter: '+50% filtre + coudes',
      floor: 'Sol', walls: 'Murs', area: 'Surface', volume: 'Volume', perimeter: 'Périmètre',
      min: 'Minimum 30 W/pi²', optimal: 'Optimal 50 W/pi²', lamps: 'Lampes', grid: 'Grille de distribution',
      month: 'Mois', monthly: 'Mensuel', cumulative: 'Cumulé', budget: 'Budget', day: 'Jour', year: 'Année',
      load: 'Charge', breaker: 'Disjoncteur', maxLoad: '80% continu',
      heat: 'Chaleur lampes', ac: 'A/C requis 125%', ton: '1 tonne réfrig.',
      score: 'Conformité', pass: 'Conforme', warn: 'À vérifier', fail: 'Hors seuil',
      ratios: 'Ratios de dimensionnement', cost12: 'Coût sur 12 mois', humLoad: 'Charge humidité',
      hover: 'Survolez ou touchez une valeur pour le détail',
      tap: 'Touchez une barre pour sélectionner',
      clickBreaker: 'Cliquez un calibre pour l\'appliquer au calcul inverse',
      plantCap: 'Capacité en plantes par taille',
      co2Curve: 'Autonomie CO₂ selon le réservoir',
      humifModels: 'Modèles A70 → A320 vs charge',
      airGauge: 'Délai de renouvellement',
      airStages: 'CFM — pertes de pression cumulées',
      supPlan: 'Plan coté de la salle',
      supSplit: 'Répartition sol / murs',
      lumBars: 'Lampes requises par puissance',
      lumGrid: 'Grille de distribution des luminaires',
      elecCurve: 'Coût mensuel et cumulé (12 mois)',
      circuitGauge: 'Charge sur le disjoncteur',
      circuitScale: 'Calibres normalisés IEC / NFPA',
      wattsLadder: 'Équivalence thermique et marge A/C',
      checkScore: 'Score de conformité',
      checkMatrix: 'Répartition des contrôles',
      sheetRatios: 'Synthèse des charges',
      sheetCost: 'Projection 12 mois (MAD)',
      monthShort: ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin', 'Juil', 'Août', 'Sep', 'Oct', 'Nov', 'Déc']
    },
    ar: {
      hours: 'ساعات', days: 'أيام', lbs: 'رطل بروبان', kbtu: 'كBTU', pts: 'باينت/يوم',
      small: 'صغيرة (½ غالون)', medium: 'متوسطة (1.5 غالون)', large: 'كبيرة (2.5 غالون)',
      plants: 'نباتات', capacity: 'السعة', demand: 'الطلب', margin: 'الهامش',
      activePoint: 'الإعداد الحالي', units: 'وحدة', cover: 'التغطية', designMin: 'الحد الأدنى للتصميم (125%)',
      renewal: 'تجديد الهواء', limit: 'الحد', direct: 'الأساس', duct: '+25% قنوات', filter: '+50% مرشحات + منعطفات',
      floor: 'الأرض', walls: 'الجدران', area: 'المساحة', volume: 'الحجم', perimeter: 'المحيط',
      min: 'الحد الأدنى 30 واط/قدم²', optimal: 'الأمثل 50 واط/قدم²', lamps: 'مصابيح', grid: 'شبكة التوزيع',
      month: 'شهر', monthly: 'شهري', cumulative: 'تراكمي', budget: 'الميزانية', day: 'يوم', year: 'سنة',
      load: 'الحمل', breaker: 'القاطع', maxLoad: '80% مستمر',
      heat: 'حرارة المصابيح', ac: 'التكييف المطلوب 125%', ton: 'طن تبريد واحد',
      score: 'التوافق', pass: 'مطابق', warn: 'يحتاج تحققاً', fail: 'غير مطابق',
      ratios: 'نسب التصميم', cost12: 'التكلفة على 12 شهراً', humLoad: 'حمل الرطوبة',
      hover: 'مرّر أو المس أي قيمة لعرض التفاصيل',
      tap: 'المس أي عمود للتحديد',
      clickBreaker: 'انقر على معايرة لتطبيقها في الحساب العكسي',
      plantCap: 'سعة النباتات حسب الحجم',
      co2Curve: 'استقلالية CO₂ حسب خزان البروبان',
      humifModels: 'طرازات A70 → A320 مقابل الحمل',
      airGauge: 'زمن تجديد الهواء',
      airStages: 'تدفق CFM — فقدان الضغط التراكمي',
      supPlan: 'مخطط الغرفة بأبعادها',
      supSplit: 'توزيع الأرض مقابل الجدران',
      lumBars: 'المصابيح المطلوبة حسب القدرة',
      lumGrid: 'شبكة توزيع المصابيح',
      elecCurve: 'التكلفة الشهرية والتراكمية (12 شهراً)',
      circuitGauge: 'الحمل على القاطع',
      circuitScale: 'المعايرات القياسية IEC / NFPA',
      wattsLadder: 'التكافؤ الحراري وهامش التكييف',
      checkScore: 'نتيجة فحص التوافق',
      checkMatrix: 'توزيع الفحوصات',
      sheetRatios: 'ملخص نسب التحميل',
      sheetCost: 'توقع 12 شهراً (درهم)',
      monthShort: ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'غشت', 'شتنبر', 'أكتوبر', 'نونبر', 'دجنبر']
    }
  };
  /* Unit-aware label overrides */
  const TU = {
    fr: {
      us: {
        tank: 'lb propane', kbtu: 'kBTU', pts: 'pt/j',
        small: 'Petites (½ gal)', medium: 'Moyennes (1,5 gal)', large: 'Grandes (2,5 gal)',
        min: 'Minimum 30 W/pi²', optimal: 'Optimal 50 W/pi²', areaUnit: 'pi²',
        airStages: 'CFM — pertes de pression cumulées',
        heatUnit: 'kBTU/h', heatLine: '12 kBTU/h (1 T)', heatVal: 12, heatDec: 2
      },
      eu: {
        tank: 'kg propane', kbtu: 'MJ', pts: 'L/j',
        small: 'Petites (1,9 L)', medium: 'Moyennes (5,7 L)', large: 'Grandes (9,5 L)',
        min: 'Minimum 323 W/m²', optimal: 'Optimal 538 W/m²', areaUnit: 'm²',
        airStages: 'm³/h — pertes de pression cumulées',
        heatUnit: 'kW', heatLine: '3,52 kW (1 T)', heatVal: 12 / BTU_PER_KW, heatDec: 2
      }
    },
    ar: {
      us: {
        tank: 'رطل بروبان', kbtu: 'كBTU', pts: 'باينت/يوم',
        small: 'صغيرة (½ غالون)', medium: 'متوسطة (1.5 غالون)', large: 'كبيرة (2.5 غالون)',
        min: 'الحد الأدنى 30 واط/قدم²', optimal: 'الأمثل 50 واط/قدم²', areaUnit: 'قدم²',
        airStages: 'CFM — فقدان الضغط التراكمي',
        heatUnit: 'kBTU/ساعة', heatLine: '12 kBTU/ساعة (1 طن)', heatVal: 12, heatDec: 2
      },
      eu: {
        tank: 'كغ بروبان', kbtu: 'ميغاجول', pts: 'لتر/يوم',
        small: 'صغيرة (1,9 لتر)', medium: 'متوسطة (5,7 لتر)', large: 'كبيرة (9,5 لتر)',
        min: 'الحد الأدنى 323 واط/م²', optimal: 'الأمثل 538 واط/م²', areaUnit: 'م²',
        airStages: 'م³/ساعة — فقدان الضغط التراكمي',
        heatUnit: 'كيلوواط', heatLine: '3.52 كيلوواط (1 طن)', heatVal: 12 / BTU_PER_KW, heatDec: 2
      }
    }
  };
  const tr = () => T[lang] || T.fr;
  const tu = () => (TU[lang] || TU.fr)[unitSys];
  const f = (n, d = 1) => (n === null || n === undefined || !isFinite(Number(n))) ? '\u2014' : Number(n).toFixed(d);
  const isol = (s) => (lang === 'ar' ? String(s).replace(/(\d+(?:[.,]\d+)?%?)/g, '\u2066$1\u2069') : String(s));

  /* ---------- Canvas plugin: gauge center, threshold line, crosshair, floor plan, lamp grid ---------- */
  const hcDrawPlugin = {
    id: 'hcDraw',
    afterDatasetsDraw(chart, _args, opts) {
      if (!opts || !opts.hc) return;
      const hc = opts.hc;
      const ctx = chart.ctx, area = chart.chartArea, p = palette();
      ctx.save();
      ctx.direction = lang === 'ar' ? 'rtl' : 'ltr';
      if (hc.center) {
        const cx = (area.left + area.right) / 2, cy = (area.top + area.bottom) / 2;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillStyle = hc.centerColor || p.text;
        ctx.font = `600 ${Math.max(15, Math.min(24, (area.bottom - area.top) * 0.22))}px 'DM Mono', monospace`;
        ctx.fillText(hc.center, cx, cy - 9);
        ctx.fillStyle = p.muted;
        ctx.font = `600 10px ${uiFont()}`;
        ctx.fillText(hc.centerLabel || '', cx, cy + 13);
      }
      if (hc.line && chart.scales[hc.line.axis || 'x']) {
        const vertical = (hc.line.axis || 'x') === 'x';
        const scale = chart.scales[hc.line.axis || 'x'];
        const pos = scale.getPixelForValue(hc.line.value);
        ctx.strokeStyle = hc.line.color || p.copperText;
        ctx.lineWidth = 1.5; ctx.setLineDash([5, 4]);
        ctx.beginPath();
        if (vertical) { ctx.moveTo(pos, area.top); ctx.lineTo(pos, area.bottom); }
        else { ctx.moveTo(area.left, pos); ctx.lineTo(area.right, pos); }
        ctx.stroke(); ctx.setLineDash([]);
        if (hc.line.label) {
          ctx.font = `600 10px ${uiFont()}`;
          ctx.textAlign = vertical ? (pos > (area.left + area.right) / 2 ? 'right' : 'left') : 'left';
          ctx.textBaseline = 'bottom';
          ctx.fillStyle = hc.line.color || p.copperText;
          ctx.fillText(hc.line.label, vertical ? pos + (pos > (area.left + area.right) / 2 ? -5 : 5) : area.left + 4,
            vertical ? area.top - 2 : pos - 4);
        }
      }
      if (hc.crosshair && hc.crosshair.x != null) {
        const x = hc.crosshair.x, y = hc.crosshair.y;
        ctx.strokeStyle = rgba(p.copperText, 0.65);
        ctx.lineWidth = 1; ctx.setLineDash([3, 3]);
        ctx.beginPath(); ctx.moveTo(x, area.top); ctx.lineTo(x, area.bottom); ctx.stroke();
        ctx.setLineDash([]);
        if (y != null) {
          ctx.fillStyle = p.copperText; ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = p.surface; ctx.lineWidth = 2; ctx.stroke();
        }
      }
      if (hc.floorplan) drawFloorplan(ctx, chart, hc.floorplan, p);
      if (hc.lampgrid) drawLampGrid(ctx, chart, hc.lampgrid, p);
      ctx.restore();
    }
  };
  Chart.register(hcDrawPlugin);

  function drawFloorplan(ctx, chart, fp, p) {
    const area = chart.chartArea;
    const w = Math.max(0.5, Number(fp.w) || 1), l = Math.max(0.5, Number(fp.l) || 1);
    const pad = 24, availW = area.right - area.left - pad * 2, availH = area.bottom - area.top - pad * 2;
    const scale = Math.min(availW / w, availH / l);
    const rw = w * scale, rh = l * scale;
    const x = (area.left + area.right - rw) / 2, y = (area.top + area.bottom - rh) / 2;
    ctx.fillStyle = rgba(p.copper, 0.12); ctx.fillRect(x, y, rw, rh);
    ctx.strokeStyle = p.copper; ctx.lineWidth = 2; ctx.strokeRect(x, y, rw, rh);
    ctx.strokeStyle = rgba(p.border, 0.9); ctx.lineWidth = 1;
    for (let i = 1; i < 4; i++) {
      ctx.beginPath(); ctx.moveTo(x + rw * i / 4, y); ctx.lineTo(x + rw * i / 4, y + rh); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x, y + rh * i / 4); ctx.lineTo(x + rw, y + rh * i / 4); ctx.stroke();
    }
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = p.text; ctx.font = `700 13px 'DM Mono', monospace`;
    ctx.fillText(`${f(w, w < 10 ? 1 : 0)} × ${f(l, l < 10 ? 1 : 0)} ${fp.unit}`, x + rw / 2, y + rh / 2 - 10);
    ctx.fillStyle = p.copperText; ctx.font = `600 11px ${uiFont()}`;
    ctx.fillText(`${tr().area}: ${f(fp.area, 0)} ${fp.unit}²`, x + rw / 2, y + rh / 2 + 10);
    ctx.fillStyle = p.muted; ctx.font = `600 10px 'DM Mono', monospace`;
    ctx.fillText(`H ${f(fp.h, 1)} ${fp.unit} · ${f(fp.vol, 0)} ${fp.unit}³`, x + rw / 2, y + rh + 12);
  }

  function drawLampGrid(ctx, chart, lg, p) {
    const area = chart.chartArea;
    const cols = Math.max(1, Math.min(12, lg.cols || 1)), rows = Math.max(1, Math.min(12, lg.rows || 1));
    const pad = 20, x = area.left + pad, y = area.top + pad;
    const w = area.right - area.left - pad * 2, h = area.bottom - area.top - pad * 2;
    ctx.strokeStyle = p.border; ctx.lineWidth = 1; ctx.setLineDash([4, 4]);
    ctx.strokeRect(x, y, w, h); ctx.setLineDash([]);
    const r = Math.max(4, Math.min(12, Math.min(w / cols, h / rows) * 0.3));
    for (let i = 0; i < cols; i++) {
      for (let j = 0; j < rows; j++) {
        const cx = x + w * (i + 0.5) / cols, cy = y + h * (j + 0.5) / rows;
        ctx.fillStyle = rgba(p.copper, 0.18); ctx.beginPath(); ctx.arc(cx, cy, r * 1.45, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = p.copperText; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
    ctx.fillStyle = p.muted; ctx.font = `600 10px ${uiFont()}`;
    ctx.fillText(`${f(lg.total, 0)} × ${lg.watt}W · ${f(lg.area, 1)} ${lg.areaUnit}`, x + w / 2, y - 4);
  }

  /* ---------- Readout DOM (no inline styles, RTL numeric isolation) ---------- */
  function ensureReadout(canvas) {
    const host = canvas.parentElement;
    if (!host) return null;
    let ro = host.querySelector(':scope > .chart-readout');
    if (!ro) {
      ro = document.createElement('div');
      ro.className = 'chart-readout';
      ro.setAttribute('role', 'status');
      ro.setAttribute('aria-live', 'polite');
      ro.dir = 'auto';
      host.appendChild(ro);
    }
    return ro;
  }
  function setReadout(canvas, text, active = false) {
    const ro = ensureReadout(canvas);
    const display = isol(text);
    if (ro && ro.textContent !== display) ro.textContent = display;
    ro && ro.classList.toggle('is-active', active);
    canvas.setAttribute('aria-label', text);
  }
  function isVisible(canvas) {
    return Boolean(canvas && canvas.offsetParent !== null && canvas.getClientRects().length);
  }
  function baseScaleOptions(p) {
    return {
      grid: { color: rgba(p.border, 0.7), drawTicks: false },
      border: { display: false },
      ticks: { color: p.muted, font: { family: lang === 'ar' ? "'Noto Kufi Arabic', sans-serif" : "'DM Mono', monospace", size: 10 }, maxRotation: 0, autoSkip: true }
    };
  }
  function baseOptions(spec, p, canvas) {
    const t = tr();
    return Object.assign({
      responsive: true,
      maintainAspectRatio: false,
      animation: motionOK ? { duration: 240, easing: 'easeOutQuart' } : false,
      locale: lang === 'ar' ? 'ar-MA' : 'fr-MA',
      layout: { padding: { top: 16, right: 8, bottom: 2, left: 4 } },
      plugins: {
        legend: { display: Boolean(spec.legend), labels: { color: p.muted, boxWidth: 10, boxHeight: 10, font: { size: 10, family: uiFont() } } },
        tooltip: { enabled: false },
        hcDraw: { hc: spec.hc || {} }
      },
      onHover(_ev, elements, chart) {
        const active = elements && elements.length ? elements[0] : null;
        const hc = chart.options.plugins.hcDraw.hc;
        if (active && (chart.config.type === 'line' || chart.config.type === 'bar') && chart.options.indexAxis !== 'y') {
          const meta = chart.getDatasetMeta(active.datasetIndex);
          const pt = meta && meta.data[active.index];
          hc.crosshair = pt ? { x: pt.x, y: pt.y } : null;
        } else hc.crosshair = null;
        setReadout(canvas, (active && spec.onHover ? spec.onHover(elements, chart) : null) || t.hover, Boolean(active));
        chart.draw();
      },
      onLeave(_ev, chart) {
        chart.options.plugins.hcDraw.hc.crosshair = null;
        setReadout(canvas, spec.summary || t.hover, false);
        chart.draw();
      },
      onClick(ev, elements, chart) {
        if (spec.onClick) spec.onClick(elements, chart, ev);
      }
    }, spec.options || {});
  }

  function render(id, spec) {
    specs.set(id, spec);
    const canvas = document.getElementById(id);
    if (!canvas || !isVisible(canvas)) return;
    const p = palette();
    setReadout(canvas, spec.summary || tr().hover, false);
    const options = baseOptions(spec, p, canvas);
    let chart = instances.get(id);
    if (chart && chart.canvas === canvas) {
      chart.data = Object.assign({}, spec.data);
      chart.options = options;
      chart.update('none');
    } else {
      if (chart) chart.destroy();
      chart = new Chart(canvas, { type: spec.type || 'bar', data: Object.assign({}, spec.data), options });
      instances.set(id, chart);
    }
  }
  function flush() { for (const [id, spec] of specs.entries()) render(id, spec); }
  function refresh() {
    for (const chart of instances.values()) chart.destroy();
    instances.clear();
    flush();
  }
  function setLang(l) {
    lang = l === 'ar' ? 'ar' : 'fr';
    Chart.defaults.font.family = uiFont();
    refresh();
  }
  function init(contextGetter) {
    getContext = contextGetter;
    const ctx = getContext() || {};
    lang = ctx.lang || 'fr';
    unitSys = ctx.unitSys === 'eu' ? 'eu' : 'us';
    Chart.defaults.font.family = uiFont();
    if (window.matchMedia) {
      const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
      const fn = () => { motionOK = !mq.matches; };
      if (mq.addEventListener) mq.addEventListener('change', fn);
      else if (mq.addListener) mq.addListener(fn);
      const pm = window.matchMedia('print');
      const onPrint = () => { window.setTimeout(() => { buildAll(getContext() || {}); refresh(); }, 0); };
      if (pm.addEventListener) pm.addEventListener('change', onPrint);
      else if (pm.addListener) pm.addListener(onPrint);
    }
  }
  function updateAll() {
    const ctx = getContext() || {};
    lang = ctx.lang || 'fr';
    unitSys = ctx.unitSys === 'eu' ? 'eu' : 'us';
    Chart.defaults.font.family = uiFont();
    buildAll(ctx);
    flush();
  }

  /* =====================================================================
     Chart specifications for all 11 calculators
     ===================================================================== */
  function buildAll(ctx) {
    const { LAST = {}, CFG = {}, unitSys: sys = 'us', inputs = {}, compliance = null, actions = {} } = ctx;
    unitSys = sys === 'eu' ? 'eu' : 'us';
    const t = tr(), u = tu();
    const eu = unitSys === 'eu';
    const p = palette();
    const bk = (tone) => toneColor(tone, p);
    const chart = (id, spec) => render(id, spec);
    const axis = (extra = {}) => Object.assign(baseScaleOptions(p), extra);

    /* 1. Réservoir — plant capacity by size + current demand line */
    if (LAST.wt) {
      const r = LAST.wt;
      const demand = Number(inputs['hum-plants']) || 0;
      const rows = [
        { label: u.small, val: r.plantsSmall, tone: demand <= r.plantsSmall ? 'pass' : 'copper' },
        { label: u.medium, val: r.plantsMedium, tone: demand <= r.plantsMedium ? 'pass' : 'copper' },
        { label: u.large, val: r.plantsLarge, tone: demand <= r.plantsLarge ? 'pass' : 'copper' }
      ];
      chart('ch-wt', {
        type: 'bar',
        summary: `${t.demand}: ${f(demand, 0)} · ${u.medium}: ${f(r.plantsMedium, 0)} · ${u.large}: ${f(r.plantsLarge, 0)}`,
        data: {
          labels: rows.map((x) => x.label),
          datasets: [{ data: rows.map((x) => x.val), backgroundColor: rows.map((x) => bk(x.tone)), borderRadius: 5, barThickness: 16 }]
        },
        options: {
          indexAxis: 'y',
          scales: {
            x: axis({ beginAtZero: true, max: Math.max(1, ...rows.map((x) => x.val), demand) * 1.12,
              title: { display: true, text: t.plants, color: p.muted, font: { size: 10, family: uiFont() } } }),
            y: axis({ grid: { display: false } })
          }
        },
        hc: { line: { axis: 'x', value: demand, color: p.copperText, label: `${t.demand}: ${f(demand, 0)}` } },
        onHover(els) {
          if (!els.length) return null;
          const x = rows[els[0].index];
          return `${x.label} · ${t.capacity}: ${f(x.val, 0)} ${t.plants} · ${t.demand}: ${f(demand, 0)} · ${t.margin}: ${f(x.val - demand, 0)}`;
        }
      });
    }

    /* 2. CO₂ — runtime curve vs propane tank size at current generator power */
    if (LAST.co2) {
      const r = LAST.co2;
      const res = Number(inputs['co2-res']) || (eu ? 2.27 : 5);
      const gen = Number(inputs['co2-gen']) || (eu ? 2.93 : 10000);
      const factor = CFG.PROPANE_BTU_PER_LB || 21548;
      const toLb = eu ? LB_PER_KG : 1;
      const genBtu = eu ? gen * BTU_PER_KW : gen;
      const pts = [0.25, 0.5, 0.75, 1, 1.25].map((k) => {
        const shown = Math.max(eu ? 0.25 : 0.5, res * k), lbs = shown * toLb, hrs = (lbs * factor) / genBtu;
        const kbtu = (lbs * factor) / 1000;
        return { x: shown, y: hrs, days: hrs / 24, energy: eu ? kbtu * MJ_PER_KBTU : kbtu, cur: k === 1 };
      });
      chart('ch-co2', {
        type: 'line',
        summary: `${t.activePoint}: ${f(res, eu ? 2 : 1)} ${u.tank} → ${f(r.hours, 1)} ${t.hours} · ${f(r.days, 2)} ${t.days}`,
        data: {
          labels: pts.map((q) => `${f(q.x, q.x < 10 ? (eu ? 2 : 1) : 0)} ${eu ? 'kg' : 'lb'}`),
          datasets: [{
            data: pts.map((q) => q.y),
            borderColor: p.copper, backgroundColor: rgba(p.copper, 0.16), fill: true,
            tension: 0.32, borderWidth: 2.5, pointRadius: pts.map((q) => (q.cur ? 5 : 3.5)),
            pointBackgroundColor: pts.map((q) => (q.cur ? p.copperText : p.blue)),
            pointBorderColor: p.surface, pointBorderWidth: 2
          }]
        },
        options: {
          scales: {
            x: axis({ title: { display: true, text: u.tank, color: p.muted, font: { size: 10, family: uiFont() } } }),
            y: axis({ beginAtZero: true, title: { display: true, text: t.hours, color: p.muted, font: { size: 10, family: uiFont() } } })
          }
        },
        hc: { line: { axis: 'y', value: r.hours, color: rgba(p.copperText, 0.55), label: `${f(r.hours, 1)} h` } },
        onHover(els) {
          if (!els.length) return null;
          const q = pts[els[0].index];
          return `${f(q.x, eu ? 2 : 1)} ${u.tank} → ${f(q.y, 1)} ${t.hours} · ${f(q.days, 2)} ${t.days} · ${f(q.energy, eu ? 1 : 0)} ${u.kbtu}`;
        }
      });
    }

    /* 3. Déshumidificateur — A70…A320 models vs humidity load */
    if (LAST.humif) {
      const r = LAST.humif;
      const scale = eu ? pintToL(CFG) : 1;
      const need = (Number(r.total) || 0) * scale, maxCap = 320 * scale;
      const models = CFG.DEHUMIDIFIER_MODELS || [];
      chart('ch-humif', {
        type: 'bar',
        summary: `${t.demand}: ${f(need, 2)} ${u.pts} · ${t.activePoint}: ${r.recommended ? r.recommended.id : 'A320 ×' + Math.ceil(need / maxCap)}`,
        data: {
          labels: models.map((m) => m.id),
          datasets: [{
            data: models.map((m) => m.capacity * scale),
            backgroundColor: models.map((m) => (r.recommended ? r.recommended.id === m.id : m.id === 'A320')
              ? bk('pass') : rgba(p.muted, 0.45)),
            borderRadius: 5, barThickness: 18
          }]
        },
        options: {
          indexAxis: 'y',
          scales: {
            x: axis({ beginAtZero: true, max: Math.max(maxCap, need * 1.12),
              title: { display: true, text: u.pts, color: p.muted, font: { size: 10, family: uiFont() } } }),
            y: axis({ grid: { display: false } })
          }
        },
        hc: { line: { axis: 'x', value: need, color: p.copperText, label: `${t.demand}: ${f(need, 1)}` } },
        onHover(els) {
          if (!els.length) return null;
          const m = models[els[0].index], cap = m.capacity * scale;
          const units = Math.max(1, Math.ceil(need / cap));
          return `${m.id}: ${f(cap, eu ? 1 : 0)} ${u.pts} · ${units} ${t.units} → ${f(units * cap, eu ? 1 : 0)} ${t.cover}`;
        },
        onClick(els) {
          if (!els.length || !actions.showHumifModel) return;
          const m = models[els[0].index];
          if (m) actions.showHumifModel(m.id);
        }
      });
    }

    /* 4. Ventilation — renewal gauge + stacked pressure-loss bars */
    if (LAST.air) {
      const r = LAST.air, lim = CFG.AIR_CHANGE_MIN || 5;
      const status = Math.abs(r.freq - lim) < 0.01 ? 'pass' : r.freq <= lim * 1.6 ? 'warn' : 'fail';
      chart('ch-air-gauge', {
        type: 'doughnut',
        summary: `${t.renewal}: ${f(r.freq, 1)} min · ${t.limit}: ${f(lim, 0)} min`,
        data: { labels: [t.renewal, t.margin], datasets: [{ data: [Math.min(100, (lim / Math.max(lim, r.freq)) * 100), Math.max(0, 100 - (lim / Math.max(lim, r.freq)) * 100)], backgroundColor: [bk(status), rgba(p.border, 0.8)], borderWidth: 0, cutout: '76%' }] },
        options: { cutout: '76%', rotation: -90 },
        hc: { center: `${f(r.freq, 1)} min`, centerLabel: t.renewal, centerColor: bk(status) },
        onHover() {
          return `${t.renewal}: ${f(r.freq, 1)} min · ${t.volume}: ${f(r.vol, 0)} ${r.volLabel} · ${t.direct}: ${f(r.cfm, 0)} ${r.cfmLabel}`;
        }
      });
      chart('ch-air-stages', {
        type: 'bar',
        summary: `${u.airStages} · ${t.direct}: ${f(r.cfm, 0)} · ${t.duct}: ${f(r.cfm25, 0)} · ${t.filter}: ${f(r.cfm50, 0)} ${r.cfmLabel}`,
        data: {
          labels: [t.direct, t.duct, t.filter],
          datasets: [{ data: [r.cfm, r.cfm25, r.cfm50], backgroundColor: [rgba(p.blue, 0.8), rgba(p.copper, 0.85), bk('pass')], borderRadius: 5, barThickness: 18 }]
        },
        options: {
          indexAxis: 'y',
          scales: {
            x: axis({ beginAtZero: true, title: { display: true, text: r.cfmLabel, color: p.muted, font: { size: 10, family: uiFont() } } }),
            y: axis({ grid: { display: false } })
          }
        },
        onHover(els) {
          if (!els.length) return null;
          const vals = [r.cfm, r.cfm25, r.cfm50], labs = [t.direct, t.duct, t.filter], i = els[0].index;
          return `${labs[i]}: ${f(vals[i], 0)} ${r.cfmLabel} (+${f((vals[i] / Math.max(0.001, r.cfm) - 1) * 100, 0)}%)`;
        }
      });
    }

    /* 5. Surface salle — scaled floor plan + floor/walls split */
    if (LAST.sup) {
      const r = LAST.sup;
      const len = unitSys === 'us' ? (lang === 'ar' ? 'قدم' : 'ft') : (lang === 'ar' ? 'م' : 'm');
      const supW = Number(inputs['sup-w']) || 0, supL = Number(inputs['sup-l']) || 0, supH = Number(inputs['sup-h']) || 0;
      const floor = supW * supL;
      const walls = Math.max(0, r.walls - floor);
      chart('ch-sup-plan', {
        type: 'scatter',
        summary: `${f(supW, 1)} × ${f(supL, 1)} × ${f(supH, 1)} ${len} · ${t.area}: ${f(r.area, 0)} ${r.aUnit}`,
        data: { datasets: [] },
        options: { scales: { x: { display: false, min: 0, max: 1 }, y: { display: false, min: 0, max: 1 } } },
        hc: { floorplan: { w: supW, l: supL, h: supH, area: r.area, vol: r.vol, unit: len } },
        onHover() {
          return `${t.area}: ${f(r.area, 0)} ${r.aUnit} · ${t.volume}: ${f(r.vol, 0)} ${r.vUnit} · ${t.perimeter}: ${f(r.peri, 1)} ${len}`;
        },
        onClick(_els, _ch, ev) {
          if (!actions.cyclePlanField || ev == null) return;
          actions.cyclePlanField();
        }
      });
      chart('ch-sup-split', {
        type: 'doughnut',
        summary: `${t.floor}: ${f(floor, 0)} ${r.aUnit} · ${t.walls}: ${f(walls, 0)} ${r.aUnit}`,
        data: { labels: [t.floor, t.walls], datasets: [{ data: [Math.max(0, floor), walls], backgroundColor: [rgba(p.copper, 0.9), rgba(p.blue, 0.8)], borderWidth: 0, cutout: '62%' }] },
        options: { cutout: '62%' },
        hc: { center: f(r.area, 0), centerLabel: `${t.area} (${r.aUnit})` },
        onHover(els) {
          if (!els.length) return null;
          const v = els[0].index === 0 ? floor : walls;
          return `${els[0].index === 0 ? t.floor : t.walls}: ${f(v, 0)} ${r.aUnit} (${f((v / Math.max(1, r.walls)) * 100, 0)}%)`;
        }
      });
    }

    /* 6. Luminaire — min/optimal lamp counts + overhead distribution grid */
    if (LAST.lum) {
      const r = LAST.lum, watts = CFG.LUMINAIRE_WATTS || [315, 400, 600, 630, 750, 1000];
      const optW = 630;
      const areaShown = r.areaSqFt * (eu ? SQM_PER_SQFT : 1);
      const dMin = Math.round(CFG.WATTS_MIN_PER_SQFT * (eu ? SQFT_PER_SQM : 1));
      const dOpt = Math.round(CFG.WATTS_OPT_PER_SQFT * (eu ? SQFT_PER_SQM : 1));
      const dUnit = eu ? (lang === 'ar' ? 'واط/م²' : 'W/m²') : (lang === 'ar' ? 'واط/قدم²' : 'W/pi²');
      const rows = watts.map((w) => ({ w, min: r.byWatt[w].min, opt: r.byWatt[w].opt }));
      chart('ch-lum', {
        type: 'bar', legend: true,
        summary: `${t.area}: ${f(areaShown, eu ? 2 : 1)} ${u.areaUnit} · ${optW}W: ${f(r.byWatt[optW] ? r.byWatt[optW].opt : 0, 0)} ${t.lamps} (${u.optimal})`,
        data: {
          labels: rows.map((x) => x.w + ' W'),
          datasets: [
            { label: u.min, data: rows.map((x) => x.min), backgroundColor: rgba(p.blue, 0.85), borderRadius: 4 },
            { label: u.optimal, data: rows.map((x) => x.opt), backgroundColor: p.copper, borderRadius: 4 }
          ]
        },
        options: { scales: { x: axis({ beginAtZero: true, ticks: Object.assign(axis().ticks, { stepSize: 1 }) }), y: axis({ grid: { display: false } }) } },
        onHover(els) {
          if (!els.length) return null;
          const x = rows[els[0].index];
          return `${x.w}W · ${u.min}: ${x.min} ${t.lamps} (${dMin} ${dUnit}) · ${u.optimal}: ${x.opt} ${t.lamps} (${dOpt} ${dUnit})`;
        }
      });
      const trays = Math.max(1, Number(inputs['lum-trays']) || 1);
      const perTray = Math.max(1, Math.ceil((r.byWatt[optW] ? r.byWatt[optW].opt : 1) / trays));
      const cols = Math.max(1, Math.round(Math.sqrt(perTray * (Number(inputs['lum-w']) || 1) / Math.max(1, Number(inputs['lum-l']) || 1))));
      chart('ch-lum-grid', {
        type: 'scatter',
        summary: `${t.grid}: ${f(r.byWatt[optW] ? r.byWatt[optW].opt : 0, 0)} × ${optW}W · ${trays} ${lang === 'ar' ? 'طاولة' : 'table(s)'}`,
        data: { datasets: [] },
        options: { scales: { x: { display: false, min: 0, max: 1 }, y: { display: false, min: 0, max: 1 } } },
        hc: { lampgrid: { cols, rows: Math.max(1, Math.ceil(perTray / cols)), total: r.byWatt[optW] ? r.byWatt[optW].opt : 0, watt: optW, area: areaShown, areaUnit: u.areaUnit } },
        onHover() {
          return `${t.grid}: ${f(r.byWatt[optW] ? r.byWatt[optW].opt : 0, 0)} × ${optW}W · ${dOpt} ${dUnit} · ${f(areaShown, eu ? 2 : 1)} ${u.areaUnit}`;
        }
      });
    }

    /* 7. Électricité — 12-month monthly & cumulative cost + budget line */
    if (LAST.elec) {
      const r = LAST.elec;
      const months = t.monthShort;
      const monthly = months.map(() => r.costMonth);
      const cumulative = monthly.map((_, i) => r.costMonth * (i + 1));
      const budget = Number(inputs['rev-budget']) || 0;
      chart('ch-elec', {
        type: 'bar', legend: true,
        summary: `${t.day}: ${f(r.costDay, 2)} MAD · ${t.month}: ${f(r.costMonth, 2)} MAD · ${t.year}: ${f(r.costYear, 2)} MAD`,
        data: {
          labels: months,
          datasets: [
            { type: 'bar', label: t.monthly, data: monthly, backgroundColor: rgba(p.blue, 0.8), borderRadius: 4, yAxisID: 'y' },
            { type: 'line', label: t.cumulative, data: cumulative, borderColor: p.copper, backgroundColor: p.copper, borderWidth: 2, tension: 0.3, pointRadius: 2.5, yAxisID: 'y1' }
          ]
        },
        options: {
          scales: {
            x: axis(),
            y: axis({ beginAtZero: true, position: 'left', title: { display: true, text: 'MAD', color: p.muted, font: { size: 10 } } }),
            y1: axis({ beginAtZero: true, position: 'right', grid: { display: false } })
          }
        },
        hc: budget > 0 && budget <= Math.max(...cumulative) * 1.3
          ? { line: { axis: 'y1', value: budget, color: p.amber, label: `${t.budget}: ${f(budget, 0)} MAD` } } : {},
        onHover(els) {
          if (!els.length) return null;
          const i = els[0].index, tariff = Number(inputs['el-rate']) || CFG.DEFAULT_TARIFF_MAD || 0.0901;
          return `${months[i]} · ${t.monthly}: ${f(monthly[i], 2)} MAD (${f(monthly[i] / tariff, 1)} kWh) · ${t.cumulative}: ${f(cumulative[i], 2)} MAD`;
        }
      });
    }

    /* 8. Circuit — load gauge + clickable standard breaker scale */
    if (LAST.circuit) {
      const r = LAST.circuit;
      const pct = r.breaker > 0 ? (r.amp100 / r.breaker) * 100 : 0;
      const st = pct <= 80 ? 'pass' : pct <= 90 ? 'warn' : 'fail';
      chart('ch-circuit-gauge', {
        type: 'doughnut',
        summary: `${t.load}: ${f(pct, 0)}% · ${t.breaker}: ${f(r.breaker, 0)} A · ${f(r.amp100, 2)} A / ${f(r.ampMin, 0)} A min`,
        data: { labels: [t.load, t.margin], datasets: [{ data: [Math.min(100, pct), Math.max(0, 100 - pct)], backgroundColor: [bk(st), rgba(p.border, 0.8)], borderWidth: 0, cutout: '76%' }] },
        options: { cutout: '76%', rotation: -90 },
        hc: { center: `${f(pct, 0)}%`, centerLabel: `${f(r.breaker, 0)} A`, centerColor: bk(st) },
        onHover() {
          return `${t.load}: ${f(r.amp100, 2)} A / ${f(r.breaker, 0)} A (${f(pct, 0)}%) · ${t.maxLoad}: ${f(r.breaker * 0.8, 2)} A · ${t.designMin}: ${f(r.ampMin, 0)} A`;
        }
      });
      const volt = Number(inputs['rev-volt2']) || 220;
      const revBreaker = Number(inputs['rev-breaker']) || 0;
      let sizes = (CFG.BREAKER_SIZES || []).filter((s) => s <= Math.max(63, r.breaker * 3.2, revBreaker));
      if (sizes.length > 12) sizes = sizes.slice(-12);
      if (r.breaker > 0 && !sizes.includes(r.breaker)) sizes.push(r.breaker);
      sizes.sort((a, b) => a - b);
      chart('ch-circuit-scale', {
        type: 'bar',
        summary: `${t.tap} · ${t.breaker}: ${f(r.breaker, 0)} A`,
        data: {
          labels: sizes.map((s) => s + ' A'),
          datasets: [{
            data: sizes.map((s) => s * volt * 0.8 / 1000),
            backgroundColor: sizes.map((s) => s === r.breaker ? bk('pass') : s === revBreaker ? p.copper : rgba(p.muted, 0.45)),
            borderRadius: 4
          }]
        },
        options: {
          scales: {
            x: axis({ grid: { display: false } }),
            y: axis({ beginAtZero: true, title: { display: true, text: 'kW (80%)', color: p.muted, font: { size: 10 } } })
          }
        },
        onHover(els) {
          if (!els.length) return null;
          const s = sizes[els[0].index];
          return `${s} A · ${f(s * volt * 0.8 / 1000, 2)} kW (80%) · ${f(s * volt, 0)} W`;
        },
        onClick(els) {
          if (!els.length || !actions.setRevBreaker) return;
          const s = sizes[els[0].index];
          if (s) actions.setRevBreaker(s);
        }
      });
    }

    /* 9. Watts → BTU — thermal ladder + 125% A/C margin */
    if (LAST.btu) {
      const r = LAST.btu;
      const heat = eu ? r.btu / BTU_PER_KW : r.btu / 1000;
      const ac = eu ? r.btuAC / BTU_PER_KW : r.btuAC / 1000;
      const rows = [
        { label: t.heat, val: heat, tone: 'blue' },
        { label: t.ac, val: ac, tone: 'pass' },
        { label: t.ton, val: u.heatVal, tone: 'copper' }
      ];
      chart('ch-watts', {
        type: 'bar',
        summary: eu
          ? `${f(r.totalW, 0)} W = ${f(r.kw, 3)} kW · ${f(r.kj, 0)} kJ/h · ${lang === 'ar' ? 'تكييف' : 'A/C'} ${f(r.acKw, 3)} kW`
          : `${f(r.totalW, 0)} W = ${f(r.btu, 0)} BTU/h · ${f(r.kw, 3)} kW · ${f(r.kj, 0)} kJ/h · ${f(r.btuAC, 0)} BTU/h A/C`,
        data: {
          labels: rows.map((x) => x.label),
          datasets: [{ data: rows.map((x) => x.val), backgroundColor: rows.map((x) => bk(x.tone)), borderRadius: 5, barThickness: 18 }]
        },
        options: {
          indexAxis: 'y',
          scales: {
            x: axis({ beginAtZero: true, title: { display: true, text: u.heatUnit, color: p.muted, font: { size: 10 } } }),
            y: axis({ grid: { display: false } })
          }
        },
        hc: { line: { axis: 'x', value: u.heatVal, color: rgba(p.copperText, 0.7), label: u.heatLine } },
        onHover(els) {
          if (!els.length) return null;
          const x = rows[els[0].index];
          return eu
            ? `${x.label}: ${f(x.val, u.heatDec)} ${u.heatUnit} · ${f(r.totalW, 0)} W · ${f(r.kj, 0)} kJ/h · ${f(r.tons, 2)} T`
            : `${x.label}: ${f(x.val, u.heatDec)} ${u.heatUnit} · ${f(r.totalW, 0)} W · ${f(r.kw, 3)} kW · ${f(r.kj, 0)} kJ/h · ${f(r.tons, 2)} T`;
        }
      });
    }

    /* 10. Conformité — score doughnut + status distribution */
    if (compliance) {
      const total = compliance.checks.length || 1;
      const score = Math.round(((compliance.passed + compliance.warnings * 0.5) / total) * 100);
      const st = compliance.status;
      chart('ch-check-score', {
        type: 'doughnut',
        summary: `${t.score}: ${score}% · ${compliance.passed} ${t.pass} · ${compliance.warnings} ${t.warn} · ${compliance.failures} ${t.fail}`,
        data: {
          labels: [t.pass, t.warn, t.fail],
          datasets: [{
            data: [compliance.passed, compliance.warnings, compliance.failures],
            backgroundColor: [bk('pass'), bk('warn'), bk('fail')], borderWidth: 0, cutout: '72%'
          }]
        },
        options: { cutout: '72%', rotation: -90 },
        hc: { center: `${score}%`, centerLabel: t[st] || t.score, centerColor: bk(st) },
        onHover(els) {
          if (!els.length) return null;
          const labs = [t.pass, t.warn, t.fail], vals = [compliance.passed, compliance.warnings, compliance.failures];
          return `${labs[els[0].index]}: ${vals[els[0].index]} / ${total}`;
        },
        onClick(els) {
          if (!els.length || !actions.jumpCheck) return;
          const first = compliance.checks.find((c) => c.status === ['pass', 'warn', 'fail'][els[0].index]);
          if (first) actions.jumpCheck(first.id);
        }
      });
      chart('ch-check-matrix', {
        type: 'bar',
        summary: `${total} ${lang === 'ar' ? 'فحوصات' : 'contrôles'} · ${f(score, 0)}%`,
        data: {
          labels: [t.pass, t.warn, t.fail],
          datasets: [{ data: [compliance.passed, compliance.warnings, compliance.failures], backgroundColor: [bk('pass'), bk('warn'), bk('fail')], borderRadius: 5, barThickness: 18 }]
        },
        options: {
          indexAxis: 'y',
          scales: {
            x: axis({ beginAtZero: true, max: total, ticks: { stepSize: 1, color: p.muted, font: { size: 10 } } }),
            y: axis({ grid: { display: false } })
          }
        },
        onHover(els) {
          if (!els.length) return null;
          const labs = [t.pass, t.warn, t.fail], vals = [compliance.passed, compliance.warnings, compliance.failures];
          return `${labs[els[0].index]}: ${vals[els[0].index]} / ${total}`;
        }
      });
    }

    /* 11. Fiche Projet — mini summary ratios + 12-month cost projection */
    if (LAST.sheet) {
      const ratios = [];
      if (LAST.wt) ratios.push({ label: t.plants, val: (Number(inputs['hum-plants']) / Math.max(1, LAST.wt.plantsMedium)) * 100, tone: 'copper' });
      if (LAST.humif) ratios.push({ label: t.humLoad, val: (LAST.humif.total / 320) * 100, tone: 'blue' });
      if (LAST.circuit) ratios.push({ label: t.load, val: (LAST.circuit.amp100 / Math.max(1, LAST.circuit.breaker)) * 100, tone: 'pass' });
      const acInput = (Number(inputs['chk-ac-btu']) || 0) * (eu ? BTU_PER_KW : 1);
      if (LAST.btu && acInput > 0) ratios.push({ label: t.ac, val: (acInput / Math.max(1, LAST.btu.btuAC)) * 100, tone: 'pass' });
      chart('ch-sheet-ratios', {
        type: 'bar',
        summary: `${t.ratios}: ` + ratios.map((x) => `${x.label} ${f(x.val, 0)}%`).join(' · '),
        data: {
          labels: ratios.map((x) => x.label),
          datasets: [{ data: ratios.map((x) => x.val), backgroundColor: ratios.map((x) => bk(x.tone)), borderRadius: 5, barThickness: 14 }]
        },
        options: {
          indexAxis: 'y',
          scales: {
            x: axis({ beginAtZero: true, max: 140, ticks: { callback: (v) => v + '%', color: p.muted, font: { size: 10 } } }),
            y: axis({ grid: { display: false } })
          }
        },
        hc: { line: { axis: 'x', value: 100, color: p.copperText, label: '100%' } },
        onHover(els) {
          if (!els.length) return null;
          const x = ratios[els[0].index];
          return `${x.label}: ${f(x.val, 0)}% (${x.val <= 100 ? t.pass : t.fail})`;
        }
      });
      const costMonth = LAST.elec ? Number(LAST.elec.costMonth) : 0;
      const cumulative = t.monthShort.map((_, i) => costMonth * (i + 1));
      chart('ch-sheet-cost', {
        type: 'line',
        summary: `${t.cost12}: ${f(cumulative[cumulative.length - 1] || 0, 2)} MAD`,
        data: {
          labels: t.monthShort,
          datasets: [{ data: cumulative, borderColor: p.copper, backgroundColor: rgba(p.copper, 0.14), fill: true, tension: 0.3, borderWidth: 2, pointRadius: 2.5 }]
        },
        options: {
          scales: { x: axis(), y: axis({ beginAtZero: true, ticks: { color: p.muted, font: { size: 9 }, maxTicksLimit: 5 } }) }
        },
        onHover(els) {
          if (!els.length) return null;
          const i = els[0].index, tariff = Number(inputs['el-rate']) || CFG.DEFAULT_TARIFF_MAD || 0.0901;
          return `${t.monthShort[i]}: ${f(cumulative[i], 2)} MAD · ${f(cumulative[i] / tariff, 1)} kWh`;
        }
      });
    }
  }

  window.HCCharts = { init, updateAll, flush, refresh, setLang };
})();
