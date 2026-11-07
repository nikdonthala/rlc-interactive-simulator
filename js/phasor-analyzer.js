/**
 * Phasor & Power Analyzer page — phasor diagram, power triangle and the
 * real / reactive / apparent power breakdown of a series RLC circuit.
 */

import {
  calculatePhasors,
  toSI,
  formatValue,
  formatPF,
  formatAngle,
  DEFAULT_PARAMS,
} from './calculations.js';
import { mountControls } from './input-controls.js';
import { phasorDiagramSVG } from './phasor.js';
import { powerTriangleSVG } from './power.js';
import { schematicSVG } from './circuit-diagrams.js';
import { readout, natureBadge, errorBox, refreshIcons, toast, icon, debounce } from './ui.js';
import { saveValue, loadValue } from './storage.js';

export function mount(container) {
  const saved = loadValue('phasor', null) || {};
  const state = { params: { ...DEFAULT_PARAMS, ...(saved.params || {}) } };

  container.innerHTML = `
    <div class="page">
      <div class="sim-head">
        <div class="row">
          <span class="chip chip-cyan">${icon('compass')} Phasor &amp; power analysis</span>
          <span class="chip">${icon('info')} Series RLC network</span>
        </div>
        <button class="btn btn-ghost btn-sm" data-role="defaults">${icon('sparkles')}Defaults</button>
      </div>

      <div class="sim-body">
        <div class="card">
          <div class="card-head">
            <div>
              <div class="card-title">Circuit parameters</div>
              <div class="card-sub">V is taken as the reference phasor for power calculations</div>
            </div>
          </div>
          <div class="controls" data-role="controls"></div>
          <div class="controls-actions">
            <button class="btn btn-primary" data-role="run">${icon('calculator')}Analyse</button>
          </div>
          <div class="formula" style="margin-top:14px">V<sub>R</sub> = IR    V<sub>L</sub> = IX<sub>L</sub>    V<sub>C</sub> = IX<sub>C</sub>
V = √(V<sub>R</sub>² + (V<sub>L</sub> − V<sub>C</sub>)²)
P = VI cosφ    Q = VI sinφ    S = VI</div>
        </div>

        <div class="stack">
          <div class="card">
            <div class="card-head">
              <div>
                <div class="card-title">Operating point</div>
                <div class="card-sub" data-role="sub"></div>
              </div>
              <div data-role="nature"></div>
            </div>
            <div data-role="errors"></div>
            <div class="result-grid" data-role="results"></div>
          </div>

          <div class="grid grid-2">
            <div class="card">
              <div class="card-head">
                <div>
                  <div class="card-title">Phasor diagram</div>
                  <div class="card-sub">Current-reference frame · 90° between V<sub>L</sub> and V<sub>C</sub></div>
                </div>
              </div>
              <div class="diagram" data-role="phasor"></div>
            </div>
            <div class="card">
              <div class="card-head">
                <div>
                  <div class="card-title">Power triangle</div>
                  <div class="card-sub" data-role="power-sub"></div>
                </div>
              </div>
              <div class="diagram" data-role="power"></div>
            </div>
          </div>

          <div class="grid grid-2">
            <div class="card">
              <div class="card-head"><div class="card-title">Phasor table</div></div>
              <div class="table-wrap">
                <table class="table">
                  <thead>
                    <tr><th>Quantity</th><th>Magnitude</th><th>Angle</th></tr>
                  </thead>
                  <tbody data-role="phasor-table"></tbody>
                </table>
              </div>
            </div>
            <div class="card">
              <div class="card-head">
                <div class="card-title">Circuit diagram</div>
                <span class="card-sub">Series RLC</span>
              </div>
              <div class="diagram" data-role="diagram"></div>
            </div>
          </div>
        </div>
      </div>
    </div>`;

  refreshIcons();

  const $ = (role) => container.querySelector(`[data-role="${role}"]`);
  const resultsHost = $('results');
  const errorsHost = $('errors');
  const phasorHost = $('phasor');
  const powerHost = $('power');
  const tableHost = $('phasor-table');
  const natureHost = $('nature');
  let last = null;

  const persist = debounce(() => saveValue('phasor', state), 400);

  const controls = mountControls($('controls'), {
    keys: ['R', 'L', 'C', 'V', 'f'],
    values: state.params,
    onChange: (key, value) => {
      state.params[key] = value;
      update();
      persist();
    },
  });

  function update() {
    const si = toSI(state.params);
    const res = calculatePhasors(si);
    $('diagram').innerHTML = schematicSVG('series-rlc', state.params);

    if (!res.ok) {
      errorsHost.innerHTML = errorBox(res.errors);
      resultsHost.innerHTML = '';
      tableHost.innerHTML = '';
      phasorHost.innerHTML = '<div class="empty-state">No valid operating point.</div>';
      powerHost.innerHTML = '<div class="empty-state">No valid operating point.</div>';
      natureHost.innerHTML = natureBadge('invalid');
      return;
    }

    last = res;
    errorsHost.innerHTML = '';
    natureHost.innerHTML = natureBadge(res.nature);
    $('sub').textContent = `${res.phaseRelation} PF ${formatPF(res.pf)} (${res.pfLeadLag})`;
    $('power-sub').textContent = `Q ${res.Q >= 0 ? 'delivered to the inductor' : 'delivered to the capacitor'}`;

    resultsHost.innerHTML = [
      readout('Supply voltage <span class="sym">V</span>', formatValue(res.V, 1), 'V'),
      readout('Current <span class="sym">I</span>', formatValue(res.I, 3), 'A'),
      readout('Phase angle <span class="sym">φ</span>', formatAngle(res.phiDeg), ''),
      readout('Power factor', formatPF(res.pf), ''),
      readout('Real power <span class="sym">P</span>', formatValue(res.P, 2), 'W', 'hi'),
      readout('Reactive power <span class="sym">Q</span>', formatValue(res.Q, 2), 'VAR'),
      readout('Apparent power <span class="sym">S</span>', formatValue(res.S, 2), 'VA'),
      readout('Check S² = P² + Q²', formatValue(Math.sqrt(res.P * res.P + res.Q * res.Q), 2), 'VA'),
    ].join('');

    phasorHost.innerHTML = phasorDiagramSVG(res);
    powerHost.innerHTML = powerTriangleSVG(res);

    const rows = [
      { label: 'V<sub>R</sub>', magnitude: `${formatValue(res.VR, 2)} V`, angle: '0.00°' },
      { label: 'V<sub>L</sub>', magnitude: `${formatValue(res.VL, 2)} V`, angle: '90.00°' },
      { label: 'V<sub>C</sub>', magnitude: `${formatValue(res.VC, 2)} V`, angle: '−90.00°' },
      { label: 'I', magnitude: `${formatValue(res.I, 3)} A`, angle: `−${formatValue(Math.abs(res.phiDeg), 2)}°` },
      { label: 'V (supply)', magnitude: `${formatValue(res.V, 2)} V`, angle: '0.00°' },
    ];
    tableHost.innerHTML = rows
      .map((r) => `<tr><td class="label">${r.label}</td><td>${r.magnitude}</td><td>${r.angle}</td></tr>`)
      .join('');
  }

  const onClick = (event) => {
    const role = event.target.closest('[data-role]')?.getAttribute('data-role');
    if (role === 'defaults') {
      state.params = { ...DEFAULT_PARAMS };
      controls.setValues(state.params);
      update();
      persist();
      toast('Default parameters restored.', 'ok');
    }
    if (role === 'run' && last) {
      update();
      toast(
        `P = ${formatValue(last.P, 2)} W, Q = ${formatValue(last.Q, 2)} VAR, S = ${formatValue(last.S, 2)} VA.`,
        'ok',
      );
    }
  };

  container.addEventListener('click', onClick);
  update();
  persist();

  return {
    destroy() {
      container.removeEventListener('click', onClick);
      controls.destroy();
    },
  };
}

export const meta = {
  route: 'phasor',
  title: 'Phasor & Power Analyzer',
  subtitle: 'Phasor diagram, power triangle and real / reactive / apparent power',
};
