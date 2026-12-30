'use strict';
/*
 * VoltKit calculation tests.
 * Run with:  node --test tests/calc.test.js
 * Every expected value below was calculated by hand from the formula,
 * not copied from the implementation.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const calc = require('../calc.js');

function approx(actual, expected, tolerance = 0.01) {
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `expected about ${expected}, got ${actual}`
  );
}

test("Ohm's Law: V=12, R=4 gives I=3 A, P=36 W", () => {
  const r = calc.ohmsLaw({ voltage: 12, resistance: 4 });
  approx(r.current, 3);
  approx(r.power, 36);
});

test("Ohm's Law: I=2, P=100 gives V=50, R=25", () => {
  const r = calc.ohmsLaw({ current: 2, power: 100 });
  approx(r.voltage, 50);
  approx(r.resistance, 25);
});

test("Ohm's Law: R=9, P=81 gives V=27, I=3", () => {
  const r = calc.ohmsLaw({ resistance: 9, power: 81 });
  approx(r.voltage, 27);
  approx(r.current, 3);
});

test("Ohm's Law rejects one value or three values", () => {
  assert.throws(() => calc.ohmsLaw({ voltage: 12 }));
  assert.throws(() => calc.ohmsLaw({ voltage: 12, current: 3, resistance: 4 }));
});

test('Single-phase: 2300 W at 230 V, pf 1 gives 10 A', () => {
  approx(calc.singlePhaseCurrent({ powerW: 2300, voltage: 230, powerFactor: 1 }).current, 10);
});

test('Single-phase: 2300 W at 230 V, pf 0.8 gives 12.5 A', () => {
  approx(calc.singlePhaseCurrent({ powerW: 2300, voltage: 230, powerFactor: 0.8 }).current, 12.5);
});

test('Single-phase power: 230 V, 10 A, pf 0.9 gives 2070 W', () => {
  approx(calc.singlePhasePower({ voltage: 230, current: 10, powerFactor: 0.9 }).powerW, 2070);
});

// Hand check: √3 × 400 × 10 × 0.85 = 5888.97 W, so current must come back as 10 A.
test('Three-phase: 5888.97 W at 400 V, pf 0.85 gives 10 A', () => {
  approx(calc.threePhaseCurrent({ powerW: 5888.97, voltage: 400, powerFactor: 0.85 }).current, 10, 0.001);
});

test('Three-phase power: 400 V, 10 A, pf 0.85 gives about 5889 W', () => {
  approx(calc.threePhasePower({ voltage: 400, current: 10, powerFactor: 0.85 }).powerW, 5888.97, 0.1);
});

// Hand check: 10 HP = 7460 W output. Input = 7460 / 0.9 = 8288.9 W.
// I = 8288.9 / (√3 × 400 × 0.85) = 8288.9 / 588.9 ≈ 14.08 A.
test('Motor FLC: 10 HP, 400 V, pf 0.85, eff 0.9 gives about 14.08 A', () => {
  const r = calc.motorFullLoadCurrent({ hp: 10, voltage: 400, powerFactor: 0.85, efficiency: 0.9 });
  approx(r.current, 14.08, 0.02);
  approx(r.outputW, 7460);
});

// Hand check: 5.5 kW single-phase motor, 230 V, pf 0.9, eff 0.85.
// Input = 5500 / 0.85 = 6470.6 W. I = 6470.6 / (230 × 0.9) ≈ 31.26 A.
test('Motor FLC single-phase: 5.5 kW, 230 V gives about 31.26 A', () => {
  const r = calc.motorFullLoadCurrent({ kw: 5.5, voltage: 230, powerFactor: 0.9, efficiency: 0.85, phases: 1 });
  approx(r.current, 31.26, 0.02);
});

// Hand check: VD = 2 × 10 × 50 × 0.0175 / 2.5 = 7.0 V. 7 / 230 = 3.043 %.
test('Voltage drop single-phase copper: 10 A, 50 m, 2.5 mm² gives 7 V (3.04 %)', () => {
  const r = calc.voltageDrop({ current: 10, lengthM: 50, cableMm2: 2.5, voltage: 230, phases: 1, material: 'copper' });
  approx(r.dropV, 7, 0.001);
  approx(r.dropPercent, 3.043, 0.001);
  approx(r.voltageAtLoad, 223, 0.001);
});

// Hand check: VD = √3 × 10 × 50 × 0.0175 / 2.5 = 6.062 V.
test('Voltage drop three-phase copper: 10 A, 50 m, 2.5 mm² gives about 6.06 V', () => {
  const r = calc.voltageDrop({ current: 10, lengthM: 50, cableMm2: 2.5, voltage: 400, phases: 3, material: 'copper' });
  approx(r.dropV, 6.062, 0.001);
});

// Hand check: aluminium VD = 2 × 10 × 50 × 0.028 / 4 = 7.0 V.
test('Voltage drop single-phase aluminium: 10 A, 50 m, 4 mm² gives 7 V', () => {
  const r = calc.voltageDrop({ current: 10, lengthM: 50, cableMm2: 4, voltage: 230, phases: 1, material: 'aluminium' });
  approx(r.dropV, 7, 0.001);
});

// Hand check: allowed 3 % of 230 V = 6.9 V. 2.5 mm² drops 7.0 V (too much),
// 4 mm² drops 2 × 10 × 50 × 0.0175 / 4 = 4.375 V (OK). So suggestion is 4 mm².
test('Cable size by voltage drop: 10 A, 50 m, 3 % limit suggests 4 mm²', () => {
  const r = calc.cableSizeForVoltageDrop({ current: 10, lengthM: 50, voltage: 230, allowedDropPercent: 3, phases: 1, material: 'copper' });
  assert.equal(r.cableMm2, 4);
  approx(r.dropV, 4.375, 0.001);
});

test('Cable size returns null when even 300 mm² cannot meet the limit', () => {
  const r = calc.cableSizeForVoltageDrop({ current: 500, lengthM: 1000, voltage: 230, allowedDropPercent: 1, phases: 1, material: 'copper' });
  assert.equal(r, null);
});

// Hand check: tan(acos 0.8) = 0.75, tan(acos 0.95) ≈ 0.3287.
// kVAr = 100 × (0.75 − 0.3287) ≈ 42.13 kVAr.
test('PF correction: 100 kW from pf 0.8 to 0.95 needs about 42.13 kVAr', () => {
  approx(calc.powerFactorCorrection({ powerKw: 100, pfFrom: 0.8, pfTo: 0.95 }).capacitorKvar, 42.13, 0.02);
});

test('PF correction rejects target lower than existing pf', () => {
  assert.throws(() => calc.powerFactorCorrection({ powerKw: 100, pfFrom: 0.95, pfTo: 0.8 }));
});

// Hand check: 2 kW × 5 h × 30 days = 300 kWh. At Rs 50/kWh = Rs 15,000.
test('Energy: 2 kW, 5 h/day, 30 days = 300 kWh, Rs 15,000 at Rs 50', () => {
  const r = calc.energy({ powerKw: 2, hoursPerDay: 5, days: 30, ratePerKwh: 50 });
  approx(r.kwh, 300);
  approx(r.cost, 15000);
});

test('Energy rejects more than 24 hours per day', () => {
  assert.throws(() => calc.energy({ powerKw: 1, hoursPerDay: 25, days: 1 }));
});

// Hand check: star starting current ≈ DOL / 3 = 90 / 3 = 30 A.
test('Star-delta: 90 A DOL gives about 30 A star starting current', () => {
  const r = calc.starDelta({ dolCurrent: 90 });
  approx(r.starCurrent, 30);
  approx(r.torqueRatio, 1 / 3, 0.0001);
});

test('Validation: power factor above 1 is rejected', () => {
  assert.throws(() => calc.singlePhaseCurrent({ powerW: 100, voltage: 230, powerFactor: 1.2 }));
});

test('Validation: zero or negative inputs are rejected', () => {
  assert.throws(() => calc.voltageDrop({ current: 0, lengthM: 50, cableMm2: 2.5, voltage: 230 }));
  assert.throws(() => calc.motorFullLoadCurrent({ hp: -5, voltage: 400 }));
});
