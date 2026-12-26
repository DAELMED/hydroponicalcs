/* Hydroponicalcs DAELMED — pure calculation core
 * Zero dependencies. Works in the browser (window.HydroCalc) and Node (module.exports).
 * All functions validate their inputs and throw ValidationError on invalid values.
 * SCHEMA is the single source of truth for validation bounds and field labels.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.HydroCalc = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const CONSTANTS = Object.freeze({
    LITRES_PER_GALLON: 3.785411784,
    IN3_PER_GALLON: 231,
    PROPANE_BTU_PER_LB: 21548,
    PINTS_PER_LITRE: 1.75975, // imperial pints
    BTU_PER_WATT: 3.412141633,
    BTU_TO_KJ: 1.05506,
    BTU_PER_TON: 12000,
    AIR_CHANGE_MIN: 5,
    DUCT_FACTOR: 1.25,
    FILTER_FACTOR: 1.5,
    WATTS_MIN_PER_SQFT: 30,
    WATTS_OPT_PER_SQFT: 50,
    BREAKER_SAFETY_FACTOR: 1.25, // 80% continuous-load rule
    DAYS_PER_MONTH: 30.4375,
    DAYS_PER_YEAR: 365.25,
    DEFAULT_TARIFF_MAD: 0.0901,
    LUMINAIRE_WATTS: [315, 400, 600, 630, 750, 1000],
    DEHUMIDIFIER_MODELS: [
      { id: 'A70', capacity: 70 },
      { id: 'A95', capacity: 95 },
      { id: 'A130', capacity: 130 },
      { id: 'A210', capacity: 210 },
      { id: 'A320', capacity: 320 }
    ],
    BREAKER_SIZES: [6, 10, 16, 20, 25, 32, 40, 50, 63, 80, 100, 125, 160, 200, 250, 300, 400, 500, 630, 800, 1000, 1250, 1600, 2000]
  });

  const MAX_VALUE = 1e7;

  /* ---------- Shared validation schema (UI + tests + core) ---------- */
  const SCHEMA = Object.freeze({
    l:       { kind: 'positive',     max: MAX_VALUE },
    w:       { kind: 'positive',     max: MAX_VALUE },
    h:       { kind: 'positive',     max: MAX_VALUE },
    res:     { kind: 'positive',     max: 1e6 },
    gen:     { kind: 'positive',     max: 1e8 },
    plants:  { kind: 'positive',     max: MAX_VALUE },
    waterL:  { kind: 'non_negative', max: MAX_VALUE },
    runoff:  { kind: 'percent' },
    hvac:    { kind: 'percent' },
    sweat:   { kind: 'percent' },
    watt:    { kind: 'positive',     max: 1e6 },
    lamps:   { kind: 'positive',     max: MAX_VALUE },
    hours:   { kind: 'positive',     max: 24 },
    days:    { kind: 'positive',     max: 366 },
    rate:    { kind: 'non_negative', max: 1000 },
    volt:    { kind: 'positive',     max: 10000 },
    qty:     { kind: 'positive',     max: MAX_VALUE },
    trays:   { kind: 'positive',     max: MAX_VALUE },
    n:       { kind: 'positive',     max: MAX_VALUE },
    budget:  { kind: 'positive',     max: 1e9 },
    breaker: { kind: 'positive',     max: 1e5 },
    acBtu:   { kind: 'non_negative', max: 1e8 }
  });

  const FIELD_LABELS = Object.freeze({
    fr: {
      l: 'Longueur', w: 'Largeur', h: 'Hauteur / profondeur', res: 'Capacité propane', gen: 'Puissance générateur',
      plants: 'Nombre de plantes', waterL: 'Eau par plante', runoff: 'Écoulement', hvac: 'HVAC', sweat: 'Transpiration',
      watt: 'Puissance / wattage', lamps: "Nombre d'ampoules", hours: 'Heures/jour', days: 'Jours', rate: 'Tarif kWh',
      volt: 'Voltage', qty: 'Quantité', trays: 'Nombre de tables', n: "Nombre d'ampoules",
      budget: 'Budget', breaker: 'Disjoncteur', acBtu: 'Capacité A/C', devices: 'Appareils', unit: 'Unité'
    },
    ar: {
      l: 'الطول', w: 'العرض', h: 'الارتفاع / العمق', res: 'سعة البروبان', gen: 'قدرة المولد',
      plants: 'عدد النباتات', waterL: 'الماء لكل نبتة', runoff: 'نسبة التدفق', hvac: 'HVAC', sweat: 'التعرق',
      watt: 'القدرة بالواط', lamps: 'عدد المصابيح', hours: 'ساعات/يوم', days: 'الأيام', rate: 'سعر kWh',
      volt: 'الجهد', qty: 'الكمية', trays: 'عدد الطاولات', n: 'عدد المصابيح',
      budget: 'الميزانية', breaker: 'القاطع', acBtu: 'سعة التكييف', devices: 'الأجهزة', unit: 'وحدة القياس'
    }
  });

  const TUNABLE_LIMITS = Object.freeze({
    WATTS_MIN_PER_SQFT: [5, 200],
    WATTS_OPT_PER_SQFT: [5, 300],
    AIR_CHANGE_MIN: [1, 60],
    DUCT_FACTOR: [1, 3],
    FILTER_FACTOR: [1, 3],
    PINTS_PER_LITRE: [0.5, 4],
    PROPANE_BTU_PER_LB: [1000, 50000],
    BREAKER_SAFETY_FACTOR: [1, 2],
    BTU_PER_WATT: [1, 10],
    BTU_PER_TON: [1000, 50000],
    DEFAULT_TARIFF_MAD: [0, 100]
  });

  class ValidationError extends Error {
    constructor(code, field) {
      super(code);
      this.name = 'ValidationError';
      this.code = code;
      this.field = field || '';
    }
  }

  function validateField(field, value, override) {
    const rule = { ...(SCHEMA[field] || { kind: 'positive', max: MAX_VALUE }), ...(override || {}) };
    if (typeof value !== 'number' || !Number.isFinite(value)) throw new ValidationError(rule.kind === 'non_negative' ? 'non_negative' : 'positive', field);
    if (rule.kind === 'percent') {
      if (value < 0 || value > 100) throw new ValidationError('percent', field);
      return value;
    }
    if (rule.kind === 'non_negative') {
      if (value < 0) throw new ValidationError('non_negative', field);
    } else if (rule.kind === 'positive') {
      if (value <= 0) throw new ValidationError('positive', field);
    }
    if (rule.max != null && value > rule.max) throw new ValidationError('too_large', field);
    if (rule.min != null && value < rule.min) throw new ValidationError('positive', field);
    return value;
  }

  function positive(v, field, max = MAX_VALUE) {
    return validateField(field, v, { kind: 'positive', max });
  }
  function nonNegative(v, field, max = MAX_VALUE) {
    return validateField(field, v, { kind: 'non_negative', max });
  }
  function percent(v, field) {
    return validateField(field, v, { kind: 'percent' });
  }

  function withConstants(overrides = {}) {
    const merged = { ...CONSTANTS };
    for (const [key, val] of Object.entries(overrides || {})) {
      const bounds = TUNABLE_LIMITS[key];
      if (!bounds) continue;
      const n = Number(val);
      if (Number.isFinite(n) && n >= bounds[0] && n <= bounds[1]) merged[key] = n;
    }
    if (merged.WATTS_OPT_PER_SQFT < merged.WATTS_MIN_PER_SQFT) merged.WATTS_OPT_PER_SQFT = merged.WATTS_MIN_PER_SQFT;
    return Object.freeze(merged);
  }

  function nextBreaker(amps, cfg = CONSTANTS) {
    const sizes = (cfg || CONSTANTS).BREAKER_SIZES;
    return sizes.find((s) => s >= amps) || Math.ceil(amps / 100) * 100;
  }

  /* 1. Reservoir volume & plant count */
  function calculateReservoir({ l, w, h, unitSys = 'us' }, cfg = CONSTANTS) {
    const C = cfg || CONSTANTS;
    if (unitSys !== 'us' && unitSys !== 'eu') throw new ValidationError('unit', 'unitSys');
    const L = validateField('l', l), W = validateField('w', w), H = validateField('h', h);
    const raw = L * W * H;
    let litres, gallons, volDisplay, primary, secondary, secLabel, volUnit;
    if (unitSys === 'us') {
      gallons = raw / C.IN3_PER_GALLON;
      litres = gallons * C.LITRES_PER_GALLON;
      volDisplay = raw;
      volUnit = 'po³';
      primary = gallons;
      secondary = litres;
      secLabel = 'L';
    } else {
      litres = raw / 1000;
      gallons = litres / C.LITRES_PER_GALLON;
      volDisplay = raw;
      volUnit = 'cm³';
      primary = litres;
      secondary = gallons;
      secLabel = 'gal';
    }
    return {
      primary, secondary, secLabel, volDisplay, volUnit, litres, gallons,
      plantsSmall: Math.floor(gallons / 0.5),
      plantsMedium: Math.floor(gallons / 1.5),
      plantsLarge: Math.floor(gallons / 2.5)
    };
  }

  /* 2. CO2 generator runtime from propane (1 lb = 21,548 BTU) */
  function calculateCO2({ res, gen }, cfg = CONSTANTS) {
    const C = cfg || CONSTANTS;
    const lbs = validateField('res', res, { max: 1e6 });
    const rate = validateField('gen', gen, { max: 1e8 });
    const hours = (lbs * C.PROPANE_BTU_PER_LB) / rate;
    return {
      hours,
      days: hours / 24,
      kbtu: (lbs * C.PROPANE_BTU_PER_LB) / 1000,
      intensity: rate
    };
  }

  /* 3. Dehumidifier daily load (imperial pints) & model recommendation */
  function calculateHumidifier({ plants, waterL, runoff, hvac, sweat }, cfg = CONSTANTS) {
    const C = cfg || CONSTANTS;
    const p = validateField('plants', plants), water = validateField('waterL', waterL);
    const r = validateField('runoff', runoff), h = validateField('hvac', hvac), s = validateField('sweat', sweat);
    const totalWater = water * p;
    let total = totalWater * C.PINTS_PER_LITRE * (100 - r) / 100;
    if (h > 0) total *= (100 - h) / 100;
    if (s > 0) total *= s / 100;
    const ratios = {};
    let recommended = null;
    for (const model of C.DEHUMIDIFIER_MODELS) {
      ratios[model.id] = total / model.capacity;
      if (!recommended && model.capacity >= total) recommended = model;
    }
    return { total, totalWater, ratios, recommended, exceedsRange: total > 320 };
  }

  /* 4. Air renewal (CFM US / m³/h EU) */
  function calculateAir({ l, w, h, unitSys = 'us' }, cfg = CONSTANTS) {
    const C = cfg || CONSTANTS;
    if (unitSys !== 'us' && unitSys !== 'eu') throw new ValidationError('unit', 'unitSys');
    const L = validateField('l', l), W = validateField('w', w), H = validateField('h', h);
    const vol = L * W * H;
    const cfm = unitSys === 'us'
      ? vol / C.AIR_CHANGE_MIN
      : (vol / C.AIR_CHANGE_MIN) * 60;
    return {
      cfm, vol,
      cfm25: cfm * C.DUCT_FACTOR,
      cfm50: cfm * C.FILTER_FACTOR,
      freq: C.AIR_CHANGE_MIN,
      volLabel: unitSys === 'us' ? 'pi³' : 'm³',
      cfmLabel: unitSys === 'us' ? 'CFM' : 'm³/h'
    };
  }

  /* 5. Room surface, volume, perimeter, walls + floor */
  function calculateRoom({ w, l, h, unitSys = 'us' }) {
    if (unitSys !== 'us' && unitSys !== 'eu') throw new ValidationError('unit', 'unitSys');
    const W = validateField('w', w), L = validateField('l', l), H = validateField('h', h);
    const rawArea = W * L;
    return {
      area: Math.ceil(rawArea),
      vol: Math.ceil(rawArea * H),
      peri: 2 * (W + L),
      walls: Math.ceil(2 * (W + L) * H + rawArea),
      aUnit: unitSys === 'us' ? 'pi²' : 'm²',
      vUnit: unitSys === 'us' ? 'pi³' : 'm³'
    };
  }

  /* 6. Luminaire coverage — rule is 30/50 W per ft², so area is ALWAYS ft² */
  function calculateLuminaire({ unit, w, l, trays }, cfg = CONSTANTS) {
    const C = cfg || CONSTANTS;
    if (!['po', 'pi', 'm'].includes(unit)) throw new ValidationError('unit', 'unit');
    const W = validateField('w', w), L = validateField('l', l), T = validateField('trays', trays);
    let wf = W, lf = L;
    if (unit === 'po') { wf = W / 12; lf = L / 12; }
    else if (unit === 'm') { wf = W * 3.28084; lf = L * 3.28084; }
    const areaSqFt = wf * lf * T;
    const totalMin = areaSqFt * C.WATTS_MIN_PER_SQFT;
    const totalOpt = areaSqFt * C.WATTS_OPT_PER_SQFT;
    const byWatt = {};
    for (const watt of C.LUMINAIRE_WATTS) {
      byWatt[watt] = { min: Math.ceil(totalMin / watt), opt: Math.ceil(totalOpt / watt) };
    }
    return { areaSqFt, byWatt };
  }

  /* 7. Electricity cost (MAD) */
  function calculateElectricity({ watt, lamps, hours, days, rate }) {
    const W = validateField('watt', watt, { max: 1e6 });
    const n = validateField('lamps', lamps);
    const hr = validateField('hours', hours, { max: 24 });
    const d = validateField('days', days, { max: 366 });
    const tariff = validateField('rate', rate);
    const kwh = (W * hr * d * n) / 1000;
    const cost = kwh * tariff;
    const costDay = cost / d;
    return {
      kwh, cost,
      costDay,
      costMonth: costDay * CONSTANTS.DAYS_PER_MONTH,
      costYear: costDay * CONSTANTS.DAYS_PER_YEAR
    };
  }

  /* 8. Circuit breaker (80% continuous-load rule + standard sizes) */
  function calculateCircuit({ volt, devices }, cfg = CONSTANTS) {
    const C = cfg || CONSTANTS;
    const V = validateField('volt', volt, { max: 10000 });
    if (!Array.isArray(devices) || devices.length === 0) throw new ValidationError('devices', 'devices');
    let totalW = 0;
    for (const dev of devices) {
      totalW += validateField('qty', dev && dev.qty) * validateField('watt', dev && dev.watts, { max: 1e6 });
    }
    const amp100 = totalW / V;
    const ampMin = Math.ceil(amp100 * C.BREAKER_SAFETY_FACTOR);
    return { totalW, amp100, ampMin, breaker: nextBreaker(ampMin, C) };
  }

  /* 9. Watts -> BTU/h, refrigeration tons, kW, kJ/h */
  function calculateBTU({ watt, n, unitSys = 'us' }, cfg = CONSTANTS) {
    const C = cfg || CONSTANTS;
    if (unitSys !== 'us' && unitSys !== 'eu') throw new ValidationError('unit', 'unitSys');
    const W = validateField('watt', watt, { max: 1e6 });
    const N = validateField('n', n);
    const totalW = W * N;
    const btu = Math.ceil(totalW * C.BTU_PER_WATT);
    return {
      totalW,
      btu,
      tons: btu / C.BTU_PER_TON,
      btuAC: btu * C.DUCT_FACTOR,
      kw: totalW / 1000,
      kj: btu * C.BTU_TO_KJ,
      acKw: (totalW / 1000) * C.DUCT_FACTOR,
      unitSys
    };
  }

  /* ---------- Reverse calculators ---------- */
  function reverseBudget({ budget, watt, hours, days, tariff }, cfg = CONSTANTS) {
    const C = cfg || CONSTANTS;
    const B = validateField('budget', budget);
    const W = validateField('watt', watt, { max: 1e6 });
    const H = validateField('hours', hours, { max: 24 });
    const D = validateField('days', days, { max: 366 });
    const T = validateField('rate', tariff, { kind: 'positive' });
    const kwhPerLamp = (W * H * D) / 1000;
    const costPerLamp = kwhPerLamp * T;
    const lamps = Math.floor(B / costPerLamp);
    const kwh = lamps * kwhPerLamp;
    const cost = lamps * costPerLamp;
    return { lamps, kwh, cost, remainingBudget: B - cost, costPerLamp, constant: C.DEFAULT_TARIFF_MAD };
  }

  function reverseCircuit({ breaker, volt, devices = [] }, cfg = CONSTANTS) {
    const C = cfg || CONSTANTS;
    const BK = validateField('breaker', breaker);
    const V = validateField('volt', volt, { max: 10000 });
    const maxAmps = BK / C.BREAKER_SAFETY_FACTOR;
    const maxWatts = maxAmps * V;
    let usedW = 0;
    if (Array.isArray(devices)) {
      for (const dev of devices) usedW += validateField('qty', dev.qty) * validateField('watt', dev.watts, { max: 1e6 });
    }
    return { breaker: BK, volt: V, maxAmps, maxWatts, usedW, remainingWatts: Math.max(0, maxWatts - usedW) };
  }

  /* ---------- Engineering compliance checks ---------- */
  function assessCompliance(inputs = {}, results = {}, cfg = CONSTANTS) {
    const C = cfg || CONSTANTS;
    const checks = [];
    const add = (id, status, ref, value, threshold) => checks.push({ id, status, ref, value, threshold });

    if (results.circuit) {
      const pct = (results.circuit.amp100 / results.circuit.breaker) * 100;
      add('circuit', pct <= 80 ? 'pass' : pct <= 90 ? 'warn' : 'fail', 'IEC 60364-5-52 / NFPA 70 210.20(A)', pct, 80);
    }
    if (results.air) {
      const f = results.air.freq;
      add('ventilation', f <= 5 ? 'pass' : f <= 8 ? 'warn' : 'fail', 'Renouvellement d\'air / تهوية', f, 5);
    }
    if (results.humidifier) {
      const h = results.humidifier;
      add('dehumidifier', !h.exceedsRange ? 'pass' : h.total <= 400 ? 'warn' : 'fail', 'DAELMED A70–A320', h.total, 320);
    }
    if (results.reservoir && inputs.humifPlants > 0) {
      const ratio = inputs.humifPlants / Math.max(1, results.reservoir.plantsMedium);
      add('reservoir', ratio <= 1 ? 'pass' : ratio <= 1.25 ? 'warn' : 'fail', '1,5 gal/plante', ratio, 1);
    }
    if (results.luminaire && inputs.lampWatt > 0) {
      const density = inputs.lampWatt / Math.max(0.01, results.luminaire.areaSqFt);
      add('lighting', density >= C.WATTS_MIN_PER_SQFT ? 'pass' : density >= C.WATTS_MIN_PER_SQFT * 0.8 ? 'warn' : 'fail', `${C.WATTS_MIN_PER_SQFT}/${C.WATTS_OPT_PER_SQFT} W/pi²`, density, C.WATTS_MIN_PER_SQFT);
    }
    if (results.btu && inputs.acBtu > 0) {
      const ratio = inputs.acBtu / Math.max(1, results.btu.btuAC);
      add('cooling', ratio >= 1 ? 'pass' : ratio >= 0.9 ? 'warn' : 'fail', '125% charge thermique', ratio, 1);
    }
    if (inputs.tariff > 0) {
      add('tariff', inputs.tariff <= 1 ? 'pass' : inputs.tariff <= 2 ? 'warn' : 'fail', 'ONEE Maroc', inputs.tariff, 1);
    }
    return {
      checks,
      passed: checks.filter((c) => c.status === 'pass').length,
      warnings: checks.filter((c) => c.status === 'warn').length,
      failures: checks.filter((c) => c.status === 'fail').length,
      status: checks.some((c) => c.status === 'fail') ? 'fail' : checks.some((c) => c.status === 'warn') ? 'warn' : 'pass'
    };
  }

  /* ---------- Unified project sheet (data only; UI localizes keys) ---------- */
  function buildProjectSheet({ unitSys = 'us', inputs = {}, results = {}, compliance = null } = {}) {
    const R = results;
    const g = (key, rows) => ({ key, rows });
    const row = (key, value, unit = '') => ({ key, value, unit });
    const groups = [
      g('room', [
        row('dimensions', inputs.roomDimensions || '', ''),
        row('area', R.room ? R.room.area : null, R.room ? R.room.aUnit : ''),
        row('volume', R.room ? R.room.vol : null, R.room ? R.room.vUnit : ''),
        row('walls', R.room ? R.room.walls : null, R.room ? R.room.aUnit : '')
      ]),
      g('reservoir', [
        row('resVolume', R.reservoir ? R.reservoir.primary : null, R.reservoir ? (unitSys === 'us' ? 'gal' : 'L') : ''),
        row('litres', R.reservoir ? R.reservoir.litres : null, 'L'),
        row('plantsSmall', R.reservoir ? R.reservoir.plantsSmall : null, ''),
        row('plantsMedium', R.reservoir ? R.reservoir.plantsMedium : null, ''),
        row('plantsLarge', R.reservoir ? R.reservoir.plantsLarge : null, '')
      ]),
      g('lighting', [
        row('areaSqFt', R.luminaire ? R.luminaire.areaSqFt : null, 'pi²'),
        row('lampWatt', inputs.lampWatt || null, 'W'),
        row('lamps', inputs.lamps || null, ''),
        row('lumMin', R.luminaire && R.luminaire.byWatt[inputs.lampWatt] ? R.luminaire.byWatt[inputs.lampWatt].min : null, ''),
        row('lumOpt', R.luminaire && R.luminaire.byWatt[inputs.lampWatt] ? R.luminaire.byWatt[inputs.lampWatt].opt : null, '')
      ]),
      g('energy', [
        row('kwh', R.electricity ? R.electricity.kwh : null, 'kWh'),
        row('costDay', R.electricity ? R.electricity.costDay : null, 'MAD'),
        row('costMonth', R.electricity ? R.electricity.costMonth : null, 'MAD'),
        row('costYear', R.electricity ? R.electricity.costYear : null, 'MAD'),
        row('tariff', inputs.tariff || null, 'MAD/kWh')
      ]),
      g('climate', [
        row('air', R.air ? R.air.cfm : null, R.air ? R.air.cfmLabel : ''),
        row('air25', R.air ? R.air.cfm25 : null, R.air ? R.air.cfmLabel : ''),
        row('air50', R.air ? R.air.cfm50 : null, R.air ? R.air.cfmLabel : ''),
        row('humidifierLoad', R.humidifier ? R.humidifier.total : null, 'pt/j'),
        row('recommendedModel', R.humidifier && R.humidifier.recommended ? R.humidifier.recommended.id : (R.humidifier ? `A320 × ${Math.ceil(R.humidifier.ratios.A320)}` : ''), ''),
        row('heatBtu', R.btu ? R.btu.btu : null, 'BTU/h'),
        row('acRequired', R.btu ? R.btu.btuAC : null, 'BTU/h'),
        row('acInstalled', inputs.acBtu || null, 'BTU/h'),
        row('co2Hours', R.co2 ? R.co2.hours : null, 'h'),
        row('co2Days', R.co2 ? R.co2.days : null, 'j')
      ]),
      g('electrical', [
        row('voltage', inputs.volt || null, 'V'),
        row('totalW', R.circuit ? R.circuit.totalW : null, 'W'),
        row('amp100', R.circuit ? R.circuit.amp100 : null, 'A'),
        row('breaker', R.circuit ? R.circuit.breaker : null, 'A')
      ])
    ];
    return {
      version: 1,
      unitSys,
      groups,
      compliance,
      flat: groups.reduce((acc, grp) => {
        grp.rows.forEach((r) => { acc[r.key] = { value: r.value, unit: r.unit }; });
        return acc;
      }, {})
    };
  }

  return {
    CONSTANTS,
    SCHEMA,
    FIELD_LABELS,
    TUNABLE_LIMITS,
    ValidationError,
    validateField,
    withConstants,
    nextBreaker,
    calculateReservoir,
    calculateCO2,
    calculateHumidifier,
    calculateAir,
    calculateRoom,
    calculateLuminaire,
    calculateElectricity,
    calculateCircuit,
    calculateBTU,
    reverseBudget,
    reverseCircuit,
    assessCompliance,
    buildProjectSheet
  };
});
