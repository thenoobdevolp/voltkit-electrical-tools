# ⚡ VoltKit — Electrical Tools for Students & Electricians

Nine everyday electrical calculators in one small, free, offline web page.
Every result shows the formula behind it, so it works as a learning tool for
DAE / diploma students and a quick first check for working electricians.

Built around 230 V / 400 V systems (Pakistan and similar), but the formulas
are general and work anywhere.

**Live demo:** https://thenoobdevolp.github.io/voltkit-electrical-tools/

## Calculators

| Calculator | What it does |
|---|---|
| Ohm's Law | Enter any two of V, I, R, P — get the other two |
| Single-Phase Power / Current | Current from kW at a given voltage and power factor |
| Three-Phase Power / Current | Line current from kW, with motor efficiency option |
| Motor Full-Load Current | Estimate from nameplate HP or kW, pf and efficiency |
| Voltage Drop | Single- and three-phase, copper or aluminium, in volts and % |
| Cable Size by Voltage Drop | Smallest standard mm² size that meets your drop limit |
| Power Factor Correction | Capacitor kVAr to raise pf from one value to another |
| Energy / Units & Cost | kWh from kW × hours × days, optional cost estimate |
| Star-Delta Starting | Star starting current ≈ 1/3 of DOL current |

## Formulas

| Quantity | Formula |
|---|---|
| Ohm's Law | `V = I × R`, `P = V × I` |
| Single-phase current | `I = P ÷ (V × pf)` |
| Three-phase current | `I = P ÷ (√3 × V × pf × efficiency)` |
| Motor full-load current | `I = (HP × 746) ÷ (√3 × V × pf × efficiency)` |
| Voltage drop, single-phase | `VD = 2 × I × L × ρ ÷ A` |
| Voltage drop, three-phase | `VD = √3 × I × L × ρ ÷ A` |
| PF correction | `kVAr = kW × (tan(acos pf₁) − tan(acos pf₂))` |
| Energy | `kWh = kW × hours/day × days` |
| Star-delta starting | `I(star) ≈ I(DOL) ÷ 3` |

Resistivity values used: copper ρ = 0.0175 Ω·mm²/m, aluminium ρ = 0.028 Ω·mm²/m
(at about 20 °C). Voltage drop is the resistive part only; reactance is ignored,
and hot conductors drop a little more voltage than shown.

## How to run

No build step, no dependencies, works offline:

1. Download or clone this repository.
2. Open `index.html` in any browser.

That's it. Everything runs locally; nothing is sent anywhere.

## Tests

The calculation functions live in `calc.js`, separate from the UI, and are
tested against hand-calculated values:

```bash
node --test tests/calc.test.js
```

## ⚠️ Safety disclaimer

VoltKit gives **estimates for learning and first checks only**. Results are not
a substitute for the applicable wiring standard, manufacturer data, or a
qualified electrician.

In particular, the cable-size calculator checks **voltage drop only**. Cable
ampacity, installation method, ambient temperature, grouping, fault level and
the protective device must always be checked separately before any
installation work. Motor currents are estimates — always confirm with the
motor nameplate.

## Roadmap

- [x] Host a public live demo (GitHub Pages)
- [ ] Urdu language option
- [ ] Transformer sizing calculator
- [ ] Generator sizing calculator
- [ ] Battery / UPS backup-time calculator
- [ ] Solar panel and charge-controller sizing
- [ ] Printable result summary

Suggestions are welcome — open an issue.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Bug reports with the input values and
the expected result (with your hand calculation) are especially helpful.

## License

MIT — see [LICENSE](LICENSE). Copyright © 2026 Muhammad Faizan.


---

**Built by [Faiznova Technologies](https://faiznova.pages.dev)** — we build
websites, apps & AI projects. VoltKit is a free tool by Faiznova Technologies.
