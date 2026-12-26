'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const HC = require('../assets/calculators.js');

// Deterministic xorshift32 PRNG — reproducible property-based checks, no deps.
function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13; s >>>= 0;
    s ^= s >>> 17; s >>>= 0;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}
const rand = rng(20261225);
const between = (a, b) => a + rand() * (b - a);
const int = (a, b) => Math.floor(between(a, b + 1));

test('property: reservoir monotonic in every dimension and unit-consistent', () => {
  for (let i = 0; i < 120; i++) {
    const l = between(5, 200), w = between(5, 200), h = between(5, 100);
    const us = HC.calculateReservoir({ l, w, h, unitSys: 'us' });
    const eu = HC.calculateReservoir({ l: l * 2.54, w: w * 2.54, h: h * 2.54, unitSys: 'eu' });
    assert.ok(Math.abs(us.litres - eu.litres) / eu.litres < 1e-9);
    assert.ok(HC.calculateReservoir({ l: l + 1, w, h, unitSys: 'us' }).litres > us.litres);
    assert.ok(HC.calculateReservoir({ l, w: w + 1, h, unitSys: 'us' }).litres > us.litres);
    assert.ok(HC.calculateReservoir({ l, w, h: h + 1, unitSys: 'us' }).litres > us.litres);
    assert.ok(us.plantsSmall >= us.plantsMedium && us.plantsMedium >= us.plantsLarge);
  }
});

test('property: CO2 runtime scales linearly with propane and inversely with generator', () => {
  for (let i = 0; i < 100; i++) {
    const res = between(1, 1000), gen = between(1000, 100000);
    const base = HC.calculateCO2({ res, gen });
    assert.ok(Math.abs(base.hours - (res * HC.CONSTANTS.PROPANE_BTU_PER_LB) / gen) < 1e-9);
    assert.ok(Math.abs(base.days * 24 - base.hours) < 1e-9);
    assert.ok(HC.calculateCO2({ res: res * 2, gen }).hours > base.hours);
    assert.ok(HC.calculateCO2({ res, gen: gen * 2 }).hours < base.hours);
  }
});

test('property: dehumidifier load bounded by total water, recommendation is smallest sufficient model', () => {
  for (let i = 0; i < 100; i++) {
    const plants = int(1, 500), waterL = between(0, 10);
    const runoff = between(0, 100), hvac = between(0, 100), sweat = between(0, 100);
    const r = HC.calculateHumidifier({ plants, waterL, runoff, hvac, sweat });
    assert.ok(r.total >= 0 && r.total <= r.totalWater * HC.CONSTANTS.PINTS_PER_LITRE + 1e-9);
    assert.equal(r.exceedsRange, r.total > 320);
    if (r.recommended) {
      assert.ok(r.recommended.capacity >= r.total);
      const smaller = HC.CONSTANTS.DEHUMIDIFIER_MODELS.filter((m) => m.capacity < r.recommended.capacity);
      assert.ok(smaller.every((m) => m.capacity < r.total));
    }
  }
});

test('property: air renewal and luminaire respect unit conversions and tunable constants', () => {
  const cfg = HC.withConstants({ AIR_CHANGE_MIN: 8, WATTS_MIN_PER_SQFT: 35, WATTS_OPT_PER_SQFT: 55 });
  for (let i = 0; i < 100; i++) {
    const l = between(2, 30), w = between(2, 30), h = between(2, 10);
    const a = HC.calculateAir({ l, w, h, unitSys: 'us' }, cfg);
    assert.ok(Math.abs(a.cfm - (l * w * h) / 8) < 1e-9);
    assert.ok(a.cfm25 > a.cfm && a.cfm50 > a.cfm25);
    assert.equal(a.freq, 8);
    const lum = HC.calculateLuminaire({ unit: 'm', w: l, l: w, trays: 2 }, cfg);
    assert.ok(Math.abs(lum.areaSqFt - (l * 3.28084) * (w * 3.28084) * 2) < 1e-9);
    assert.ok(lum.byWatt[1000].opt >= lum.byWatt[1000].min);
  }
});

test('property: electricity, BTU and circuit formulas are additive and monotone', () => {
  for (let i = 0; i < 100; i++) {
    const watt = between(50, 1000), lamps = int(1, 20), hours = between(1, 24), days = between(1, 366), rate = between(0, 3);
    const e = HC.calculateElectricity({ watt, lamps, hours, days, rate });
    assert.ok(Math.abs(e.kwh - (watt * lamps * hours * days) / 1000) < 1e-9);
    assert.ok(Math.abs(e.cost - e.kwh * rate) < 1e-9);
    assert.ok(Math.abs(e.costMonth - e.costDay * HC.CONSTANTS.DAYS_PER_MONTH) < 1e-9);
    const b = HC.calculateBTU({ watt, n: lamps });
    assert.ok(b.btu >= watt * lamps * HC.CONSTANTS.BTU_PER_WATT);
    assert.ok(Math.abs(b.kw - (watt * lamps) / 1000) < 1e-9);
    const volt = between(110, 400);
    const devices = [{ qty: lamps, watts: watt }, { qty: 1, watts: 600 }];
    const c = HC.calculateCircuit({ volt, devices });
    assert.ok(c.breaker >= c.ampMin);
    assert.ok(HC.CONSTANTS.BREAKER_SIZES.includes(c.breaker));
    assert.ok(Math.abs(c.amp100 * volt - c.totalW) < 1e-9);
  }
});

test('property: validation schema rejects invalid numbers across every rule kind', () => {
  const invalids = [-1, NaN, Infinity, -Infinity, 1e12, '12', null, undefined];
  for (const field of Object.keys(HC.SCHEMA)) {
    for (const v of invalids) assert.throws(() => HC.validateField(field, v), HC.ValidationError, `${field}=${v}`);
    if (HC.SCHEMA[field].kind === 'positive') assert.throws(() => HC.validateField(field, 0), HC.ValidationError, `${field}=0`);
  }
  for (const field of ['runoff', 'hvac', 'sweat']) {
    assert.throws(() => HC.validateField(field, 101), HC.ValidationError);
    assert.equal(HC.validateField(field, 0), 0);
    assert.equal(HC.validateField(field, 100), 100);
  }
  assert.ok(HC.FIELD_LABELS.fr.l && HC.FIELD_LABELS.ar.l);
  assert.deepEqual(Object.keys(HC.FIELD_LABELS.fr).sort(), Object.keys(HC.FIELD_LABELS.ar).sort());
});

test('property: withConstants clamps out-of-range overrides and keeps opt >= min', () => {
  for (const [key, [lo, hi]] of Object.entries(HC.TUNABLE_LIMITS)) {
    assert.equal(HC.withConstants({ [key]: lo - 1 })[key], HC.CONSTANTS[key]);
    assert.equal(HC.withConstants({ [key]: hi + 1 })[key], HC.CONSTANTS[key]);
    assert.equal(HC.withConstants({ [key]: (lo + hi) / 2 })[key], (lo + hi) / 2);
  }
  const adjusted = HC.withConstants({ WATTS_MIN_PER_SQFT: 100, WATTS_OPT_PER_SQFT: 20 });
  assert.equal(adjusted.WATTS_OPT_PER_SQFT, 100);
});

test('property: reverse calculators invert forward cost/load formulas', () => {
  for (let i = 0; i < 80; i++) {
    const watt = between(100, 1000), hours = between(4, 20), days = int(1, 60), tariff = between(0.05, 2);
    const costPerLamp = (watt * hours * days / 1000) * tariff;
    const lamps = int(0, 20);
    const budget = costPerLamp * lamps + between(0, Math.max(1, costPerLamp));
    const r = HC.reverseBudget({ budget, watt, hours, days, tariff });
    assert.equal(r.lamps, lamps);
    assert.ok(r.cost <= budget + 1e-9 && r.remainingBudget >= -1e-9);
    if (r.lamps > 0) {
      const forward = HC.calculateElectricity({ watt, lamps: r.lamps, hours, days, rate: tariff });
      assert.ok(Math.abs(forward.cost - r.cost) <= 1e-9 * Math.max(1, r.cost));
    }

    const breaker = [16, 20, 25, 32, 40, 63][int(0, 5)];
    const volt = between(110, 400);
    const rc = HC.reverseCircuit({ breaker, volt, devices: [{ qty: 1, watts: 600 }] });
    assert.ok(Math.abs(rc.maxAmps - breaker / HC.CONSTANTS.BREAKER_SAFETY_FACTOR) < 1e-9);
    assert.equal(rc.remainingWatts, Math.max(0, rc.maxWatts - 600));
  }
});

test('property: compliance statuses and project sheet are internally consistent', () => {
  const randResults = () => ({
    reservoir: HC.calculateReservoir({ l: 48, w: 48, h: 24, unitSys: 'us' }),
    co2: HC.calculateCO2({ res: 100, gen: 40000 }),
    humidifier: HC.calculateHumidifier({ plants: 100, waterL: 1.5, runoff: 20, hvac: 0, sweat: 60 }),
    air: HC.calculateAir({ l: 10, w: 10, h: 8, unitSys: 'us' }),
    room: HC.calculateRoom({ w: 10, l: 10, h: 8, unitSys: 'us' }),
    luminaire: HC.calculateLuminaire({ unit: 'pi', w: 10, l: 10, trays: 1 }),
    electricity: HC.calculateElectricity({ watt: 1000, lamps: 4, hours: 12, days: 30, rate: 0.0901 }),
    circuit: HC.calculateCircuit({ volt: 220, devices: [{ qty: 4, watts: 1000 }] }),
    btu: HC.calculateBTU({ watt: 1000, n: 4 })
  });
  for (let i = 0; i < 50; i++) {
    const inputs = {
      roomDimensions: '10 × 10 × 8 ft', lampWatt: [315, 400, 600, 630, 750, 1000][int(0, 5)],
      lamps: int(1, 8), humifPlants: int(10, 200), acBtu: int(0, 60000),
      tariff: between(0.05, 3), volt: between(110, 400)
    };
    const results = randResults();
    const compliance = HC.assessCompliance(inputs, results);
    assert.equal(compliance.passed + compliance.warnings + compliance.failures, compliance.checks.length);
    assert.ok(compliance.checks.every((c) => ['pass', 'warn', 'fail'].includes(c.status) && c.ref && Number.isFinite(c.value)));
    const sheet = HC.buildProjectSheet({ unitSys: 'us', inputs, results, compliance });
    assert.equal(sheet.groups.length, 6);
    assert.equal(sheet.flat.breaker.value, results.circuit.breaker);
    assert.equal(sheet.flat.co2Hours.value, results.co2.hours);
    assert.equal(sheet.flat.air.value, results.air.cfm);
  }
});
