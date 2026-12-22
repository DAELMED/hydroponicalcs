'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const HC = require('../assets/calculators.js');

const close = (a, b, tol = 1e-6) => assert.ok(Math.abs(a - b) <= tol, `${a} != ${b} (±${tol})`);

test('constants match published formulas', () => {
  assert.equal(HC.CONSTANTS.PROPANE_BTU_PER_LB, 21548);
  assert.equal(HC.CONSTANTS.IN3_PER_GALLON, 231);
  assert.equal(HC.CONSTANTS.BTU_PER_TON, 12000);
  assert.equal(HC.CONSTANTS.AIR_CHANGE_MIN, 5);
  assert.equal(HC.CONSTANTS.WATTS_MIN_PER_SQFT, 30);
  assert.equal(HC.CONSTANTS.WATTS_OPT_PER_SQFT, 50);
  assert.equal(HC.CONSTANTS.BREAKER_SAFETY_FACTOR, 1.25);
});

test('1. Reservoir — US and EU units', () => {
  const us = HC.calculateReservoir({ l: 48, w: 48, h: 18, unitSys: 'us' });
  close(us.primary, 179.532, 0.01);
  close(us.litres, 679.6, 0.1);
  assert.equal(us.volDisplay, 41472);
  assert.equal(us.volUnit, 'po³');
  assert.equal(us.plantsSmall, 359);

  const eu = HC.calculateReservoir({ l: 122, w: 122, h: 46, unitSys: 'eu' });
  close(eu.primary, 684.664, 0.01);
  close(eu.secondary, 180.87, 0.01);
  assert.equal(eu.volUnit, 'cm³');
  assert.equal(eu.secLabel, 'gal');
});

test('2. CO2 — 21,548 BTU/lb propane (no 22,000 discrepancy)', () => {
  const r = HC.calculateCO2({ res: 100, gen: 40000 });
  close(r.hours, 53.87, 0.01);
  assert.equal(Math.round(r.hours), 54);
  assert.equal(r.kbtu, 2154.8);
  close(r.days, 2.2446, 0.001);
});

test('3. Dehumidifier — load, ratios and recommended model', () => {
  const r = HC.calculateHumidifier({ plants: 2, waterL: 100, runoff: 10, hvac: 25, sweat: 97 });
  close(r.total, 230.44, 0.01);
  assert.equal(r.recommended.id, 'A320');
  close(r.ratios.A70, 3.292, 0.001);
  const small = HC.calculateHumidifier({ plants: 1, waterL: 1, runoff: 0, hvac: 0, sweat: 100 });
  assert.equal(small.recommended.id, 'A70');
  const huge = HC.calculateHumidifier({ plants: 100, waterL: 100, runoff: 0, hvac: 0, sweat: 100 });
  assert.equal(huge.recommended, null);
  assert.equal(huge.exceedsRange, true);
});

test('4. Air renewal — CFM US, m³/h EU', () => {
  const us = HC.calculateAir({ l: 10, w: 10, h: 8, unitSys: 'us' });
  assert.equal(us.cfm, 160);
  assert.equal(us.cfm25, 200);
  assert.equal(us.cfm50, 240);
  assert.equal(us.cfmLabel, 'CFM');
  assert.equal(us.volLabel, 'pi³');
  const eu = HC.calculateAir({ l: 3, w: 3, h: 2.4, unitSys: 'eu' });
  assert.equal(eu.cfm, 259.2);
  assert.equal(eu.cfmLabel, 'm³/h');
  assert.equal(eu.volLabel, 'm³');
});

test('5. Room surface — rounding consistency, US/EU labels', () => {
  const r = HC.calculateRoom({ w: 3, l: 4, h: 2.5, unitSys: 'eu' });
  assert.equal(r.area, 12);
  assert.equal(r.vol, 30);
  assert.equal(r.peri, 14);
  assert.equal(r.walls, 47);
  assert.equal(r.aUnit, 'm²');
  const us = HC.calculateRoom({ w: 10.2, l: 10.2, h: 8, unitSys: 'us' });
  assert.equal(us.area, 105);
  assert.equal(us.aUnit, 'pi²');
});

test('6. Luminaire — area always ft² regardless of input unit', () => {
  const m = HC.calculateLuminaire({ unit: 'm', w: 1, l: 1, trays: 2 });
  close(m.areaSqFt, 21.528, 0.001);
  assert.equal(m.byWatt[600].min, 2);
  assert.equal(m.byWatt[600].opt, 2);
  const ft = HC.calculateLuminaire({ unit: 'pi', w: 10, l: 10, trays: 1 });
  assert.equal(ft.areaSqFt, 100);
  assert.equal(ft.byWatt[600].min, 5);
  assert.equal(ft.byWatt[600].opt, 9);
  const inch = HC.calculateLuminaire({ unit: 'po', w: 36, l: 36, trays: 1 });
  assert.equal(inch.areaSqFt, 9);
  assert.equal(inch.byWatt[315].min, 1);
});

test('7. Electricity cost — MAD kWh/month/year', () => {
  const r = HC.calculateElectricity({ watt: 630, lamps: 4, hours: 12, days: 30, rate: 0.0901 });
  assert.equal(r.kwh, 907.2);
  close(r.cost, 81.73872, 0.0001);
  close(r.costMonth, 82.9307, 0.001);
  close(r.costYear, 995.169, 0.01);
});

test('8. Circuit breaker — standard IEC/NFPA sizes & 80% rule', () => {
  const r = HC.calculateCircuit({ volt: 220, devices: [{ qty: 4, watts: 600 }] });
  assert.equal(r.totalW, 2400);
  close(r.amp100, 10.909, 0.001);
  assert.equal(r.ampMin, 14);
  assert.equal(r.breaker, 16);
  const added = HC.calculateCircuit({ volt: 220, devices: [{ qty: 4, watts: 600 }, { qty: 2, watts: 300 }] });
  assert.equal(added.breaker, 20);
  assert.equal(HC.nextBreaker(14), 16);
  assert.equal(HC.nextBreaker(250), 250);
  assert.equal(HC.nextBreaker(251), 300);
  assert.ok(HC.CONSTANTS.BREAKER_SIZES.includes(r.breaker));
});

test('9. Watts -> BTU/h — US and EU', () => {
  const r = HC.calculateBTU({ watt: 1000, n: 4, unitSys: 'us' });
  assert.equal(r.totalW, 4000);
  assert.equal(r.btu, 13649);
  close(r.btuAC, 17061.25, 0.01);
  close(r.tons, 1.1374, 0.0001);
  assert.equal(r.kw, 4);
  close(r.kj, 14400.51, 0.01);
  const eu = HC.calculateBTU({ watt: 1000, n: 4, unitSys: 'eu' });
  assert.equal(eu.kw, 4);
  assert.equal(eu.acKw, 5);
});

test('validation rejects zero, negative, non-numeric, out-of-range', () => {
  const cases = [
    [() => HC.calculateReservoir({ l: 0, w: 10, h: 10 })],
    [() => HC.calculateReservoir({ l: -1, w: 10, h: 10 })],
    [() => HC.calculateReservoir({ l: 'abc', w: 10, h: 10 })],
    [() => HC.calculateReservoir({ l: 1e9, w: 10, h: 10 })],
    [() => HC.calculateReservoir({ l: 10, w: 10, h: 10, unitSys: 'xx' })],
    [() => HC.calculateCO2({ res: 5, gen: 0 })],
    [() => HC.calculateHumidifier({ plants: 1, waterL: 0, runoff: 101, hvac: 0, sweat: 100 })],
    [() => HC.calculateAir({ l: 1, w: 1, h: -2 })],
    [() => HC.calculateRoom({ w: 1, l: 1, h: 0 })],
    [() => HC.calculateLuminaire({ unit: 'km', w: 1, l: 1, trays: 1 })],
    [() => HC.calculateElectricity({ watt: 0, lamps: 1, hours: 12, days: 30, rate: 0.09 })],
    [() => HC.calculateElectricity({ watt: 100, lamps: 1, hours: 25, days: 30, rate: 0.09 })],
    [() => HC.calculateCircuit({ volt: 0, devices: [{ qty: 1, watts: 100 }] })],
    [() => HC.calculateCircuit({ volt: 220, devices: [] })],
    [() => HC.calculateBTU({ watt: 100, n: 0 })]
  ];
  for (const [fn] of cases) assert.throws(fn, HC.ValidationError);
});
