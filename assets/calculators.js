/* Hydroponicalcs DAELMED — pure calculation core
 * Zero dependencies. Works in the browser (window.HydroCalc) and Node (module.exports).
 * All functions validate their inputs and throw ValidationError on invalid values.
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

  class ValidationError extends Error {
    constructor(code, field) {
      super(code);
      this.name = 'ValidationError';
      this.code = code;
      this.field = field || '';
    }
  }

  const MAX_VALUE = 1e7;

  function positive(v, field, max = MAX_VALUE) {
    if (typeof v !== 'number' || !Number.isFinite(v) || v <= 0) throw new ValidationError('positive', field);
    if (v > max) throw new ValidationError('too_large', field);
    return v;
  }

  function nonNegative(v, field, max = MAX_VALUE) {
    if (typeof v !== 'number' || !Number.isFinite(v) || v < 0) throw new ValidationError('non_negative', field);
    if (v > max) throw new ValidationError('too_large', field);
    return v;
  }

  function percent(v, field) {
    if (typeof v !== 'number' || !Number.isFinite(v) || v < 0 || v > 100) throw new ValidationError('percent', field);
    return v;
  }

  function nextBreaker(amps) {
    return CONSTANTS.BREAKER_SIZES.find((s) => s >= amps) || Math.ceil(amps / 100) * 100;
  }

  /* 1. Reservoir volume & plant count */
  function calculateReservoir({ l, w, h, unitSys = 'us' }) {
    if (unitSys !== 'us' && unitSys !== 'eu') throw new ValidationError('unit', 'unitSys');
    const L = positive(l, 'l'), W = positive(w, 'w'), H = positive(h, 'h');
    const raw = L * W * H;
    let litres, gallons, volDisplay, primary, secondary, secLabel, volUnit;
    if (unitSys === 'us') {
      gallons = raw / CONSTANTS.IN3_PER_GALLON;
      litres = gallons * CONSTANTS.LITRES_PER_GALLON;
      volDisplay = raw;
      volUnit = 'po³';
      primary = gallons;
      secondary = litres;
      secLabel = 'L';
    } else {
      litres = raw / 1000;
      gallons = litres / CONSTANTS.LITRES_PER_GALLON;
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
  function calculateCO2({ res, gen }) {
    const lbs = positive(res, 'res', 1e6);
    const rate = positive(gen, 'gen', 1e8);
    const hours = (lbs * CONSTANTS.PROPANE_BTU_PER_LB) / rate;
    return {
      hours,
      days: hours / 24,
      kbtu: (lbs * CONSTANTS.PROPANE_BTU_PER_LB) / 1000,
      intensity: rate
    };
  }

  /* 3. Dehumidifier daily load (imperial pints) & model recommendation */
  function calculateHumidifier({ plants, waterL, runoff, hvac, sweat }) {
    const p = positive(plants, 'plants'), water = nonNegative(waterL, 'waterL');
    const r = percent(runoff, 'runoff'), h = percent(hvac, 'hvac'), s = percent(sweat, 'sweat');
    const totalWater = water * p;
    let total = totalWater * CONSTANTS.PINTS_PER_LITRE * (100 - r) / 100;
    if (h > 0) total *= (100 - h) / 100;
    if (s > 0) total *= s / 100;
    const ratios = {};
    let recommended = null;
    for (const model of CONSTANTS.DEHUMIDIFIER_MODELS) {
      ratios[model.id] = total / model.capacity;
      if (!recommended && model.capacity >= total) recommended = model;
    }
    return { total, totalWater, ratios, recommended, exceedsRange: total > 320 };
  }

  /* 4. Air renewal (CFM US / m³/h EU) */
  function calculateAir({ l, w, h, unitSys = 'us' }) {
    if (unitSys !== 'us' && unitSys !== 'eu') throw new ValidationError('unit', 'unitSys');
    const L = positive(l, 'l'), W = positive(w, 'w'), H = positive(h, 'h');
    const vol = L * W * H;
    const cfm = unitSys === 'us'
      ? vol / CONSTANTS.AIR_CHANGE_MIN
      : (vol / CONSTANTS.AIR_CHANGE_MIN) * 60;
    return {
      cfm, vol,
      cfm25: cfm * CONSTANTS.DUCT_FACTOR,
      cfm50: cfm * CONSTANTS.FILTER_FACTOR,
      freq: CONSTANTS.AIR_CHANGE_MIN,
      volLabel: unitSys === 'us' ? 'pi³' : 'm³',
      cfmLabel: unitSys === 'us' ? 'CFM' : 'm³/h'
    };
  }

  /* 5. Room surface, volume, perimeter, walls + floor */
  function calculateRoom({ w, l, h, unitSys = 'us' }) {
    if (unitSys !== 'us' && unitSys !== 'eu') throw new ValidationError('unit', 'unitSys');
    const W = positive(w, 'w'), L = positive(l, 'l'), H = positive(h, 'h');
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
  function calculateLuminaire({ unit, w, l, trays }) {
    if (!['po', 'pi', 'm'].includes(unit)) throw new ValidationError('unit', 'unit');
    const W = positive(w, 'w'), L = positive(l, 'l'), T = positive(trays, 'trays');
    let wf = W, lf = L;
    if (unit === 'po') { wf = W / 12; lf = L / 12; }
    else if (unit === 'm') { wf = W * 3.28084; lf = L * 3.28084; }
    const areaSqFt = wf * lf * T;
    const totalMin = areaSqFt * CONSTANTS.WATTS_MIN_PER_SQFT;
    const totalOpt = areaSqFt * CONSTANTS.WATTS_OPT_PER_SQFT;
    const byWatt = {};
    for (const watt of CONSTANTS.LUMINAIRE_WATTS) {
      byWatt[watt] = { min: Math.ceil(totalMin / watt), opt: Math.ceil(totalOpt / watt) };
    }
    return { areaSqFt, byWatt };
  }

  /* 7. Electricity cost (MAD) */
  function calculateElectricity({ watt, lamps, hours, days, rate }) {
    const W = positive(watt, 'watt', 1e6);
    const n = positive(lamps, 'lamps');
    const hr = positive(hours, 'hours', 24);
    const d = positive(days, 'days', 366);
    const tariff = nonNegative(rate, 'rate', 1000);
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
  function calculateCircuit({ volt, devices }) {
    const V = positive(volt, 'volt', 10000);
    if (!Array.isArray(devices) || devices.length === 0) throw new ValidationError('devices', 'devices');
    let totalW = 0;
    for (const dev of devices) {
      totalW += positive(dev.qty, 'qty') * positive(dev.watts, 'watts', 1e6);
    }
    const amp100 = totalW / V;
    const ampMin = Math.ceil(amp100 * CONSTANTS.BREAKER_SAFETY_FACTOR);
    return { totalW, amp100, ampMin, breaker: nextBreaker(ampMin) };
  }

  /* 9. Watts -> BTU/h, refrigeration tons, kW, kJ/h */
  function calculateBTU({ watt, n, unitSys = 'us' }) {
    if (unitSys !== 'us' && unitSys !== 'eu') throw new ValidationError('unit', 'unitSys');
    const W = positive(watt, 'watt', 1e6);
    const N = positive(n, 'n');
    const totalW = W * N;
    const btu = Math.ceil(totalW * CONSTANTS.BTU_PER_WATT);
    return {
      totalW,
      btu,
      tons: btu / CONSTANTS.BTU_PER_TON,
      btuAC: btu * CONSTANTS.DUCT_FACTOR,
      kw: totalW / 1000,
      kj: btu * CONSTANTS.BTU_TO_KJ,
      acKw: (totalW / 1000) * CONSTANTS.DUCT_FACTOR,
      unitSys
    };
  }

  return {
    CONSTANTS,
    ValidationError,
    nextBreaker,
    calculateReservoir,
    calculateCO2,
    calculateHumidifier,
    calculateAir,
    calculateRoom,
    calculateLuminaire,
    calculateElectricity,
    calculateCircuit,
    calculateBTU
  };
});
