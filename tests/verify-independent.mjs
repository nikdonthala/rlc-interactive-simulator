/**
 * Independent audit: recomputes every quantity from first principles (no shared
 * code with the engine) and compares across randomised operating points.
 */
import {
  calculateSeriesRL, calculateSeriesRC, calculateSeriesRLC,
  calculateParallelRL, calculateParallelRC, calculateParallelRLC,
  calculatePureR, calculatePureL, calculatePureC,
  calculateResonance, frequencySweep, calculateWaveform,
  calculatePhasors, calculatePower, toSI, formatValue, formatPF, formatAngle,
} from '../js/calculations.js';

const TWO_PI = 2 * Math.PI;
let checks = 0;
const failures = [];

const close = (a, b, tol, label) => {
  checks += 1;
  if (!Number.isFinite(a) || !Number.isFinite(b)) {
    failures.push(`${label}: non-finite (${a} vs ${b})`);
    return;
  }
  const scale = Math.max(1, Math.abs(a), Math.abs(b));
  if (Math.abs(a - b) > tol * scale) failures.push(`${label}: ${a} != ${b} (Δ ${Math.abs(a - b).toExponential(2)})`);
};
const ok = (cond, label, detail = '') => {
  checks += 1;
  if (!cond) failures.push(`${label}${detail ? ': ' + detail : ''}`);
};

let seed = 20261107;
const rnd = () => {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
};
const range = (a, b) => a + (b - a) * rnd();

/* ---------------------------------------------------------------- series --- */
for (let i = 0; i < 400; i += 1) {
  const R = range(10, 1000);
  const L = range(1e-3, 1);
  const C = range(1e-6, 1e-3);
  const V = range(10, 250);
  const f = range(1, 1000);

  const XL = TWO_PI * f * L;
  const XC = 1 / (TWO_PI * f * C);
  const X = XL - XC;
  const Z = Math.sqrt(R * R + X * X);
  const I = V / Z;
  const phi = Math.atan2(X, R);
  const pf = R / Z;

  const r = calculateSeriesRLC({ R, L, C, V, f });
  ok(r.ok, 'series RLC rejected valid input', `${R} ${L} ${C} ${V} ${f}`);
  close(r.XL, XL, 1e-12, 'XL');
  close(r.XC, XC, 1e-12, 'XC');
  close(r.Z, Z, 1e-12, 'Z');
  close(r.I, I, 1e-12, 'I');
  close(r.phiDeg, (phi * 180) / Math.PI, 1e-12, 'phiDeg');
  close(r.pf, pf, 1e-12, 'pf');
  close(r.P, I * I * R, 1e-12, 'P');
  close(r.Q, I * I * X, 1e-12, 'Q');
  close(r.S, V * I, 1e-12, 'S');
  close(r.S * r.S, r.P * r.P + r.Q * r.Q, 1e-10, 'S²=P²+Q²');
  close(Math.hypot(r.VR, r.VL - r.VC), V, 1e-12, 'phasor sum = supply');
  close(r.VR, I * R, 1e-12, 'VR');
  close(r.VL, I * XL, 1e-12, 'VL');
  close(r.VC, I * XC, 1e-12, 'VC');
  ok(Math.abs(r.pf - r.P / r.S) < 1e-12, 'pf = P/S');
  ok(r.phiDeg > 0 ? r.nature === 'inductive' : r.phiDeg < 0 ? r.nature === 'capacitive' : r.nature === 'resistive', 'nature matches sign');

  const rl = calculateSeriesRL({ R, L, V, f });
  close(rl.Z, Math.sqrt(R * R + XL * XL), 1e-12, 'RL Z');
  close(rl.phiDeg, (Math.atan2(XL, R) * 180) / Math.PI, 1e-12, 'RL phi');
  ok(rl.Q > 0, 'RL Q positive');

  const rc = calculateSeriesRC({ R, C, V, f });
  close(rc.Z, Math.sqrt(R * R + XC * XC), 1e-12, 'RC Z');
  close(rc.phiDeg, (Math.atan2(-XC, R) * 180) / Math.PI, 1e-12, 'RC phi');
  ok(rc.Q < 0, 'RC Q negative');
}

/* -------------------------------------------------------------- parallel --- */
for (let i = 0; i < 400; i += 1) {
  const R = range(10, 1000);
  const L = range(1e-3, 1);
  const C = range(1e-6, 1e-3);
  const V = range(10, 250);
  const f = range(1, 1000);

  const XL = TWO_PI * f * L;
  const XC = 1 / (TWO_PI * f * C);
  const IR = V / R;
  const IL = V / XL;
  const IC = V / XC;
  const IX = IL - IC;
  const I = Math.sqrt(IR * IR + IX * IX);
  const phi = Math.atan2(IX, IR);
  const Z = V / I;
  const Y = 1 / Math.sqrt((1 / R) ** 2 + (1 / XL - 1 / XC) ** 2);

  const r = calculateParallelRLC({ R, L, C, V, f });
  close(r.IR, IR, 1e-12, 'parallel IR');
  close(r.IL, IL, 1e-12, 'parallel IL');
  close(r.IC, IC, 1e-12, 'parallel IC');
  close(r.I, I, 1e-12, 'parallel I');
  close(r.Z, Z, 1e-12, 'parallel Z');
  close(r.Y, 1 / Z, 1e-12, 'parallel Y');
  close(r.phiDeg, (phi * 180) / Math.PI, 1e-12, 'parallel phi');
  close(r.P, (V * V) / R, 1e-12, 'parallel P');
  close(r.Q, V * V * (1 / XL - 1 / XC), 1e-12, 'parallel Q');
  close(r.S, V * I, 1e-12, 'parallel S');
  close(r.S * r.S, r.P * r.P + r.Q * r.Q, 1e-10, 'parallel S²=P²+Q²');
  close(r.Z, Y, 1e-12, 'parallel Z = 1/Y');
  ok(Math.abs(r.pf - r.P / r.S) < 1e-12, 'parallel pf = P/S');
  ok(r.Q > 0 ? r.phiDeg > 0 : r.Q < 0 ? r.phiDeg < 0 : Math.abs(r.phiDeg) < 1e-9, 'parallel Q sign matches phi');

  const prl = calculateParallelRL({ R, L, V, f });
  close(prl.Q, (V * V) / XL, 1e-12, 'parallel RL Q');
  const prc = calculateParallelRC({ R, C, V, f });
  close(prc.Q, -(V * V) / XC, 1e-12, 'parallel RC Q');
}

/* ------------------------------------------------------------- resonance --- */
for (let i = 0; i < 300; i += 1) {
  const R = range(10, 1000);
  const L = range(1e-3, 1);
  const C = range(1e-6, 1e-3);
  const V = range(10, 250);

  const fr = 1 / (TWO_PI * Math.sqrt(L * C));
  const w0 = TWO_PI * fr;
  const Qf = Math.sqrt(L / C) / R;
  const BW = R / (TWO_PI * L);

  const r = calculateResonance({ R, L, C, V });
  close(r.fr, fr, 1e-12, 'fr');
  close(r.Qf, Qf, 1e-12, 'Qf');
  close(r.BW, BW, 1e-12, 'BW');
  close(r.BW, r.fHigh - r.fLow, 1e-10, 'BW = f2 - f1');
  close(r.w0, w0, 1e-12, 'w0');
  close(r.XLr, r.XCr, 1e-10, 'XL = XC at fr');
  close(r.Imax, V / R, 1e-12, 'Imax');
  close(r.VCr, Qf * V, 1e-10, 'VC at resonance = QV');

  /* exact half-power roots: ωL − 1/(ωC) = ±R  →  ω²LC ∓ ωRC − 1 = 0 */
  const disc = Math.sqrt(R * R * C * C + 4 * L * C);
  const wHigh = (R * C + disc) / (2 * L * C);
  const wLow = (-R * C + disc) / (2 * L * C);
  close(r.fHigh, wHigh / TWO_PI, 1e-10, 'fHigh exact');
  close(r.fLow, wLow / TWO_PI, 1e-10, 'fLow exact');

  /* |Z| at the half-power frequencies must be √2·R */
  const zAt = (frq) => Math.hypot(R, TWO_PI * frq * L - 1 / (TWO_PI * frq * C));
  close(zAt(r.fHigh), Math.SQRT2 * R, 1e-9, '|Z(f2)| = √2R');
  close(zAt(r.fLow), Math.SQRT2 * R, 1e-9, '|Z(f1)| = √2R');

  /* sweep must peak at fr */
  const sweep = frequencySweep({ R, L, C, V, points: 240 });
  const peak = sweep.I.reduce((best, value, index) => (value > sweep.I[best] ? index : best), 0);
  close(sweep.f[peak], fr, fr * 0.02, 'sweep peak at fr');
  close(Math.max(...sweep.I), V / R, 0.03, 'sweep peak current = V/R');
  ok(Math.max(...sweep.I) <= V / R + 1e-9, 'sweep never exceeds V/R');
}

/* -------------------------------------------------------------- waveform --- */
for (let i = 0; i < 120; i += 1) {
  const f = range(1, 400);
  const Vm = range(10, 480);
  const Im = range(0.1, 20);
  const phaseDeg = range(-89, 89);
  const w = calculateWaveform({ f, Vm, Im, phaseDeg, samples: 1200 });
  close(w.Vrms, Vm / Math.SQRT2, 1e-12, 'Vrms');
  close(w.Irms, Im / Math.SQRT2, 1e-12, 'Irms');
  close(w.VavgHalfCycle, (2 * Vm) / Math.PI, 1e-12, 'Vavg half cycle');
  close(w.formFactor, Math.PI / (2 * Math.SQRT2), 1e-12, 'form factor');
  close(w.peakFactor, Math.SQRT2, 1e-12, 'peak factor');
  close(w.Vpp, 2 * Vm, 1e-12, 'Vpp');

  /* numerical RMS / rectified average straight from the samples */
  const dt = w.t[1] - w.t[0];
  let sq = 0;
  let rect = 0;
  for (let k = 0; k < w.t.length - 1; k += 1) {
    sq += w.v[k] * w.v[k] * dt;
    rect += Math.abs(w.v[k]) * dt;
  }
  close(Math.sqrt(sq / (w.t[w.t.length - 1] - w.t[0])), Vm / Math.SQRT2, 0.02, 'numeric Vrms');
  close(rect / (w.t[w.t.length - 1] - w.t[0]), (2 * Vm) / Math.PI, 0.02, 'numeric rectified average');

  /* sign convention: i(t) = Im sin(ωt − φ) must peak φ/(2π)·T after v(t) */
  const periodMs = w.period * 1000;
  let iv = 0;
  let ii = 0;
  for (let k = 1; k < w.v.length; k += 1) {
    if (w.v[k] > w.v[iv]) iv = k;
    if (w.i[k] > w.i[ii]) ii = k;
  }
  const modDist = (a, b) => {
    const diff = Math.abs(a - b) % periodMs;
    return Math.min(diff, periodMs - diff);
  };
  const expectedShift = (phaseDeg / 360) * periodMs;
  close(modDist(w.t[ii] - w.t[iv], expectedShift), 0, (periodMs / 600) * 2, 'current peak shift = phase');
  ok(modDist(w.t[iv], periodMs / 4) < (periodMs / w.v.length) * 3, 'voltage peaks at T/4');
}

/* --------------------------------------------------------------- phasors --- */
for (let i = 0; i < 150; i += 1) {
  const R = range(10, 900);
  const L = range(1e-3, 1);
  const C = range(1e-6, 1e-3);
  const V = range(10, 250);
  const f = range(1, 900);
  const p = calculatePhasors({ R, L, C, V, f });
  const byId = Object.fromEntries(p.phasors.map((x) => [x.id, x]));
  close(byId.V.magnitude, V, 1e-12, 'phasor V magnitude');
  close(byId.I.angleDeg, -p.phiDeg, 1e-10, 'phasor I angle = -phi');
  close(byId.VR.magnitude, p.VR, 1e-12, 'phasor VR');
  close(byId.VL.angleDeg, 90, 0, 'phasor VL 90');
  close(byId.VC.angleDeg, -90, 0, 'phasor VC -90');
  /* vector sum of VR + VL + VC must equal V */
  const re = byId.VR.magnitude + byId.VL.magnitude * Math.cos(Math.PI / 2) + byId.VC.magnitude * Math.cos(-Math.PI / 2);
  const im = byId.VL.magnitude * Math.sin(Math.PI / 2) + byId.VC.magnitude * Math.sin(-Math.PI / 2);
  close(Math.hypot(re, im), V, 1e-10, 'phasor vector sum');
}

/* ----------------------------------------------------------------- power --- */
for (let i = 0; i < 100; i += 1) {
  const V = range(10, 250);
  const I = range(0.01, 10);
  const phiDeg = range(-89, 89);
  const p = calculatePower({ V, I, phiDeg });
  close(p.P, V * I * Math.cos((phiDeg * Math.PI) / 180), 1e-12, 'power P');
  close(p.Q, V * I * Math.sin((phiDeg * Math.PI) / 180), 1e-12, 'power Q');
  close(p.S, V * I, 1e-12, 'power S');
  close(p.S * p.S, p.P * p.P + p.Q * p.Q, 1e-12, 'power identity');
}

/* -------------------------------------------------------- units and edge --- */
const si = toSI({ R: 220, L: 470, C: 47, V: 110, f: 60 });
close(si.L, 0.47, 1e-15, 'mH to H');
close(si.C, 47e-6, 1e-18, 'µF to F');

const r1 = calculateSeriesRLC({ R: 100, L: 0.1, C: 1e-4, V: 230, f: 50 });
close(r1.Z, 100.00086, 1e-5, 'reference Z');
close(r1.phiDeg, -0.2378, 1e-4, 'reference phi');
close(r1.pf, 0.999991, 1e-6, 'reference PF');

ok(calculateSeriesRLC({ R: 0, L: 0.1, C: 1e-4, V: 230, f: 50 }).ok === false, 'R=0 rejected');
ok(calculateSeriesRLC({ R: 100, L: 0.1, C: 0, V: 230, f: 50 }).ok === false, 'C=0 rejected');
ok(calculateSeriesRLC({ R: 100, L: 0.1, C: 1e-4, V: 230, f: 0 }).ok === false, 'f=0 rejected');
ok(calculateSeriesRLC({ R: 100, L: 0.1, C: 1e-4, V: 230, f: NaN }).ok === false, 'NaN rejected');
ok(calculateSeriesRLC({ R: 100, L: 0.1, C: 1e-4, V: 230, f: Infinity }).ok === false, 'Infinity rejected');
ok(calculateParallelRLC({ R: 0, L: 0.1, C: 1e-4, V: 230, f: 50 }).ok === false, 'parallel R=0 rejected');

/* resolution near exact resonance: f = fr ± 1e-6 */
const frExact = 1 / (2 * Math.PI * Math.sqrt(0.1 * 1e-4));
const nearRes = calculateSeriesRLC({ R: 100, L: 0.1, C: 1e-4, V: 230, f: frExact });
close(nearRes.phiDeg, 0, 1e-9, 'phi at exact fr');
close(nearRes.Z, 100, 1e-9, 'Z at exact fr');
ok(nearRes.nature === 'resistive', 'nature at exact fr');

/* formatting contract */
ok(formatPF(0.99999) === '0.99999', 'formatPF keeps 5 dp near unity', formatPF(0.99999));
ok(formatPF(0.8) === '0.800', 'formatPF 3 dp otherwise', formatPF(0.8));
ok(formatValue(NaN) === '—' && formatValue(Infinity) === '—', 'formatValue guards non-finite');
ok(formatAngle(-12.345) === '-12.35°', 'formatAngle signed', formatAngle(-12.345));
ok(formatAngle(0) === '0.00°', 'formatAngle zero', formatAngle(0));

console.log(`checks: ${checks}`);
if (failures.length) {
  console.log(`FAILURES: ${failures.length}`);
  failures.slice(0, 25).forEach((f) => console.log(' · ' + f));
  process.exit(1);
}
console.log('ALL INDEPENDENT CHECKS PASSED');
