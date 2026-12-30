/*
 * VoltKit — Electrical Tools for Students & Electricians
 * Pure calculation functions. No DOM, no dependencies.
 * Works in the browser (window.VoltKitCalc) and in Node (module.exports).
 *
 * All results are estimates for learning and first checks.
 * Always verify against the applicable standard, manufacturer data,
 * and a qualified electrician before installation work.
 */
(function (global) {
  'use strict';

  var SQRT3 = Math.sqrt(3);
  var HP_TO_W = 746; // 1 hp = 746 W (rounded)

  // Resistivity at about 20 °C, ohm·mm²/m. Hot conductors have higher
  // resistance, so real voltage drop is usually a little higher.
  var RESISTIVITY = {
    copper: 0.0175,
    aluminium: 0.028
  };

  var STANDARD_CABLE_SIZES_MM2 = [
    1, 1.5, 2.5, 4, 6, 10, 16, 25, 35, 50, 70, 95, 120, 150, 185, 240, 300
  ];

  function positive(name, value) {
    var n = Number(value);
    if (!isFinite(n) || n <= 0) {
      throw new Error(name + ' must be a number greater than 0.');
    }
    return n;
  }

  function fraction(name, value) {
    var n = Number(value);
    if (!isFinite(n) || n <= 0 || n > 1) {
      throw new Error(name + ' must be greater than 0 and at most 1 (for example 0.85).');
    }
    return n;
  }

  function phases(value) {
    var n = Number(value);
    if (n !== 1 && n !== 3) throw new Error('Phases must be 1 or 3.');
    return n;
  }

  function material(value) {
    var m = String(value || 'copper').toLowerCase();
    if (m === 'aluminum') m = 'aluminium';
    if (!RESISTIVITY[m]) throw new Error('Material must be copper or aluminium.');
    return m;
  }

  /**
   * Ohm's Law: give any two of voltage (V), current (A),
   * resistance (ohm) and power (W); the other two are calculated.
   */
  function ohmsLaw(input) {
    input = input || {};
    var given = {};
    ['voltage', 'current', 'resistance', 'power'].forEach(function (key) {
      if (input[key] !== undefined && input[key] !== null && input[key] !== '') {
        given[key] = positive(key, input[key]);
      }
    });
    var keys = Object.keys(given);
    if (keys.length !== 2) {
      throw new Error('Enter exactly two values: any two of voltage, current, resistance and power.');
    }
    var V = given.voltage, I = given.current, R = given.resistance, P = given.power;
    if (V !== undefined && I !== undefined) { R = V / I; P = V * I; }
    else if (V !== undefined && R !== undefined) { I = V / R; P = (V * V) / R; }
    else if (V !== undefined && P !== undefined) { I = P / V; R = (V * V) / P; }
    else if (I !== undefined && R !== undefined) { V = I * R; P = I * I * R; }
    else if (I !== undefined && P !== undefined) { V = P / I; R = P / (I * I); }
    else if (R !== undefined && P !== undefined) { V = Math.sqrt(P * R); I = Math.sqrt(P / R); }
    return { voltage: V, current: I, resistance: R, power: P };
  }

  /** Single-phase: current from power. P = V × I × pf */
  function singlePhaseCurrent(input) {
    var powerW = positive('Power (W)', input.powerW);
    var voltage = positive('Voltage (V)', input.voltage);
    var pf = fraction('Power factor', input.powerFactor === undefined ? 1 : input.powerFactor);
    return { current: powerW / (voltage * pf), powerW: powerW, voltage: voltage, powerFactor: pf };
  }

  /** Single-phase: power from current. P = V × I × pf */
  function singlePhasePower(input) {
    var current = positive('Current (A)', input.current);
    var voltage = positive('Voltage (V)', input.voltage);
    var pf = fraction('Power factor', input.powerFactor === undefined ? 1 : input.powerFactor);
    return { powerW: voltage * current * pf, current: current, voltage: voltage, powerFactor: pf };
  }

  /**
   * Three-phase current from power. P = √3 × V(line) × I × pf × efficiency
   * Set efficiency below 1 when powerW is a motor's shaft (output) power.
   */
  function threePhaseCurrent(input) {
    var powerW = positive('Power (W)', input.powerW);
    var voltage = positive('Line voltage (V)', input.voltage);
    var pf = fraction('Power factor', input.powerFactor === undefined ? 1 : input.powerFactor);
    var eff = fraction('Efficiency', input.efficiency === undefined ? 1 : input.efficiency);
    return {
      current: powerW / (SQRT3 * voltage * pf * eff),
      powerW: powerW, voltage: voltage, powerFactor: pf, efficiency: eff
    };
  }

  /** Three-phase power from current. P = √3 × V(line) × I × pf */
  function threePhasePower(input) {
    var current = positive('Current (A)', input.current);
    var voltage = positive('Line voltage (V)', input.voltage);
    var pf = fraction('Power factor', input.powerFactor === undefined ? 1 : input.powerFactor);
    return { powerW: SQRT3 * voltage * current * pf, current: current, voltage: voltage, powerFactor: pf };
  }

  /**
   * Motor full-load current estimate.
   * Give hp OR kw (shaft/output power), voltage, pf and efficiency.
   * phases: 3 (default) or 1.
   */
  function motorFullLoadCurrent(input) {
    var outputW;
    if (input.hp !== undefined && input.hp !== null && input.hp !== '') {
      outputW = positive('Motor power (HP)', input.hp) * HP_TO_W;
    } else {
      outputW = positive('Motor power (kW)', input.kw) * 1000;
    }
    var voltage = positive('Voltage (V)', input.voltage);
    var pf = fraction('Power factor', input.powerFactor === undefined ? 0.85 : input.powerFactor);
    var eff = fraction('Efficiency', input.efficiency === undefined ? 0.9 : input.efficiency);
    var ph = phases(input.phases === undefined ? 3 : input.phases);
    var inputW = outputW / eff;
    var current = ph === 3
      ? inputW / (SQRT3 * voltage * pf)
      : inputW / (voltage * pf);
    return {
      current: current, outputW: outputW, inputW: inputW,
      voltage: voltage, powerFactor: pf, efficiency: eff, phases: ph
    };
  }

  /**
   * Voltage drop, resistive part only (reactance ignored).
   * Single-phase: VD = 2 × I × L × ρ / A   (go and return)
   * Three-phase:  VD = √3 × I × L × ρ / A
   * lengthM is the one-way cable length in metres, cableMm2 is mm².
   */
  function voltageDrop(input) {
    var current = positive('Current (A)', input.current);
    var lengthM = positive('One-way length (m)', input.lengthM);
    var cableMm2 = positive('Cable size (mm²)', input.cableMm2);
    var voltage = positive('Supply voltage (V)', input.voltage);
    var ph = phases(input.phases === undefined ? 1 : input.phases);
    var mat = material(input.material);
    var rho = RESISTIVITY[mat];
    var factor = ph === 3 ? SQRT3 : 2;
    var dropV = factor * current * lengthM * rho / cableMm2;
    return {
      dropV: dropV,
      dropPercent: (dropV / voltage) * 100,
      voltageAtLoad: voltage - dropV,
      current: current, lengthM: lengthM, cableMm2: cableMm2,
      voltage: voltage, phases: ph, material: mat, resistivity: rho
    };
  }

  /**
   * Smallest standard cable size that keeps voltage drop within the limit.
   * This checks voltage drop ONLY. Cable ampacity, installation method,
   * ambient temperature, grouping and protective device must be checked
   * separately against the applicable standard. This is not a final design.
   */
  function cableSizeForVoltageDrop(input) {
    var current = positive('Current (A)', input.current);
    var lengthM = positive('One-way length (m)', input.lengthM);
    var voltage = positive('Supply voltage (V)', input.voltage);
    var allowed = positive('Allowed voltage drop (%)', input.allowedDropPercent);
    var ph = phases(input.phases === undefined ? 1 : input.phases);
    var mat = material(input.material);
    for (var i = 0; i < STANDARD_CABLE_SIZES_MM2.length; i++) {
      var size = STANDARD_CABLE_SIZES_MM2[i];
      var result = voltageDrop({
        current: current, lengthM: lengthM, cableMm2: size,
        voltage: voltage, phases: ph, material: mat
      });
      if (result.dropPercent <= allowed) {
        return {
          cableMm2: size, dropV: result.dropV, dropPercent: result.dropPercent,
          voltageAtLoad: result.voltageAtLoad, allowedDropPercent: allowed,
          current: current, lengthM: lengthM, voltage: voltage, phases: ph, material: mat
        };
      }
    }
    return null; // even 300 mm² does not meet the limit
  }

  /**
   * Power factor correction capacitor size.
   * kVAr = kW × (tan(acos(pf1)) − tan(acos(pf2)))
   */
  function powerFactorCorrection(input) {
    var powerKw = positive('Load (kW)', input.powerKw);
    var pf1 = fraction('Existing power factor', input.pfFrom);
    var pf2 = fraction('Target power factor', input.pfTo);
    if (pf2 <= pf1) {
      throw new Error('Target power factor must be higher than the existing power factor.');
    }
    var kvar = powerKw * (Math.tan(Math.acos(pf1)) - Math.tan(Math.acos(pf2)));
    return { capacitorKvar: kvar, powerKw: powerKw, pfFrom: pf1, pfTo: pf2 };
  }

  /** Energy: kWh = kW × hours/day × days. Optional cost at a rate per kWh. */
  function energy(input) {
    var powerKw = positive('Load (kW)', input.powerKw);
    var hours = positive('Hours per day', input.hoursPerDay);
    if (hours > 24) throw new Error('Hours per day cannot be more than 24.');
    var days = positive('Days', input.days);
    var kwh = powerKw * hours * days;
    var out = { kwh: kwh, units: kwh, powerKw: powerKw, hoursPerDay: hours, days: days };
    if (input.ratePerKwh !== undefined && input.ratePerKwh !== null && input.ratePerKwh !== '') {
      var rate = Number(input.ratePerKwh);
      if (!isFinite(rate) || rate < 0) throw new Error('Rate per kWh must be 0 or more.');
      out.ratePerKwh = rate;
      out.cost = kwh * rate;
    }
    return out;
  }

  /**
   * Star-delta starting estimate.
   * Star starting line current ≈ 1/3 of direct-on-line (DOL) starting
   * current, and starting torque is also ≈ 1/3 of DOL torque.
   */
  function starDelta(input) {
    var dol = positive('DOL starting current (A)', input.dolCurrent);
    return {
      dolCurrent: dol,
      starCurrent: dol / 3,
      currentRatio: 1 / 3,
      torqueRatio: 1 / 3
    };
  }

  var api = {
    HP_TO_W: HP_TO_W,
    RESISTIVITY: RESISTIVITY,
    STANDARD_CABLE_SIZES_MM2: STANDARD_CABLE_SIZES_MM2,
    ohmsLaw: ohmsLaw,
    singlePhaseCurrent: singlePhaseCurrent,
    singlePhasePower: singlePhasePower,
    threePhaseCurrent: threePhaseCurrent,
    threePhasePower: threePhasePower,
    motorFullLoadCurrent: motorFullLoadCurrent,
    voltageDrop: voltageDrop,
    cableSizeForVoltageDrop: cableSizeForVoltageDrop,
    powerFactorCorrection: powerFactorCorrection,
    energy: energy,
    starDelta: starDelta
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  global.VoltKitCalc = api;
})(typeof window !== 'undefined' ? window : globalThis);
