# Changelog

All notable changes to VoltKit are documented here.
The format is based on [Keep a Changelog](https://keepachangelog.com/).

## [0.1.0] — 2026-12-30

### Added

- First release with nine calculators:
  - Ohm's Law (any two of V, I, R, P)
  - Single-phase power / current
  - Three-phase power / current (with motor efficiency option)
  - Motor full-load current estimate (HP or kW)
  - Voltage drop, single- and three-phase, copper and aluminium
  - Cable size suggestion by voltage-drop limit, with safety warning
  - Power factor correction capacitor sizing (kVAr)
  - Energy / units and cost estimate
  - Star-delta starting current estimate
- Formula shown with every result.
- Calculation functions separated into `calc.js` with Node tests
  (`node --test tests/calc.test.js`) checked against hand-calculated values.
- Offline, no-dependency static page (`index.html` + `style.css` + `app.js`).
