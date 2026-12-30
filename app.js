'use strict';
/* VoltKit UI wiring. All maths lives in calc.js (window.VoltKitCalc). */
(function () {
  var calc = window.VoltKitCalc;

  function fmt(n, digits) {
    if (digits === undefined) digits = 2;
    return Number(n).toLocaleString('en-US', {
      minimumFractionDigits: 0,
      maximumFractionDigits: digits
    });
  }

  function val(form, name) {
    var el = form.elements[name];
    return el ? el.value.trim() : '';
  }

  function num(form, name) {
    var v = val(form, name);
    return v === '' ? NaN : Number(v);
  }

  var handlers = {
    ohms: function (form) {
      var input = {};
      ['voltage', 'current', 'resistance', 'power'].forEach(function (key) {
        var v = val(form, key);
        if (v !== '') input[key] = Number(v);
      });
      var r = calc.ohmsLaw(input);
      return '<strong>' + fmt(r.voltage) + ' V · ' + fmt(r.current) + ' A</strong>\n' +
        'Resistance: ' + fmt(r.resistance) + ' Ω\nPower: ' + fmt(r.power) + ' W (' + fmt(r.power / 1000, 3) + ' kW)\n' +
        'Formula: V = I × R, P = V × I';
    },

    single: function (form) {
      var kw = num(form, 'kw');
      var r = calc.singlePhaseCurrent({
        powerW: kw * 1000, voltage: num(form, 'voltage'), powerFactor: num(form, 'pf')
      });
      return '<strong>Current: ' + fmt(r.current) + ' A</strong>\n' +
        'Formula: I = P ÷ (V × pf) = ' + fmt(kw * 1000, 0) + ' ÷ (' + fmt(r.voltage, 0) + ' × ' + r.powerFactor + ')';
    },

    three: function (form) {
      var kw = num(form, 'kw');
      var r = calc.threePhaseCurrent({
        powerW: kw * 1000, voltage: num(form, 'voltage'),
        powerFactor: num(form, 'pf'), efficiency: num(form, 'efficiency')
      });
      return '<strong>Line current: ' + fmt(r.current) + ' A</strong>\n' +
        'Formula: I = P ÷ (√3 × V × pf × efficiency)';
    },

    motor: function (form) {
      var size = num(form, 'size');
      var unit = val(form, 'unit');
      var input = {
        voltage: num(form, 'voltage'), powerFactor: num(form, 'pf'),
        efficiency: num(form, 'efficiency'), phases: num(form, 'phases')
      };
      if (unit === 'hp') input.hp = size; else input.kw = size;
      var r = calc.motorFullLoadCurrent(input);
      return '<strong>Full-load current ≈ ' + fmt(r.current) + ' A</strong>\n' +
        'Shaft power: ' + fmt(r.outputW / 1000) + ' kW · Electrical input: ' + fmt(r.inputW / 1000) + ' kW\n' +
        'Estimate only — confirm with the motor nameplate.';
    },

    vdrop: function (form) {
      var r = calc.voltageDrop({
        current: num(form, 'current'), lengthM: num(form, 'length'),
        cableMm2: num(form, 'cable'), voltage: num(form, 'voltage'),
        phases: num(form, 'phases'), material: val(form, 'material')
      });
      return '<strong>Voltage drop: ' + fmt(r.dropV) + ' V (' + fmt(r.dropPercent) + '%)</strong>\n' +
        'Voltage at load: ' + fmt(r.voltageAtLoad) + ' V\n' +
        'Formula: ' + (r.phases === 3 ? 'VD = √3 × I × L × ρ ÷ A' : 'VD = 2 × I × L × ρ ÷ A') +
        ' (ρ = ' + r.resistivity + ' Ω·mm²/m for ' + r.material + ' at ~20 °C; reactance ignored)';
    },

    cable: function (form) {
      var r = calc.cableSizeForVoltageDrop({
        current: num(form, 'current'), lengthM: num(form, 'length'),
        allowedDropPercent: num(form, 'allowed'), voltage: num(form, 'voltage'),
        phases: num(form, 'phases'), material: val(form, 'material')
      });
      if (!r) {
        return '<strong>No standard size up to 300 mm² meets this drop limit.</strong>\n' +
          'Shorten the run, split the load, or raise the allowed drop and check again.';
      }
      return '<strong>Suggested size: ' + r.cableMm2 + ' mm² (' + r.material + ')</strong>\n' +
        'Voltage drop: ' + fmt(r.dropV) + ' V (' + fmt(r.dropPercent) + '% of ' + fmt(r.voltage, 0) + ' V), within your ' + fmt(r.allowedDropPercent) + '% limit.\n' +
        '<span class="warn">⚠ This checks voltage drop only. Cable ampacity, installation method, ' +
        'ambient temperature, grouping and the protective device must be checked separately ' +
        'against the applicable standard. This is not a final design.</span>';
    },

    pf: function (form) {
      var r = calc.powerFactorCorrection({
        powerKw: num(form, 'kw'), pfFrom: num(form, 'pfFrom'), pfTo: num(form, 'pfTo')
      });
      return '<strong>Capacitor needed ≈ ' + fmt(r.capacitorKvar) + ' kVAr</strong>\n' +
        'To raise ' + fmt(r.powerKw, 0) + ' kW from pf ' + r.pfFrom + ' to pf ' + r.pfTo + '.\n' +
        'Formula: kVAr = kW × (tan(acos pf₁) − tan(acos pf₂))';
    },

    energy: function (form) {
      var input = {
        powerKw: num(form, 'kw'), hoursPerDay: num(form, 'hours'), days: num(form, 'days')
      };
      var rate = val(form, 'rate');
      if (rate !== '') input.ratePerKwh = Number(rate);
      var r = calc.energy(input);
      var out = '<strong>Energy: ' + fmt(r.kwh) + ' kWh (' + fmt(r.kwh) + ' units)</strong>';
      if (r.cost !== undefined) {
        out += '\nEstimated cost: Rs ' + fmt(r.cost, 0) + ' at Rs ' + fmt(r.ratePerKwh) + '/kWh' +
          '\n(Bill taxes, fixed charges and slab rates are not included.)';
      }
      out += '\nFormula: kWh = kW × hours/day × days';
      return out;
    },

    stardelta: function (form) {
      var r = calc.starDelta({ dolCurrent: num(form, 'dol') });
      return '<strong>Star starting current ≈ ' + fmt(r.starCurrent) + ' A</strong>\n' +
        'That is about 1/3 of the ' + fmt(r.dolCurrent, 0) + ' A DOL starting current.\n' +
        'Starting torque in star is also about 1/3 of DOL torque, so the motor must be able to ' +
        'accelerate the load before switching to delta.';
    }
  };

  document.querySelectorAll('form[data-calc]').forEach(function (form) {
    form.addEventListener('submit', function (event) {
      event.preventDefault();
      var box = form.querySelector('.result');
      box.hidden = false;
      try {
        box.className = 'result';
        box.innerHTML = handlers[form.dataset.calc](form);
      } catch (err) {
        box.className = 'result error';
        box.textContent = err.message;
      }
    });
  });
})();
