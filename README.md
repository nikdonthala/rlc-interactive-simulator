# RLC Circuit Interactive Simulator

**Design and Development of a Software-Based Interactive AC Circuit Simulator for Analysis of RL, RC and RLC Circuits**

A software-only virtual electrical laboratory for steady-state single-phase AC circuits, built for **BEE Unit II — Steady State AC Circuits** and **Laboratory Experiment 6: Analysis of series RL, RC and RLC circuits**.

**Live application:** https://rlc-simulator-circuit.vercel.app
**Repository:** https://github.com/nikdonthala/rlc-interactive-simulator (private — requires collaborator access)

---

## Abstract

This project presents a browser-based interactive simulator that reproduces the behaviour of single-phase series and parallel AC circuits. Every electrical quantity — inductive and capacitive reactance, impedance, current, phase angle, power factor, real, reactive and apparent power, resonant frequency, quality factor and bandwidth — is computed from fundamental circuit equations in JavaScript. A procedural Three.js circuit, dynamic Plotly charts and programmatically generated SVG schematics turn those numbers into an explorable engineering workspace, while a virtual laboratory reproduces the workflow of Experiment 6 with observation tables, CSV export and printable reports.

No microcontroller, breadboard, physical component, sensor or measuring instrument is used anywhere in the project.

## Problem statement

Physical laboratories are constrained by equipment availability, bench time and the risk of damaging components. Students often complete an experiment without observing how an individual parameter changes the result. This simulator removes those constraints: voltage, frequency, resistance, inductance and capacitance can be varied freely and safely, with every intermediate quantity displayed and every graph recalculated from theory.

## Objectives

1. Calculate steady-state AC quantities accurately for pure R, L, C, series RL/RC/RLC and parallel RL/RC/RLC circuits.
2. Visualise the same circuit as a labelled 2D schematic, a phasor diagram and an animated 3D model.
3. Show the voltage–current phase relationship and the power triangle for every operating point.
4. Provide a digital version of Laboratory Experiment 6 with recordable observations and exportable reports.
5. Support self-learning through definitions, formulas, solved examples and a self-check quiz.
6. Keep the entire application free, offline-capable after the first load, and deployable as a static site.

## Scope

**Included:** sinusoidal steady state, ideal components, single-phase circuits, resonance and frequency response, waveform metrics (RMS, average, form factor, peak factor), series and parallel networks, experimental reporting.

**Excluded:** transients, non-sinusoidal waveforms, three-phase systems, transformers, machines, parasitic effects, component tolerances and instrument errors.

## Requirements

### Software

| Requirement | Version |
| --- | --- |
| Node.js | 18 or newer (tested on Node 26) |
| npm | 9 or newer |
| Browser | Any modern browser with WebGL (Chrome, Edge, Firefox, Safari) |
| Internet | Needed only for the first load of the Google font; the app falls back to system fonts offline |

### Hardware

**No dedicated hardware is required.** No Arduino, ESP32, Raspberry Pi, resistors, inductors, capacitors, sensors, breadboards, AC supply, multimeter, oscilloscope or hardware purchase is involved. The application runs on an ordinary laptop (≈2 GB RAM is sufficient) and all behaviour is calculated mathematically in JavaScript.

## Technologies used

- **HTML5 / CSS3 / Vanilla JavaScript (ES6 modules)** — no UI framework
- **Three.js** — procedural 3D circuit geometry (no paid models or Spline assets)
- **Plotly.js** — interactive resonance and waveform charts
- **SVG** — circuit schematics, phasor diagram and power triangle, generated in code
- **Lucide** — free icon set
- **Google Fonts (Inter, JetBrains Mono)** — interface typography
- **Vite** — development server and production build
- **GitHub + Vercel** — source hosting and static deployment

No backend, database, API key, authentication or paid service is used.

## Design system

The interface uses a single natural palette, defined once as CSS custom properties in `css/style.css` and consumed everywhere (no per-component colour literals):

| Token | Value | Role |
| --- | --- | --- |
| `--color-alabaster` | `#F4F1EB` | application and page background |
| `--color-dark-slate-green` | `#2D5A4A` | sidebar, primary buttons, active navigation, primary chart series |
| `--color-moss-green` | `#7BA05B` | accents, sliders, highlights, secondary chart series |
| `--color-dark-jungle-green` | `#0D4C3C` | headings, deep surfaces, footer, important markers |
| `--color-text-primary` | `#26352E` | body text |
| `--color-text-secondary` | `#68756B` | secondary text |
| `--color-card` | `#FFFFFF` | cards and panels |
| `--color-border` | `#DEDCD2` | borders and dividers |
| `--color-input` | `#FAF9F6` | inputs and inset panels |
| `--color-muted-green` | `#E7EDE4` | table headers and muted fills |

The design is intentionally restrained: flat surfaces, soft warm shadows, no neon glows. Body text on alabaster measures 11.4:1 contrast.

## System architecture

```
RLC-Circuit-Simulator/
├── index.html                 Application shell (sidebar, topbar, main view)
├── package.json
├── vite.config.js
├── css/
│   ├── style.css              Design system: tokens, shell, cards, controls, tables, print
│   ├── dashboard.css          Hero, quick access and educational cards
│   ├── simulator.css          Simulators, fundamentals, learning and quiz
│   ├── laboratory.css         Virtual laboratory layout
│   └── responsive.css         Tablet / mobile breakpoints
├── js/
│   ├── main.js                Bootstrap: CSS, router, global actions
│   ├── navigation.js          Hash router with lazy-loaded pages
│   ├── calculations.js        Pure calculation engine (the single source of truth)
│   ├── input-controls.js      Synchronised slider + numeric inputs
│   ├── circuit-diagrams.js    Programmatic SVG schematics
│   ├── three-scene.js         Procedural 3D RLC circuit, animation, disposal
│   ├── charts.js              Shared Plotly theme, traces and render queue
│   ├── power.js               Power triangle rendering
│   ├── phasor.js              Phasor diagram rendering
│   ├── learning.js            Lesson content for learning mode
│   ├── quiz.js                Self-check quiz
│   ├── storage.js             Defensive localStorage wrapper
│   ├── reports.js             CSV export and printable reports
│   ├── dashboard.js           Dashboard page
│   ├── fundamentals.js        Circuit library + learning mode + quiz tabs
│   ├── series.js              Series RL / RC / RLC simulator
│   ├── parallel.js            Parallel RL / RC / RLC simulator
│   ├── resonance.js           Resonance analyzer
│   ├── waveform.js            Waveform analyzer
│   ├── phasor-analyzer.js     Phasor & power analyzer page
│   ├── virtual-lab.js         Experiment 6 virtual laboratory
│   └── about.js               Project documentation page
└── tests/
    └── verify-calculations.mjs   Mathematical verification suite
```

**Separation of concerns:** the calculation engine has no DOM dependency and is unit-tested from Node. Rendering modules consume its result objects. The 3D engine is fully independent of the maths and exposes `updateCircuitVisuals()`, `startCircuitAnimation()`, `stopCircuitAnimation()`, `resetCircuitAnimation()` and `dispose()`.

Pages are lazy-loaded, so Plotly (~1.4 MB gzip) and Three.js download only on the pages that use them.

## Modules

| Module | Purpose |
| --- | --- |
| Dashboard | Hero with live 3D preview, quick access, default parameters, educational summaries, project information |
| Circuit Fundamentals | Seven circuit types with schematic, theory, equations, phase relationship and a live mini demonstration; learning mode with 15 topics; 10-question quiz |
| Series Simulator | Series RL / RC / RLC with parameter controls, all results, schematic, 3D view and v(t)/i(t) chart |
| Parallel Simulator | Parallel RL / RC / RLC with branch currents, admittance, power triangle and current bar chart |
| Resonance Analyzer | fr, Qf, bandwidth, half-power frequencies, I–f and Z/X–f response curves with resonance marker |
| Waveform Analyzer | v(t) and i(t) generator, peak/RMS toggle, average, form factor, peak factor, animated cursor |
| Phasor & Power Analyzer | Phasor diagram, power triangle, phasor table and the S² = P² + Q² verification |
| Virtual Laboratory | Experiment 6 for RL, RC and RLC with aim, apparatus, theory, formulas, diagram, observation table, CSV and print/PDF reports |
| About | Abstract, objectives, scope, syllabus mapping, architecture and limitations |

## Electrical formulas implemented

**Series circuits**

```
XL = 2πfL                        XC = 1/(2πfC)
Z  = √(R² + (XL − XC)²)          I  = V/Z
φ  = atan2(XL − XC, R)           PF = cos φ
P  = I²R                         Q  = I²(XL − XC)          S = VI
```

RL and RC use the same expressions with the missing reactance set to zero (`φ = atan2(XL, R)` and `φ = atan2(−XC, R)`), so a single validated code path produces every series result.

**Parallel circuits**

```
IR = V/R          IL = V/XL          IC = V/XC
I  = √(IR² + (IL − IC)²)
Y  = √((1/R)² + (1/XL − 1/XC)²)      Z = 1/Y
P  = V²/R         Q = V²(1/XL − 1/XC)     S = VI      PF = P/S
```

**Resonance**

```
fr = 1/(2π√(LC))      Qf = (1/R)√(L/C)      BW = R/(2πL) = fr/Qf
half-power frequencies solved exactly from (ωL − 1/ωC)² = R²
```

**Waveforms**

```
v(t) = Vm sin(ωt)      i(t) = Im sin(ωt − φ)
Vrms = Vm/√2           Vavg(full) = 0         Vavg(half) = 2Vm/π
form factor = π/(2√2) ≈ 1.11                  peak factor = √2 ≈ 1.414
```

**Sign convention used throughout:** φ > 0 means inductive (current lags), φ < 0 means capacitive (current leads), Q > 0 means inductive reactive power and Q < 0 means capacitive reactive power.

## Simulation methodology

1. The user adjusts R, L, C, V and f through synchronised sliders and numeric fields (millihenry and microfarad are converted to SI inside `toSI()`).
2. Inputs are validated; invalid values produce an explanatory message and never a `NaN`.
3. The calculation engine returns a structured result object.
4. The interface, schematic, phasor diagram, power triangle, charts and 3D scene are updated from that object — there is no duplicated formula in any UI module.
5. Charts are redrawn through a coalescing queue so slider drags stay smooth.

## Testing methodology

`npm test` runs the verification suite in Node against the calculation engine:

- the reference case R = 100 Ω, L = 0.1 H, C = 100 µF, V = 230 V, f = 50 Hz (XL = 31.42 Ω, XC = 31.83 Ω, Z = 100.00 Ω, I = 2.30 A, φ = −0.24°, PF = 0.99999);
- exact resonance, where XL = XC, Z = R, I = V/R, φ = 0° and PF = 1;
- independent checks of every series and parallel formula, branch currents, admittance and the identities S = VI and S² = P² + Q²;
- the resonance analyser (fr, Qf, BW, f1/f2) and the frequency sweep peak;
- waveform RMS, average, form factor and peak factor;
- invalid inputs (zero, negative, `NaN`, `Infinity`), boundary slider values, decimal inputs and unit conversion;
- a guarantee that no `NaN` or `Infinity` reaches the interface.

**Result: 77 assertions pass, 0 fail.**

A second, independent audit (`node tests/verify-independent.mjs`) recomputes every quantity from first principles — its own reactance, impedance, admittance, root solving and component-waveform maths — and compares against the engine over randomised operating points: 22,619 checks across series, parallel, resonance, phasors, power, unit conversion and formatting.

The production build was additionally driven through headless Chrome: all nine routes render, the 3D canvas mounts, changing R updates results and the schematic live, the resonance page reports fr ≈ 50.33 Hz, the waveform page reports form factor 1.1107 and peak factor 1.4142, recording a lab reading persists to localStorage, and the mobile layout has no horizontal overflow — with zero console errors.

## Results

The simulator reproduces the textbook solutions for every circuit type. For the reference case it reports exactly the expected values, and at the exact resonant frequency it reports Z = R, I = V/R and PF = 1. Resonance curves peak precisely at fr, and the power triangle always satisfies S² = P² + Q².

## Limitations

- All values are **theoretical (simulated)** results; nothing is measured from physical hardware.
- Components are ideal: no winding resistance, dielectric loss, stray capacitance, tolerance or temperature effects.
- Measurements assume sinusoidal steady state; transients and harmonics are outside scope.
- The 3D view is a visual aid, not a field solver.
- Print/PDF export uses the browser's print dialogue (“Save as PDF”); no server-side PDF library is used.
- The application cannot replace physical laboratory practice.

## Future enhancements

- Bode and Nyquist plots for filter design.
- Transient analysis (RL/RC time constants, switching response).
- Three-phase systems and balanced loads.
- Component tolerance and Monte-Carlo analysis.
- Saving and comparing multiple named experiments.
- Localisation into regional languages.

## Run locally

```bash
# 1. install dependencies
npm install

# 2. development server (http://localhost:5173)
npm run dev

# 3. production build
npm run build

# 4. preview the production build (http://localhost:4173)
npm run preview

# 5. verify the mathematics
npm test
```

## Deployment

### Vercel

```bash
npm install -g vercel
vercel login
vercel --prod
```

Framework preset **Vite**, build command `npm run build`, output directory `dist`. No environment variables, secrets or server functions are required.

### GitHub

```bash
git init
git add .
git commit -m "Initial commit: RLC Circuit Interactive Simulator"
git branch -M main
git remote add origin https://github.com/nikdonthala/rlc-interactive-simulator.git
git push -u origin main
```

## BEE Unit II and Laboratory Experiment 6 mapping

| Syllabus topic | Where it is covered |
| --- | --- |
| Representation of sinusoidal waveforms | Waveform Analyzer |
| Average and RMS values | Waveform Analyzer |
| Form factor and peak factor | Waveform Analyzer |
| Phasor representation | Phasor & Power Analyzer |
| Single-phase AC circuits | Circuit Fundamentals |
| Pure R, L and C circuits | Circuit Fundamentals |
| Series RL, RC and RLC circuits | Series Simulator |
| Real, reactive and apparent power | Phasor & Power Analyzer |
| Power factor | Series / Parallel Simulators |
| Series resonance, Q factor, bandwidth | Resonance Analyzer |
| **Experiment 6 — Analysis of series RL, RC and RLC circuits** | Virtual Laboratory |

The Virtual Laboratory reproduces the experiment sheet (aim, apparatus, theory, formulas, circuit diagram, observation table, result, conclusion) and allows observations to be recorded, exported as CSV and printed as a report.

## Academic integrity notice

All outputs are **simulated (theoretical) results** calculated in the browser. They are not experimental measurements and must be labelled as simulated in any laboratory record, report or submission. This project is an educational aid; it does not replace physical laboratory work.

## License

Developed for academic use at VNR VJIET (BEE R25 syllabus). Third-party libraries retain their own licenses: Three.js (MIT), Plotly.js (MIT), Lucide (ISC).
