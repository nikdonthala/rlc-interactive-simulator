/**
 * Calculation engine for the RLC Circuit Interactive Simulator.
 *
 * Design rules
 *  - Every function is pure: inputs in, a plain result object out.
 *  - All electrical quantities are handled in SI units (Ω, H, F, V, Hz, s).
 *  - Internal trigonometry is done in radians; degrees are produced for display.
 *  - Rounding happens only when formatting, never inside intermediate maths.
 *  - Phase angles use atan2 so the correct quadrant is preserved.
 *
 * Sign convention (used everywhere in the app)
 *  - φ > 0  → inductive circuit  → current lags the supply voltage
 *  - φ < 0  → capacitive circuit → current leads the supply voltage
 *  - φ = 0  → resistive / resonant circuit
 *  - Q > 0  → inductive reactive power, Q < 0 → capacitive reactive power
 */

export const TWO_PI = 2 * Math.PI;

/** Slider / numeric-input limits. L and C are expressed in mH and µF in the UI. */
export const PARAM_LIMITS = {
  R: { min: 10, max: 1000, step: 1 },
  L: { min: 1, max: 1000, step: 1 },
  C: { min: 1, max: 1000, step: 1 },
  V: { min: 10, max: 250, step: 1 },
  f: { min: 1, max: 1000, step: 1 },
};

/** Default laboratory setup: 100 Ω, 0.1 H, 100 µF, 230 V (RMS), 50 Hz. */
export const DEFAULT_PARAMS = { R: 100, L: 100, C: 100, V: 230, f: 50 };

/** Convert UI units (mH, µF) to SI units (H, F). */
export function toSI({ R, L, C, V, f }) {
  return {
    R: Number(R),
    L: Number(L) / 1000,
    C: Number(C) / 1e6,
    V: Number(V),
    f: Number(f),
  };
}

export function inductiveReactance(L, f) {
  return TWO_PI * f * L;
}

export function capacitiveReactance(C, f) {
  return 1 / (TWO_PI * f * C);
}

/* ------------------------------------------------------------------ utils -- */

function requirePositive(errors, label, value) {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    errors.push(`${label} must be a finite number.`);
    return false;
  }
  if (value <= 0) {
    errors.push(`${label} must be greater than zero.`);
    return false;
  }
  return true;
}

function failure(type, errors) {
  return { ok: false, type, errors, warnings: [] };
}

function natureFromPhase(phiDeg) {
  if (Math.abs(phiDeg) < 0.05) return 'resistive';
  return phiDeg > 0 ? 'inductive' : 'capacitive';
}

function phaseRelation(phiDeg) {
  const n = natureFromPhase(phiDeg);
  if (n === 'resistive') return 'Current is in phase with the supply voltage.';
  if (n === 'inductive') return 'Current lags the supply voltage (inductive).';
  return 'Current leads the supply voltage (capacitive).';
}

function describeResult(partial) {
  return {
    ok: true,
    errors: [],
    warnings: partial.warnings || [],
    ...partial,
    /* expose the RMS supply voltage at the top level for diagrams and reports */
    V: partial.V ?? partial.inputs?.V,
    f: partial.f ?? partial.inputs?.f,
    nature: partial.nature || natureFromPhase(partial.phiDeg || 0),
    phaseRelation: phaseRelation(partial.phiDeg || 0),
    pfLeadLag:
      Math.abs(partial.phiDeg || 0) < 0.05 ? 'unity' : partial.phiDeg > 0 ? 'lagging' : 'leading',
  };
}

/* -------------------------------------------------------------- pure R/L/C -- */

/** Pure resistive circuit: Z = R, I = V/R, φ = 0°, P = VI, Q = 0. */
export function calculatePureR({ R, V }) {
  const errors = [];
  requirePositive(errors, 'Resistance (R)', R);
  requirePositive(errors, 'Voltage (V)', V);
  if (errors.length) return failure('pure-r', errors);

  const Z = R;
  const I = V / Z;
  const phiDeg = 0;
  return describeResult({
    type: 'pure-r',
    inputs: { R, V },
    XL: 0,
    XC: 0,
    X: 0,
    Z,
    I,
    phiRad: 0,
    phiDeg,
    pf: 1,
    P: V * I,
    Q: 0,
    S: V * I,
    VR: V,
    VL: 0,
    VC: 0,
    nature: 'resistive',
  });
}

/** Pure inductive circuit: Z = XL, I = V/XL, φ = +90°, P = 0, Q = +VI. */
export function calculatePureL({ L, V, f }) {
  const errors = [];
  requirePositive(errors, 'Inductance (L)', L);
  requirePositive(errors, 'Voltage (V)', V);
  requirePositive(errors, 'Frequency (f)', f);
  if (errors.length) return failure('pure-l', errors);

  const XL = inductiveReactance(L, f);
  const Z = XL;
  const I = V / Z;
  return describeResult({
    type: 'pure-l',
    inputs: { L, V, f },
    XL,
    XC: 0,
    X: XL,
    Z,
    I,
    phiRad: Math.PI / 2,
    phiDeg: 90,
    pf: 0,
    P: 0,
    Q: V * I,
    S: V * I,
    VR: 0,
    VL: V,
    VC: 0,
    nature: 'inductive',
  });
}

/** Pure capacitive circuit: Z = XC, I = V/XC, φ = −90°, P = 0, Q = −VI. */
export function calculatePureC({ C, V, f }) {
  const errors = [];
  requirePositive(errors, 'Capacitance (C)', C);
  requirePositive(errors, 'Voltage (V)', V);
  requirePositive(errors, 'Frequency (f)', f);
  if (errors.length) return failure('pure-c', errors);

  const XC = capacitiveReactance(C, f);
  const Z = XC;
  const I = V / Z;
  return describeResult({
    type: 'pure-c',
    inputs: { C, V, f },
    XL: 0,
    XC,
    X: -XC,
    Z,
    I,
    phiRad: -Math.PI / 2,
    phiDeg: -90,
    pf: 0,
    P: 0,
    Q: -V * I,
    S: V * I,
    VR: 0,
    VL: 0,
    VC: V,
    nature: 'capacitive',
  });
}

/* ---------------------------------------------------------- series circuits -- */

/**
 * Series RL:  XL = 2πfL,  Z = √(R² + XL²),  I = V/Z,
 *             φ = atan2(XL, R),  P = I²R,  Q = I²XL,  S = VI.
 */
export function calculateSeriesRL({ R, L, V, f }) {
  const errors = [];
  requirePositive(errors, 'Resistance (R)', R);
  requirePositive(errors, 'Inductance (L)', L);
  requirePositive(errors, 'RMS supply voltage (V)', V);
  requirePositive(errors, 'Frequency (f)', f);
  if (errors.length) return failure('series-rl', errors);

  const XL = inductiveReactance(L, f);
  const XC = 0;
  const X = XL;
  const Z = Math.hypot(R, X);
  const I = V / Z;
  const phiRad = Math.atan2(XL, R);
  const phiDeg = (phiRad * 180) / Math.PI;
  const pf = Math.cos(phiRad);
  const P = I * I * R;
  const Q = I * I * XL;
  const S = V * I;

  return describeResult({
    type: 'series-rl',
    inputs: { R, L, V, f },
    omega: TWO_PI * f,
    XL,
    XC,
    X,
    Z,
    I,
    Im: I * Math.SQRT2,
    phiRad,
    phiDeg,
    pf,
    P,
    Q,
    S,
    VR: I * R,
    VL: I * XL,
    VC: 0,
    nature: 'inductive',
  });
}

/**
 * Series RC:  XC = 1/(2πfC),  Z = √(R² + XC²),  I = V/Z,
 *             φ = atan2(−XC, R),  P = I²R,  Q = −I²XC,  S = VI.
 */
export function calculateSeriesRC({ R, C, V, f }) {
  const errors = [];
  requirePositive(errors, 'Resistance (R)', R);
  requirePositive(errors, 'Capacitance (C)', C);
  requirePositive(errors, 'RMS supply voltage (V)', V);
  requirePositive(errors, 'Frequency (f)', f);
  if (errors.length) return failure('series-rc', errors);

  const XC = capacitiveReactance(C, f);
  const XL = 0;
  const X = -XC;
  const Z = Math.hypot(R, X);
  const I = V / Z;
  const phiRad = Math.atan2(-XC, R);
  const phiDeg = (phiRad * 180) / Math.PI;
  const pf = Math.cos(phiRad);
  const P = I * I * R;
  const Q = -I * I * XC;
  const S = V * I;

  return describeResult({
    type: 'series-rc',
    inputs: { R, C, V, f },
    omega: TWO_PI * f,
    XL,
    XC,
    X,
    Z,
    I,
    Im: I * Math.SQRT2,
    phiRad,
    phiDeg,
    pf,
    P,
    Q,
    S,
    VR: I * R,
    VL: 0,
    VC: I * XC,
    nature: 'capacitive',
  });
}

/**
 * Series RLC:  Z = √(R² + (XL − XC)²),  φ = atan2(XL − XC, R),
 *              P = I²R,  Q = I²(XL − XC),  S = VI.
 */
export function calculateSeriesRLC({ R, L, C, V, f }) {
  const errors = [];
  requirePositive(errors, 'Resistance (R)', R);
  requirePositive(errors, 'Inductance (L)', L);
  requirePositive(errors, 'Capacitance (C)', C);
  requirePositive(errors, 'RMS supply voltage (V)', V);
  requirePositive(errors, 'Frequency (f)', f);
  if (errors.length) return failure('series-rlc', errors);

  const XL = inductiveReactance(L, f);
  const XC = capacitiveReactance(C, f);
  const X = XL - XC;
  const Z = Math.hypot(R, X);
  const I = V / Z;
  const phiRad = Math.atan2(X, R);
  const phiDeg = (phiRad * 180) / Math.PI;
  const pf = Math.cos(phiRad);
  const P = I * I * R;
  const Q = I * I * (XL - XC);
  const S = V * I;

  return describeResult({
    type: 'series-rlc',
    inputs: { R, L, C, V, f },
    omega: TWO_PI * f,
    XL,
    XC,
    X,
    Z,
    I,
    Im: I * Math.SQRT2,
    phiRad,
    phiDeg,
    pf,
    P,
    Q,
    S,
    VR: I * R,
    VL: I * XL,
    VC: I * XC,
    nature: natureFromPhase(phiDeg),
  });
}

/** Convenience: dispatch to the right series calculator. */
export function calculateSeries(type, params) {
  if (type === 'series-rl') return calculateSeriesRL(params);
  if (type === 'series-rc') return calculateSeriesRC(params);
  if (type === 'series-rlc') return calculateSeriesRLC(params);
  return failure(type, [`Unknown series circuit type: ${type}`]);
}

/* -------------------------------------------------------- parallel circuits -- */

/**
 * Parallel RL:  IR = V/R, IL = V/XL, I = √(IR² + IL²),
 *               Y = I/V, Z = V/I, φ = atan2(IL, IR), Q = V²/XL, P = V²/R.
 */
export function calculateParallelRL({ R, L, V, f }) {
  const errors = [];
  requirePositive(errors, 'Resistance (R)', R);
  requirePositive(errors, 'Inductance (L)', L);
  requirePositive(errors, 'RMS supply voltage (V)', V);
  requirePositive(errors, 'Frequency (f)', f);
  if (errors.length) return failure('parallel-rl', errors);

  const XL = inductiveReactance(L, f);
  const IR = V / R;
  const IL = V / XL;
  const IC = 0;
  const IX = IL - IC;
  const I = Math.hypot(IR, IX);
  const Y = I / V;
  const Z = V / I;
  const phiRad = Math.atan2(IX, IR);
  const phiDeg = (phiRad * 180) / Math.PI;
  const P = V * V / R;
  const Q = V * V / XL;
  const S = V * I;

  return describeResult({
    type: 'parallel-rl',
    inputs: { R, L, V, f },
    omega: TWO_PI * f,
    XL,
    XC: 0,
    X: XL,
    Z,
    Y,
    I,
    phiRad,
    phiDeg,
    pf: P / S,
    P,
    Q,
    S,
    IR,
    IL,
    IC,
    nature: 'inductive',
  });
}

/**
 * Parallel RC:  IR = V/R, IC = V/XC, I = √(IR² + IC²),
 *               φ = atan2(−IC, IR), Q = −V²/XC.
 */
export function calculateParallelRC({ R, C, V, f }) {
  const errors = [];
  requirePositive(errors, 'Resistance (R)', R);
  requirePositive(errors, 'Capacitance (C)', C);
  requirePositive(errors, 'RMS supply voltage (V)', V);
  requirePositive(errors, 'Frequency (f)', f);
  if (errors.length) return failure('parallel-rc', errors);

  const XC = capacitiveReactance(C, f);
  const IR = V / R;
  const IC = V / XC;
  const IL = 0;
  const IX = IL - IC;
  const I = Math.hypot(IR, IX);
  const Y = I / V;
  const Z = V / I;
  const phiRad = Math.atan2(IX, IR);
  const phiDeg = (phiRad * 180) / Math.PI;
  const P = V * V / R;
  const Q = -V * V / XC;
  const S = V * I;

  return describeResult({
    type: 'parallel-rc',
    inputs: { R, C, V, f },
    omega: TWO_PI * f,
    XL: 0,
    XC,
    X: -XC,
    Z,
    Y,
    I,
    phiRad,
    phiDeg,
    pf: P / S,
    P,
    Q,
    S,
    IR,
    IL,
    IC,
    nature: 'capacitive',
  });
}

/**
 * Parallel RLC:  IR = V/R, IL = V/XL, IC = V/XC,
 *                I = √(IR² + (IL − IC)²),
 *                Y = √((1/R)² + (1/XL − 1/XC)²), Z = 1/Y,
 *                P = V²/R, Q = V²(1/XL − 1/XC), S = VI, PF = P/S.
 */
export function calculateParallelRLC({ R, L, C, V, f }) {
  const errors = [];
  requirePositive(errors, 'Resistance (R)', R);
  requirePositive(errors, 'Inductance (L)', L);
  requirePositive(errors, 'Capacitance (C)', C);
  requirePositive(errors, 'RMS supply voltage (V)', V);
  requirePositive(errors, 'Frequency (f)', f);
  if (errors.length) return failure('parallel-rlc', errors);

  const XL = inductiveReactance(L, f);
  const XC = capacitiveReactance(C, f);
  const IR = V / R;
  const IL = V / XL;
  const IC = V / XC;
  const IX = IL - IC;
  const I = Math.hypot(IR, IX);
  const Y = Math.hypot(1 / R, 1 / XL - 1 / XC);
  const Z = 1 / Y;
  const phiRad = Math.atan2(IX, IR);
  const phiDeg = (phiRad * 180) / Math.PI;
  const P = V * V / R;
  const Q = V * V * (1 / XL - 1 / XC);
  const S = V * I;

  return describeResult({
    type: 'parallel-rlc',
    inputs: { R, L, C, V, f },
    omega: TWO_PI * f,
    XL,
    XC,
    X: XL - XC,
    Z,
    Y,
    I,
    phiRad,
    phiDeg,
    pf: P / S,
    P,
    Q,
    S,
    IR,
    IL,
    IC,
    nature: natureFromPhase(phiDeg),
  });
}

export function calculateParallel(type, params) {
  if (type === 'parallel-rl') return calculateParallelRL(params);
  if (type === 'parallel-rc') return calculateParallelRC(params);
  if (type === 'parallel-rlc') return calculateParallelRLC(params);
  return failure(type, [`Unknown parallel circuit type: ${type}`]);
}

/* ---------------------------------------------------------------- resonance -- */

/**
 * Series resonance analysis.
 *   fr = 1/(2π√(LC)),  Qf = (1/R)√(L/C),  BW = R/(2πL)
 *   Half-power frequencies are solved exactly from |Z| = √2·R.
 */
export function calculateResonance({ R, L, C, V = 230 }) {
  const errors = [];
  requirePositive(errors, 'Resistance (R)', R);
  requirePositive(errors, 'Inductance (L)', L);
  requirePositive(errors, 'Capacitance (C)', C);
  requirePositive(errors, 'RMS supply voltage (V)', V);
  if (errors.length) return failure('resonance', errors);

  const fr = 1 / (TWO_PI * Math.sqrt(L * C));
  const w0 = TWO_PI * fr;
  const Qf = (1 / R) * Math.sqrt(L / C);
  const BW = R / (TWO_PI * L);
  const zeta = R / (2 * L);
  const root = Math.sqrt(zeta * zeta + 1 / (L * C));
  const fHigh = (zeta + root) / TWO_PI;
  const fLow = (-zeta + root) / TWO_PI;
  const XLr = w0 * L;
  const XCr = 1 / (w0 * C);
  const Imax = V / R;
  const VCr = Imax * XCr;
  const VLr = Imax * XLr;

  return {
    ok: true,
    errors: [],
    warnings: [],
    type: 'resonance',
    inputs: { R, L, C, V },
    fr,
    w0,
    Qf,
    BW,
    fLow,
    fHigh,
    XLr,
    XCr,
    Zmin: R,
    Imax,
    VCr,
    VLr,
    voltageMagnification: Qf,
    nature: 'resistive',
    phaseRelation: 'At resonance XL = XC, so φ = 0° and the circuit behaves as purely resistive.',
  };
}

/**
 * Logarithmic frequency sweep for the resonance graphs.
 * Returns plain arrays ready for Plotly.
 */
export function frequencySweep({ R, L, C, V = 230, points = 320, fMin, fMax }, options = {}) {
  const base = calculateResonance({ R, L, C, V });
  if (!base.ok) return { ok: false, errors: base.errors };

  const fr = base.fr;
  const count = Math.max(24, Math.min(1200, Math.round(options.points ?? points)));
  const lo = Number.isFinite(options.fMin) ? options.fMin : Number.isFinite(fMin) ? fMin : Math.max(0.05, fr / 15);
  const hi = Number.isFinite(options.fMax) ? options.fMax : Number.isFinite(fMax) ? fMax : Math.max(fr * 15, 1);

  const f = [];
  const XL = [];
  const XC = [];
  const Z = [];
  const I = [];
  const phi = [];

  for (let i = 0; i < count; i += 1) {
    const ratio = i / (count - 1);
    const freq = lo * Math.pow(hi / lo, ratio);
    const xl = inductiveReactance(L, freq);
    const xc = capacitiveReactance(C, freq);
    const z = Math.hypot(R, xl - xc);
    f.push(freq);
    XL.push(xl);
    XC.push(xc);
    Z.push(z);
    I.push(V / z);
    phi.push((Math.atan2(xl - xc, R) * 180) / Math.PI);
  }

  return {
    ok: true,
    fr,
    fMin: lo,
    fMax: hi,
    f,
    XL,
    XC,
    Z,
    I,
    phi,
    bandwidth: base.BW,
    fLow: base.fLow,
    fHigh: base.fHigh,
    Qf: base.Qf,
  };
}

/* ----------------------------------------------------------------- waveform -- */

/**
 * AC waveform generator and analyser.
 *   v(t) = Vm sin(ωt),  i(t) = Im sin(ωt − φ)
 *   Vrms = Vm/√2,  Vavg(full cycle) = 0,  Vavg(half cycle) = 2Vm/π
 *   Form factor = Vrms/Vavg(rectified) = π/(2√2) ≈ 1.11,  Peak factor = √2 ≈ 1.414
 */
export function calculateWaveform({
  f,
  Vm,
  Im,
  phaseDeg = 0,
  cycles = 2,
  samples = 480,
}) {
  const errors = [];
  requirePositive(errors, 'Frequency (f)', f);
  if (!Number.isFinite(Vm) || Vm < 0) errors.push('Peak voltage must be zero or positive.');
  if (!Number.isFinite(Im) || Im < 0) errors.push('Peak current must be zero or positive.');
  if (!Number.isFinite(phaseDeg)) errors.push('Phase angle must be a finite number.');
  if (errors.length) return failure('waveform', errors);

  const omega = TWO_PI * f;
  const T = 1 / f;
  const phiRad = (phaseDeg * Math.PI) / 180;
  const n = Math.max(48, Math.min(2000, Math.round(samples)));
  const total = T * cycles;

  const t = [];
  const v = [];
  const i = [];
  for (let k = 0; k <= n; k += 1) {
    const time = (total * k) / n;
    t.push(time * 1000); // milliseconds for readability
    v.push(Vm * Math.sin(omega * time));
    i.push(Im * Math.sin(omega * time - phiRad));
  }

  const Vrms = Vm / Math.SQRT2;
  const Irms = Im / Math.SQRT2;
  const VavgHalfCycle = (2 * Vm) / Math.PI;
  const formFactor = VavgHalfCycle > 0 ? Vrms / VavgHalfCycle : null;
  const peakFactor = Vrms > 0 ? Vm / Vrms : null;

  return {
    ok: true,
    errors: [],
    warnings: [],
    type: 'waveform',
    inputs: { f, Vm, Im, phaseDeg },
    omega,
    period: T,
    phaseRad: phiRad,
    Vm,
    Vrms,
    Im,
    Irms,
    VavgFullCycle: 0,
    VavgHalfCycle,
    VavgRectified: VavgHalfCycle,
    formFactor,
    peakFactor,
    Vpp: 2 * Vm,
    Ipp: 2 * Im,
    t,
    v,
    i,
    nature: Math.abs(phaseDeg) < 0.05 ? 'resistive' : phaseDeg > 0 ? 'inductive' : 'capacitive',
    phaseRelation: phaseRelation(phaseDeg),
  };
}

/* ------------------------------------------------------------ phasor/power -- */

/**
 * Phasor set for a series RLC circuit, in RMS magnitudes and degrees.
 * The supply voltage is the phasor sum √(VR² + (VL − VC)²).
 */
export function calculatePhasors({ R, L, C, V, f }) {
  const res = calculateSeriesRLC({ R, L, C, V, f });
  if (!res.ok) return res;

  const phasors = [
    { id: 'VR', label: 'V_R', magnitude: res.VR, angleDeg: 0, color: '#35D9FF' },
    { id: 'VL', label: 'V_L', magnitude: res.VL, angleDeg: 90, color: '#FBBF24' },
    { id: 'VC', label: 'V_C', magnitude: res.VC, angleDeg: -90, color: '#9B7CFF' },
    { id: 'I', label: 'I', magnitude: res.I, angleDeg: -res.phiDeg, color: '#34D399' },
    { id: 'V', label: 'V', magnitude: res.V, angleDeg: 0, color: '#3485FF' },
  ];

  return { ...res, phasors };
}

/** Power relationships for any operating point: P = VI cosφ, Q = VI sinφ, S = VI. */
export function calculatePower({ V, I, phiDeg }) {
  const errors = [];
  if (!Number.isFinite(V) || V < 0) errors.push('Voltage must be zero or positive.');
  if (!Number.isFinite(I) || I < 0) errors.push('Current must be zero or positive.');
  if (!Number.isFinite(phiDeg)) errors.push('Phase angle must be a finite number.');
  if (errors.length) return failure('power', errors);

  const phiRad = (phiDeg * Math.PI) / 180;
  return {
    ok: true,
    errors: [],
    warnings: [],
    type: 'power',
    P: V * I * Math.cos(phiRad),
    Q: V * I * Math.sin(phiRad),
    S: V * I,
    phiDeg,
    pf: Math.cos(phiRad),
  };
}

/* ---------------------------------------------------------------- formatting -- */

/** Format a number for display, guarding against NaN / Infinity. */
export function formatValue(value, digits = 2) {
  if (value === null || value === undefined) return '—';
  const n = Number(value);
  if (!Number.isFinite(n)) return '—';
  const abs = Math.abs(n);
  if (abs === 0) return (0).toFixed(digits);
  if (abs >= 1e6 || abs < 1e-3) return n.toExponential(2);
  return n.toFixed(digits);
}

/** Power factor keeps extra precision near unity (0.99999 must not read as 1.000). */
export function formatPF(pf) {
  if (!Number.isFinite(pf)) return '—';
  return pf >= 0.9999 ? pf.toFixed(5) : pf.toFixed(3);
}

/** Signed phase angle with a degree symbol. */
export function formatAngle(deg, digits = 2) {
  if (!Number.isFinite(deg)) return '—';
  const sign = deg > 0 ? '+' : '';
  return `${sign}${deg.toFixed(digits)}°`;
}

export const CIRCUIT_LABELS = {
  'pure-r': 'Pure Resistance',
  'pure-l': 'Pure Inductance',
  'pure-c': 'Pure Capacitance',
  'series-rl': 'Series RL',
  'series-rc': 'Series RC',
  'series-rlc': 'Series RLC',
  'parallel-rl': 'Parallel RL',
  'parallel-rc': 'Parallel RC',
  'parallel-rlc': 'Parallel RLC',
};
