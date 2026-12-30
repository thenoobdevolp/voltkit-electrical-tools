# Contributing to VoltKit

Thanks for helping make VoltKit better for students and electricians.

## Reporting a wrong result

Open a bug report and include:

- Which calculator you used
- The exact input values
- The result VoltKit showed
- The result you expected, with your hand calculation or reference

Formula corrections with a source (textbook, standard, manufacturer table)
are very welcome.

## Suggesting a calculator

Open a feature request describing who needs it, the formula, and one worked
example with real numbers.

## Code changes

- The app is plain HTML/CSS/JavaScript with **no build step and no
  dependencies** — please keep it that way so it keeps working offline.
- All maths goes in `calc.js` as pure functions (no DOM access), so it can be
  tested in Node.
- Every new or changed formula needs a test in `tests/calc.test.js` with a
  hand-calculated expected value.
- Run the tests before submitting:

  ```bash
  node --test tests/calc.test.js
  ```

- Keep the UI text in clear, simple English.
- Safety first: if a calculator could be misused for final installation
  design, add a clear disclaimer next to the result.
