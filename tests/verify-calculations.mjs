/**
 * Mathematical verification for the calculation engine.
 * Run with: npm test
 *
 * The reference test case from the project specification:
 *   R = 100 Ω, L = 0.1 H, C = 100 µF, V = 230 V RMS, f = 50 Hz
 *   XL ≈ 31.42 Ω, XC ≈ 31.83 Ω, Z ≈ 100.00 Ω, I ≈ 2.30 A, φ ≈ −0.24°, PF ≈ 0.99999
 */

import {
  calculateSeriesRL,
  calculateSeriesRC,
  calculateSeriesRLC,
  calculateParallelRL,
  calculateParallelRC,
  calculateParallelRLC,
  calculatePureR,
  calculatePureL,
  calculatePureC,
  calculateResonance,
  frequencySweep,
  calculateWaveform,
  calculatePhasors,
  calculatePower,
  toSI,
  formatValue,
  formatPF,
  TWO_PI,
} from '../js/calculations.js';

let passed = 0;
let failed = 0;
const failures = [];

function test(name, fn) {
  try {
    fn();
    passed += 1;
    console.log(`  ✓ ${name}`);
  } catch (error) {
    failed += 1;
    failures.push({ name, message: error.message });
    console.error(`  ✗ ${name}\n      ${error.message}`);
  }
}

function near(actual, expected, tolerance, label) {
  if (!Number.isFinite(actual)) throw new Error(`${label}: expected ${expected}, received ${actual}`);
  if (Math.abs(actual - expected) > tolerance) {
    throw new Error(`${label}: expected ${expected} ± ${tolerance}, received ${actual}`);
  }
}

function assertFiniteNumbers(object, label) {
  const walk = (value, path) => {
    if (typeof value === 'number') {
      if (!Number.isFinite(value)) throw new Error(`${label}: ${path} is not finite (${value})`);
      return;
    }
    if (Array.isArray(value)) {
      value.forEach((item, index) => walk(item, `${path}[${index}]`));
      return;
    }
    if (value && typeof value === 'object') {
      Object.entries(value).forEach(([key, item]) => walk(item, `${path}.${key}`));
    }
  };
  walk(object, label);
}

const BASE = { R: 100, L: 0.1, C: 100e-6, V: 230, f: 50 };

console.log('\nRLC Circuit Interactive Simulator — calculation verification\n');
console.log('1. Reference series RLC case (R=100, L=0.1 H, C=100 µF, 230 V, 50 Hz)');

const ref = calculateSeriesRLC(BASE);

test('calculation succeeds and is marked valid', () => {
  if (!ref.ok) throw new Error(`result not ok: ${ref.errors.join(', ')}`);
});

test('XL ≈ 31.42 Ω', () => near(ref.XL, 31.4159, 0.005, 'XL'));
test('XC ≈ 31.83 Ω', () => near(ref.XC, 31.8310, 0.005, 'XC'));
test('Z ≈ 100.00 Ω', () => near(ref.Z, 100.0009, 0.01, 'Z'));
test('I ≈ 2.30 A', () => near(ref.I, 2.29999, 0.002, 'I'));
test('φ ≈ −0.24° (slightly capacitive)', () => near(ref.phiDeg, -0.2378, 0.01, 'phi'));
test('PF ≈ 0.99999', () => near(ref.pf, 0.999991, 1e-5, 'PF'));
test('circuit is reported as capacitive', () => {
  if (ref.nature !== 'capacitive') throw new Error(`expected capacitive, received ${ref.nature}`);
});
test('P = I²R', () => near(ref.P, ref.I ** 2 * 100, 1e-9, 'P'));
test('S = VI', () => near(ref.S, 230 * ref.I, 1e-9, 'S'));
test('S² = P² + Q²', () => near(ref.S ** 2, ref.P ** 2 + ref.Q ** 2, 1e-6, 'power identity'));
test('VR + j(VL − VC) reconstructs the supply voltage', () => {
  const magnitude = Math.hypot(ref.VR, ref.VL - ref.VC);
  near(magnitude, ref.V, 1e-9, 'voltage magnitude');
});

console.log('\n2. True resonance (f = fr)');

const fr = 1 / (TWO_PI * Math.sqrt(BASE.L * BASE.C));
const resonant = calculateSeriesRLC({ ...BASE, f: fr });

test('XL equals XC at resonance', () => near(resonant.XL, resonant.XC, 1e-9, 'XL vs XC'));
test('Z equals R at resonance', () => near(resonant.Z, BASE.R, 1e-9, 'Z'));
test('I equals V/R at resonance', () => near(resonant.I, BASE.V / BASE.R, 1e-12, 'I'));
test('phase angle is 0° at resonance', () => near(resonant.phiDeg, 0, 1e-9, 'phi'));
test('power factor is 1 at resonance', () => near(resonant.pf, 1, 1e-12, 'PF'));
test('reactive power is ~0 at resonance', () => near(resonant.Q, 0, 1e-9, 'Q'));
test('resonance is reported as resistive', () => {
  if (resonant.nature !== 'resistive') throw new Error(`expected resistive, received ${resonant.nature}`);
});

console.log('\n3. Series RL and RC independent checks');

const rl = calculateSeriesRL({ R: 100, L: 0.1, V: 230, f: 50 });
test('RL: XL = 2πfL', () => near(rl.XL, 31.4159, 0.005, 'XL'));
test('RL: Z = √(R² + XL²)', () => near(rl.Z, Math.hypot(100, TWO_PI * 50 * 0.1), 1e-9, 'Z'));
test('RL: φ = tan⁻¹(XL/R) and is positive (lagging)', () => {
  near(rl.phiDeg, (Math.atan2(31.4159, 100) * 180) / Math.PI, 0.01, 'phi');
  if (rl.phiDeg <= 0) throw new Error('expected a positive (inductive) phase angle');
});
test('RL: Q is positive', () => {
  if (rl.Q <= 0) throw new Error('inductive circuits must have positive Q');
});

const rc = calculateSeriesRC({ R: 100, C: 100e-6, V: 230, f: 50 });
test('RC: XC = 1/(2πfC)', () => near(rc.XC, 31.8310, 0.005, 'XC'));
test('RC: Z = √(R² + XC²)', () => near(rc.Z, Math.hypot(100, 1 / (TWO_PI * 50 * 100e-6)), 1e-9, 'Z'));
test('RC: φ is negative (leading)', () => {
  if (rc.phiDeg >= 0) throw new Error('capacitive circuits must lead');
});
test('RC: Q is negative', () => {
  if (rc.Q >= 0) throw new Error('capacitive circuits must have negative Q');
});

console.log('\n4. Parallel circuits');

const prl = calculateParallelRL({ R: 100, L: 0.1, V: 230, f: 50 });
test('Parallel RL: I = √(IR² + IL²)', () =>
  near(prl.I, Math.hypot(2.3, 230 / (TWO_PI * 50 * 0.1)), 1e-9, 'I'));
test('Parallel RL: Z = V/I', () => near(prl.Z, 230 / prl.I, 1e-12, 'Z'));
test('Parallel RL: Y = I/V', () => near(prl.Y, prl.I / 230, 1e-12, 'Y'));
test('Parallel RL: P = V²/R', () => near(prl.P, (230 * 230) / 100, 1e-9, 'P'));

const prc = calculateParallelRC({ R: 100, C: 100e-6, V: 230, f: 50 });
test('Parallel RC: I = √(IR² + IC²)', () =>
  near(prc.I, Math.hypot(2.3, 230 / (1 / (TWO_PI * 50 * 100e-6))), 1e-9, 'I'));
test('Parallel RC: Q is negative', () => {
  if (prc.Q >= 0) throw new Error('expected negative reactive power');
});

const prlc = calculateParallelRLC({ ...BASE });
test('Parallel RLC: branch currents follow V/X', () => {
  near(prlc.IL, 230 / (TWO_PI * 50 * 0.1), 1e-9, 'IL');
  near(prlc.IC, 230 / (1 / (TWO_PI * 50 * 100e-6)), 1e-9, 'IC');
  near(prlc.IR, 2.3, 1e-12, 'IR');
});
test('Parallel RLC: I = √(IR² + (IL − IC)²)', () =>
  near(
    prlc.I,
    Math.hypot(2.3, 230 / (TWO_PI * 50 * 0.1) - 230 / (1 / (TWO_PI * 50 * 100e-6))),
    1e-9,
    'I',
  ));
test('Parallel RLC: Y = √((1/R)² + (1/XL − 1/XC)²)', () =>
  near(
    prlc.Y,
    Math.hypot(1 / 100, 1 / (TWO_PI * 50 * 0.1) - 1 / (1 / (TWO_PI * 50 * 100e-6))),
    1e-12,
    'Y',
  ));
test('Parallel RLC: Z = 1/Y', () => near(prlc.Z, 1 / prlc.Y, 1e-9, 'Z'));
test('Parallel RLC: S² = P² + Q²', () => near(prlc.S ** 2, prlc.P ** 2 + prlc.Q ** 2, 1e-6, 'identity'));
test('Parallel RLC: PF = P/S', () => near(prlc.pf, prlc.P / prlc.S, 1e-12, 'PF'));

console.log('\n5. Pure R, L and C');

const pureR = calculatePureR({ R: 100, V: 230 });
test('Pure R: I = V/R, φ = 0, PF = 1', () => {
  near(pureR.I, 2.3, 1e-12, 'I');
  near(pureR.phiDeg, 0, 1e-12, 'phi');
  near(pureR.pf, 1, 1e-12, 'PF');
  near(pureR.Q, 0, 1e-12, 'Q');
});

const pureL = calculatePureL({ L: 0.1, V: 230, f: 50 });
test('Pure L: φ = +90°, P = 0, Q = S', () => {
  near(pureL.phiDeg, 90, 1e-9, 'phi');
  near(pureL.P, 0, 1e-12, 'P');
  near(pureL.Q, pureL.S, 1e-12, 'Q');
});

const pureC = calculatePureC({ C: 100e-6, V: 230, f: 50 });
test('Pure C: φ = −90°, P = 0, Q = −S', () => {
  near(pureC.phiDeg, -90, 1e-9, 'phi');
  near(pureC.P, 0, 1e-12, 'P');
  near(pureC.Q, -pureC.S, 1e-12, 'Q');
});

console.log('\n6. Resonance analyzer');

const res = calculateResonance(BASE);
test('fr = 1/(2π√(LC)) ≈ 50.33 Hz', () => near(res.fr, 50.3292, 0.001, 'fr'));
test('Qf = (1/R)√(L/C) ≈ 0.3162', () => near(res.Qf, 0.316228, 1e-5, 'Qf'));
test('BW = R/(2πL) ≈ 159.15 Hz', () => near(res.BW, 159.1549, 0.005, 'BW'));
test('BW ≈ f2 − f1', () => near(res.fHigh - res.fLow, res.BW, 0.2, 'BW consistency'));
test('f1 < fr < f2', () => {
  if (!(res.fLow < res.fr && res.fr < res.fHigh)) throw new Error('half-power frequencies are not around fr');
});
test('Imax = V/R', () => near(res.Imax, 2.3, 1e-12, 'Imax'));
test('XL = XC at the resonant frequency', () => near(res.XLr, res.XCr, 1e-9, 'reactance equality'));

const sweep = frequencySweep({ ...BASE, points: 200 });
test('sweep returns finite arrays of the requested length', () => {
  if (!sweep.ok) throw new Error('sweep failed');
  if (sweep.f.length !== 200) throw new Error(`expected 200 points, received ${sweep.f.length}`);
  assertFiniteNumbers({ f: sweep.f, XL: sweep.XL, XC: sweep.XC, Z: sweep.Z, I: sweep.I }, 'sweep');
});
test('sweep current peaks at the resonant point', () => {
  let maxI = -Infinity;
  let maxF = 0;
  sweep.I.forEach((value, index) => {
    if (value > maxI) {
      maxI = value;
      maxF = sweep.f[index];
    }
  });
  near(maxF, sweep.fr, sweep.fr * 0.02, 'peak frequency');
});

console.log('\n7. Waveform analyzer');

const wf = calculateWaveform({ f: 50, Vm: 230 * Math.SQRT2, Im: 3.25, phaseDeg: 30 });
test('Vrms = Vm/√2 ≈ 230 V', () => near(wf.Vrms, 230, 1e-9, 'Vrms'));
test('Irms = Im/√2', () => near(wf.Irms, 3.25 / Math.SQRT2, 1e-12, 'Irms'));
test('average over a full cycle is 0', () => near(wf.VavgFullCycle, 0, 1e-12, 'average'));
test('average over a half cycle is 2Vm/π', () =>
  near(wf.VavgHalfCycle, (2 * 230 * Math.SQRT2) / Math.PI, 1e-9, 'half-cycle average'));
test('form factor = π/(2√2) ≈ 1.11', () => near(wf.formFactor, Math.PI / (2 * Math.SQRT2), 1e-9, 'form factor'));
test('peak factor = √2 ≈ 1.414', () => near(wf.peakFactor, Math.SQRT2, 1e-9, 'peak factor'));
test('waveform samples are finite and phase-shifted correctly', () => {
  assertFiniteNumbers({ t: wf.t, v: wf.v, i: wf.i }, 'waveform');
  near(wf.v[0], 0, 1e-9, 'v(0)');
  near(wf.i[0], 3.25 * Math.sin((-30 * Math.PI) / 180), 1e-9, 'i(0)');
});

console.log('\n8. Phasors and power');

const ph = calculatePhasors(BASE);
test('phasor set contains VR, VL, VC, V and I', () => {
  const ids = ph.phasors.map((p) => p.id);
  ['VR', 'VL', 'VC', 'V', 'I'].forEach((id) => {
    if (!ids.includes(id)) throw new Error(`missing phasor ${id}`);
  });
});
test('phasor magnitudes match the series calculation', () => {
  const byId = Object.fromEntries(ph.phasors.map((p) => [p.id, p.magnitude]));
  near(byId.VR, ph.VR, 1e-12, 'VR');
  near(byId.VL, ph.VL, 1e-12, 'VL');
  near(byId.VC, ph.VC, 1e-12, 'VC');
});

const power = calculatePower({ V: 230, I: 2.3, phiDeg: 60 });
test('P = VI cos φ', () => near(power.P, 230 * 2.3 * 0.5, 1e-9, 'P'));
test('Q = VI sin φ', () => near(power.Q, 230 * 2.3 * Math.sin(Math.PI / 3), 1e-9, 'Q'));
test('S = VI', () => near(power.S, 529, 1e-9, 'S'));

console.log('\n9. Unit conversion');

const si = toSI({ R: 100, L: 100, C: 100, V: 230, f: 50 });
test('mH converts to henry', () => near(si.L, 0.1, 1e-12, 'L'));
test('µF converts to farad', () => near(si.C, 1e-4, 1e-15, 'C'));
test('2.2 mH and 470 µF convert correctly', () => {
  const other = toSI({ R: 220, L: 2.2, C: 470, V: 110, f: 60 });
  near(other.L, 0.0022, 1e-15, 'L');
  near(other.C, 4.7e-4, 1e-15, 'C');
});

console.log('\n10. Invalid and extreme inputs');

const invalidCases = [
  ['R = 0', { R: 0, L: 0.1, C: 100e-6, V: 230, f: 50 }],
  ['R negative', { R: -50, L: 0.1, C: 100e-6, V: 230, f: 50 }],
  ['R = NaN', { R: Number.NaN, L: 0.1, C: 100e-6, V: 230, f: 50 }],
  ['C = 0', { R: 100, L: 0.1, C: 0, V: 230, f: 50 }],
  ['f = 0', { R: 100, L: 0.1, C: 100e-6, V: 230, f: 0 }],
  ['V negative', { R: 100, L: 0.1, C: 100e-6, V: -230, f: 50 }],
  ['L = Infinity', { R: 100, L: Infinity, C: 100e-6, V: 230, f: 50 }],
];

invalidCases.forEach(([label, params]) => {
  test(`series RLC rejects ${label} without producing NaN`, () => {
    const out = calculateSeriesRLC(params);
    if (out.ok) throw new Error('expected the calculation to be rejected');
    if (!out.errors.length) throw new Error('expected an explanatory error message');
    assertFiniteNumbers({ errors: out.errors.length }, 'error result');
  });
});

test('extreme frequencies stay finite (1 Hz and 1000 Hz)', () => {
  [1, 1000].forEach((f) => {
    const out = calculateSeriesRLC({ ...BASE, f });
    if (!out.ok) throw new Error(`f=${f} rejected`);
    assertFiniteNumbers({ Z: out.Z, I: out.I, phi: out.phiDeg }, `f=${f}`);
  });
});

test('minimum and maximum slider values are accepted', () => {
  const min = calculateSeriesRLC({ R: 10, L: 0.001, C: 1e-6, V: 10, f: 1 });
  const max = calculateSeriesRLC({ R: 1000, L: 1, C: 1e-3, V: 250, f: 1000 });
  if (!min.ok || !max.ok) throw new Error('boundary values were rejected');
  assertFiniteNumbers({ min: min.Z, max: max.Z }, 'boundaries');
});

test('decimal inputs are handled without rounding drift', () => {
  const out = calculateSeriesRL({ R: 100.5, L: 0.1005, V: 230.5, f: 50.5 });
  if (!out.ok) throw new Error('decimal parameters rejected');
  near(out.XL, TWO_PI * 50.5 * 0.1005, 1e-9, 'XL');
});

test('formatting never returns NaN', () => {
  [undefined, null, NaN, Infinity, -Infinity].forEach((value) => {
    if (formatValue(value) === 'NaN') throw new Error(`formatValue(${value}) produced NaN`);
  });
  if (formatPF(NaN) === 'NaN') throw new Error('formatPF produced NaN');
});

console.log('\n──────────────────────────────────────────────');
console.log(`  ${passed} passed, ${failed} failed`);
if (failed > 0) {
  console.log('\n  Failures:');
  failures.forEach((f) => console.log(`   · ${f.name}: ${f.message}`));
}
console.log('──────────────────────────────────────────────\n');

process.exit(failed > 0 ? 1 : 0);
