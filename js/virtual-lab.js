/**
 * Virtual Laboratory — digital version of BEE Laboratory Experiment 6:
 * "Analysis of series RL, RC and RLC circuits".
 */

import {
  calculateSeries,
  toSI,
  formatValue,
  formatPF,
  formatAngle,
  DEFAULT_PARAMS,
} from './calculations.js';
import { mountControls } from './input-controls.js';
import { schematicSVG } from './circuit-diagrams.js';
import { readout, errorBox, refreshIcons, toast, icon, debounce, emptyState } from './ui.js';
import { downloadExperimentCSV, printExperimentReport } from './reports.js';
import { saveValue, loadValue } from './storage.js';

function columns(experiment) {
  const cols = [
    { key: 'index', label: '#', digits: 0 },
    { key: 'R', label: 'R (Ω)', digits: 0 },
  ];
  if (experiment.hasL) cols.push({ key: 'L', label: 'L (mH)', digits: 0 });
  if (experiment.hasC) cols.push({ key: 'C', label: 'C (µF)', digits: 0 });
  cols.push(
    { key: 'V', label: 'V (V)', digits: 0 },
    { key: 'f', label: 'f (Hz)', digits: 0 },
  );
  if (experiment.hasL) cols.push({ key: 'XL', label: 'XL (Ω)', digits: 2 });
  if (experiment.hasC) cols.push({ key: 'XC', label: 'XC (Ω)', digits: 2 });
  cols.push(
    { key: 'Z', label: 'Z (Ω)', digits: 2 },
    { key: 'I', label: 'I (A)', digits: 3 },
    { key: 'phiDeg', label: 'φ (°)', digits: 2 },
    { key: 'pf', label: 'PF', digits: 4 },
    { key: 'P', label: 'P (W)', digits: 2 },
    { key: 'Q', label: 'Q (VAR)', digits: 2 },
    { key: 'S', label: 'S (VA)', digits: 2 },
  );
  return cols;
}

const EXPERIMENTS = {
  rl: {
    id: 'rl',
    label: 'Series RL',
    circuit: 'series-rl',
    hasL: true,
    hasC: false,
    title: 'Experiment 1 — Analysis of a series RL circuit',
    aim: 'To analyse a series RL circuit and to determine inductive reactance, impedance, current, phase angle, power factor and power at the given supply voltage and frequency.',
    apparatus: [
      'AC supply, 230 V RMS variable frequency (simulated)',
      'Resistance, 10–1000 Ω (simulated decade box)',
      'Inductance coil, 1–1000 mH (simulated)',
      'Ammeter, voltmeters and wattmeter (simulated)',
      'RLC Circuit Interactive Simulator running in a web browser',
    ],
    theory:
      'In a series RL circuit the same current flows through R and L. The voltage across the resistor is in phase with the current, while the voltage across the inductor leads the current by 90°. The supply voltage is therefore the phasor sum of VR and VL, giving an impedance Z = √(R² + XL²) and a lagging phase angle φ = tan⁻¹(XL/R). The circuit consumes real power in R and exchanges reactive power with L.',
    formulas: [
      'XL = 2πfL',
      'Z = √(R² + XL²)',
      'I = V / Z',
      'φ = tan⁻¹(XL / R)',
      'PF = cos φ',
      'P = I²R    Q = I²XL    S = VI',
    ],
    conclusion:
      'The impedance of a series RL circuit increases with frequency and with inductance, the current falls accordingly, and the current always lags the supply voltage by an angle between 0° and 90°. Real power is absorbed only by the resistor.',
    inputs: [
      { key: 'R', label: 'Resistance R', unit: 'Ω' },
      { key: 'L', label: 'Inductance L', unit: 'mH' },
      { key: 'V', label: 'Supply voltage (RMS)', unit: 'V' },
      { key: 'f', label: 'Frequency', unit: 'Hz' },
    ],
    keys: ['R', 'L', 'V', 'f'],
  },
  rc: {
    id: 'rc',
    label: 'Series RC',
    circuit: 'series-rc',
    hasL: false,
    hasC: true,
    title: 'Experiment 2 — Analysis of a series RC circuit',
    aim: 'To analyse a series RC circuit and to determine capacitive reactance, impedance, current, phase angle, power factor and power at the given supply voltage and frequency.',
    apparatus: [
      'AC supply, 230 V RMS variable frequency (simulated)',
      'Resistance, 10–1000 Ω (simulated decade box)',
      'Capacitor, 1–1000 µF (simulated)',
      'Ammeter, voltmeters and wattmeter (simulated)',
      'RLC Circuit Interactive Simulator running in a web browser',
    ],
    theory:
      'In a series RC circuit the resistor voltage is in phase with the current and the capacitor voltage lags it by 90°. Hence Z = √(R² + XC²) and the current leads the supply voltage by φ = tan⁻¹(XC/R). Capacitive reactance falls as frequency rises, so the current increases with frequency. Only the resistor absorbs real power; the capacitor exchanges reactive power (Q is negative in this simulator).',
    formulas: [
      'XC = 1 / (2πfC)',
      'Z = √(R² + XC²)',
      'I = V / Z',
      'φ = tan⁻¹(−XC / R)',
      'PF = cos φ',
      'P = I²R    Q = −I²XC    S = VI',
    ],
    conclusion:
      'The impedance of a series RC circuit decreases as frequency or capacitance increases, the current rises, and the current leads the supply voltage. The circuit draws real power only through its resistance.',
    inputs: [
      { key: 'R', label: 'Resistance R', unit: 'Ω' },
      { key: 'C', label: 'Capacitance C', unit: 'µF' },
      { key: 'V', label: 'Supply voltage (RMS)', unit: 'V' },
      { key: 'f', label: 'Frequency', unit: 'Hz' },
    ],
    keys: ['R', 'C', 'V', 'f'],
  },
  rlc: {
    id: 'rlc',
    label: 'Series RLC',
    circuit: 'series-rlc',
    hasL: true,
    hasC: true,
    title: 'Experiment 3 — Analysis of a series RLC circuit',
    aim: 'To analyse a series RLC circuit, to determine its impedance, current, phase angle, power factor and power, and to verify the resonance condition XL = XC.',
    apparatus: [
      'AC supply, 230 V RMS variable frequency (simulated)',
      'Resistance, 10–1000 Ω (simulated decade box)',
      'Inductance coil, 1–1000 mH (simulated)',
      'Capacitor, 1–1000 µF (simulated)',
      'Ammeter, voltmeters and wattmeter (simulated)',
      'RLC Circuit Interactive Simulator running in a web browser',
    ],
    theory:
      'In a series RLC circuit the net reactance is X = XL − XC, so Z = √(R² + (XL − XC)²) and φ = tan⁻¹((XL − XC)/R). Below resonance the circuit is capacitive (current leads); above resonance it is inductive (current lags). At the resonant frequency fr = 1/(2π√(LC)) the reactances cancel, Z becomes equal to R, the current reaches its maximum value V/R and the power factor becomes unity.',
    formulas: [
      'XL = 2πfL    XC = 1/(2πfC)',
      'Z = √(R² + (XL − XC)²)',
      'I = V / Z',
      'φ = tan⁻¹((XL − XC) / R)',
      'P = I²R    Q = I²(XL − XC)    S = VI',
      'fr = 1/(2π√(LC))    Qf = (1/R)√(L/C)',
    ],
    conclusion:
      'The series RLC circuit behaves as capacitive below resonance, resistive at resonance and inductive above resonance. At resonance the impedance is minimum and equal to R, the current is maximum and the power factor is unity.',
    inputs: [
      { key: 'R', label: 'Resistance R', unit: 'Ω' },
      { key: 'L', label: 'Inductance L', unit: 'mH' },
      { key: 'C', label: 'Capacitance C', unit: 'µF' },
      { key: 'V', label: 'Supply voltage (RMS)', unit: 'V' },
      { key: 'f', label: 'Frequency', unit: 'Hz' },
    ],
    keys: ['R', 'L', 'C', 'V', 'f'],
  },
};

export function mount(container) {
  const saved = loadValue('lab', null) || {};
  const state = {
    experiment: EXPERIMENTS[saved.experiment] ? saved.experiment : 'rlc',
    params: { ...DEFAULT_PARAMS, ...(saved.params || {}) },
    readings: { rl: [], rc: [], rlc: [], ...(saved.readings || {}) },
  };

  EXPERIMENTS.rl.columns = columns(EXPERIMENTS.rl);
  EXPERIMENTS.rc.columns = columns(EXPERIMENTS.rc);
  EXPERIMENTS.rlc.columns = columns(EXPERIMENTS.rlc);

  container.innerHTML = `
    <div class="page">
      <div class="lab-head">
        <div class="sim-head">
          <div class="segmented" data-role="experiments">
            ${Object.values(EXPERIMENTS)
              .map(
                (exp) =>
                  `<button data-experiment="${exp.id}" class="${state.experiment === exp.id ? 'active' : ''}">${exp.label}</button>`,
              )
              .join('')}
          </div>
          <div class="lab-meta">
            <span class="chip chip-violet">${icon('flask-conical')} BEE Laboratory Experiment 6</span>
            <span class="chip chip-live"><span class="dot"></span>Simulated observations</span>
          </div>
        </div>
      </div>

      <div class="lab-grid">
        <div class="lab-sheet card" data-role="sheet"></div>

        <div class="stack">
          <div class="card">
            <div class="card-head">
              <div>
                <div class="card-title">Experiment inputs</div>
                <div class="card-sub" data-role="param-sub"></div>
              </div>
            </div>
            <div class="controls" data-role="controls"></div>
            <div class="controls-actions">
              <button class="btn btn-primary" data-role="record">${icon('save')}Record reading</button>
              <button class="btn btn-ghost btn-sm" data-role="defaults">${icon('sparkles')}Defaults</button>
            </div>
          </div>

          <div class="card">
            <div class="card-head">
              <div class="card-title">Current calculated result</div>
            </div>
            <div data-role="errors"></div>
            <div class="result-grid" data-role="values"></div>
          </div>

          <div class="card">
            <div class="card-head">
              <div class="card-title">Observation actions</div>
            </div>
            <div class="lab-actions">
              <button class="btn btn-sm" data-role="csv">${icon('download')}Export CSV</button>
              <button class="btn btn-sm" data-role="print">${icon('printer')}Print / PDF</button>
              <button class="btn btn-sm btn-ghost" data-role="clear">${icon('trash-2')}Clear</button>
            </div>
            <p class="small muted" style="margin-top:10px">
              Observations are stored in this browser only. Print → “Save as PDF” produces a downloadable report.
            </p>
          </div>
        </div>
      </div>
    </div>`;

  refreshIcons();

  const $ = (role) => container.querySelector(`[data-role="${role}"]`);
  const sheet = $('sheet');
  const valuesHost = $('values');
  const errorsHost = $('errors');
  let result = null;

  const persist = debounce(() => saveValue('lab', state), 350);

  let controls = null;

  function mountLabControls() {
    if (controls) controls.destroy();
    controls = mountControls($('controls'), {
      keys: EXPERIMENTS[state.experiment].keys,
      values: state.params,
      onChange: (key, value) => {
        state.params[key] = value;
        update();
        persist();
      },
    });
  }

  function renderSheet() {
    const exp = EXPERIMENTS[state.experiment];
    const readings = state.readings[exp.id];
    const cols = exp.columns;

    sheet.innerHTML = `
      <div class="lab-block">
        <h4>Experiment</h4>
        <h3 style="font-size:16px">${exp.title}</h3>
        <p class="small muted" style="margin-top:4px">Basic Electrical Engineering · Unit II · Laboratory Experiment 6</p>
      </div>

      <div class="lab-block">
        <h4>Aim</h4>
        <p>${exp.aim}</p>
      </div>

      <div class="lab-block">
        <h4>Apparatus / components (all simulated)</h4>
        <ul>${exp.apparatus.map((item) => `<li>${item}</li>`).join('')}</ul>
      </div>

      <div class="lab-block">
        <h4>Theory</h4>
        <p>${exp.theory}</p>
      </div>

      <div class="lab-block">
        <h4>Formulas</h4>
        <code class="formula">${exp.formulas.join('\n')}</code>
      </div>

      <div class="lab-block">
        <h4>Circuit diagram</h4>
        <div class="diagram" data-role="diagram">${schematicSVG(exp.circuit, state.params)}</div>
      </div>

      <div class="lab-block">
        <h4>Observation table</h4>
        <div class="obs-toolbar">
          <span class="obs-count" data-role="count">${readings.length} observation${readings.length === 1 ? '' : 's'} recorded</span>
          <span class="obs-count">Values are computed, not measured</span>
        </div>
        <div class="table-wrap">
          ${
            readings.length
              ? `<table class="table">
                  <thead><tr>${cols.map((c) => `<th>${c.label}</th>`).join('')}</tr></thead>
                  <tbody>
                    ${readings
                      .map(
                        (row, index) => `
                      <tr>
                        ${cols
                          .map((col) => {
                            if (col.key === 'index') return `<td class="label">${index + 1}</td>`;
                            const value = row[col.key];
                            return `<td>${Number.isFinite(value) ? Number(value).toFixed(col.digits ?? 2) : '—'}</td>`;
                          })
                          .join('')}
                      </tr>`,
                      )
                      .join('')}
                  </tbody>
                </table>`
              : emptyState('No readings yet. Set the parameters and press “Record reading”.')
          }
        </div>
      </div>

      <div class="lab-block">
        <h4>Result</h4>
        <div class="result-strip">${
          result?.ok
            ? `<span><strong>Z</strong> = ${formatValue(result.Z, 2)} Ω · <strong>I</strong> = ${formatValue(
                result.I,
                3,
              )} A · <strong>φ</strong> = ${formatAngle(result.phiDeg)} · <strong>PF</strong> = ${formatPF(
                result.pf,
              )} (${result.pfLeadLag})</span>
               <span><strong>P</strong> = ${formatValue(result.P, 2)} W · <strong>Q</strong> = ${formatValue(
                 result.Q,
                 2,
               )} VAR · <strong>S</strong> = ${formatValue(result.S, 2)} VA</span>`
            : 'Enter valid parameters to obtain a result.'
        }</div>
      </div>

      <div class="lab-block">
        <h4>Conclusion</h4>
        <p>${exp.conclusion}</p>
      </div>`;
  }

  function renderValues() {
    if (!result?.ok) {
      valuesHost.innerHTML = '';
      errorsHost.innerHTML = errorBox(result?.errors || ['Invalid parameters.']);
      return;
    }
    errorsHost.innerHTML = '';
    valuesHost.innerHTML = [
      readout('Impedance <span class="sym">Z</span>', formatValue(result.Z, 2), 'Ω', 'hi'),
      readout('Current <span class="sym">I</span>', formatValue(result.I, 3), 'A'),
      readout('Phase angle <span class="sym">φ</span>', formatAngle(result.phiDeg), ''),
      readout('Power factor', formatPF(result.pf), ''),
      readout('Real power <span class="sym">P</span>', formatValue(result.P, 2), 'W'),
      readout('Reactive power <span class="sym">Q</span>', formatValue(result.Q, 2), 'VAR'),
      readout('Apparent power <span class="sym">S</span>', formatValue(result.S, 2), 'VA'),
      readout('Nature', result.nature.charAt(0).toUpperCase() + result.nature.slice(1), ''),
    ].join('');
  }

  function update() {
    const exp = EXPERIMENTS[state.experiment];
    const si = toSI(state.params);
    result = calculateSeries(exp.circuit, si);
    $('param-sub').textContent = `${exp.label} · parameters of the present experiment`;
    renderSheet();
    renderValues();
  }

  const onClick = (event) => {
    const expBtn = event.target.closest('[data-experiment]');
    if (expBtn) {
      const id = expBtn.getAttribute('data-experiment');
      if (id === state.experiment) return;
      state.experiment = id;
      container.querySelectorAll('[data-experiment]').forEach((btn) => {
        btn.classList.toggle('active', btn.getAttribute('data-experiment') === id);
      });
      mountLabControls();
      update();
      persist();
      return;
    }

    const role = event.target.closest('[data-role]')?.getAttribute('data-role');
    const exp = EXPERIMENTS[state.experiment];

    if (role === 'record') {
      if (!result?.ok) {
        toast('Cannot record an invalid result.', 'err');
        return;
      }
      const row = {
        ...state.params,
        XL: result.XL,
        XC: result.XC,
        Z: result.Z,
        I: result.I,
        phiDeg: result.phiDeg,
        pf: result.pf,
        P: result.P,
        Q: result.Q,
        S: result.S,
        at: new Date().toISOString(),
      };
      state.readings[exp.id] = [...state.readings[exp.id], row].slice(-20);
      saveValue('lab', state);
      update();
      toast('Observation recorded from the calculated values.', 'ok');
    }

    if (role === 'clear') {
      if (!state.readings[exp.id].length) {
        toast('The observation table is already empty.', 'info');
        return;
      }
      state.readings[exp.id] = [];
      saveValue('lab', state);
      update();
      toast('Observation table cleared.', 'ok');
    }

    if (role === 'csv') {
      if (!state.readings[exp.id].length) {
        toast('Record at least one reading before exporting.', 'err');
        return;
      }
      downloadExperimentCSV({ experiment: exp, readings: state.readings[exp.id] });
      toast('CSV export started.', 'ok');
    }

    if (role === 'print') {
      printExperimentReport({
        experiment: exp,
        readings: state.readings[exp.id],
        params: state.params,
        result,
      });
    }

    if (role === 'defaults') {
      state.params = { ...DEFAULT_PARAMS };
      controls.setValues(state.params);
      update();
      persist();
      toast('Default experiment parameters restored.', 'ok');
    }
  };

  container.addEventListener('click', onClick);
  mountLabControls();
  update();
  persist();

  return {
    destroy() {
      container.removeEventListener('click', onClick);
      if (controls) controls.destroy();
    },
  };
}

export const meta = {
  route: 'lab',
  title: 'Virtual Laboratory',
  subtitle: 'BEE Laboratory Experiment 6 — series RL, RC and RLC analysis',
};

export { EXPERIMENTS };
