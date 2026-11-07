/**
 * Parallel Circuit Simulator page — Parallel RL, RC and RLC.
 * Branch currents, admittance, total current, phase angle and power.
 */

import {
  calculateParallel,
  toSI,
  formatValue,
  formatPF,
  formatAngle,
  DEFAULT_PARAMS,
} from './calculations.js';
import { mountControls } from './input-controls.js';
import { schematicSVG } from './circuit-diagrams.js';
import { renderPlot, disposePlot, PALETTE } from './charts.js';
import { readout, natureBadge, errorBox, refreshIcons, toast, icon, debounce } from './ui.js';
import { powerTriangleSVG } from './power.js';
import { saveValue, loadValue } from './storage.js';

const TYPES = [
  { id: 'parallel-rl', label: 'Parallel RL' },
  { id: 'parallel-rc', label: 'Parallel RC' },
  { id: 'parallel-rlc', label: 'Parallel RLC' },
];

const CONTROLS = {
  'parallel-rl': ['R', 'L', 'V', 'f'],
  'parallel-rc': ['R', 'C', 'V', 'f'],
  'parallel-rlc': ['R', 'L', 'C', 'V', 'f'],
};

export function mount(container) {
  const saved = loadValue('parallel', null) || {};
  const state = {
    type: TYPES.some((t) => t.id === saved.type) ? saved.type : 'parallel-rlc',
    params: { ...DEFAULT_PARAMS, ...(saved.params || {}) },
  };

  container.innerHTML = `
    <div class="page">
      <div class="sim-head">
        <div class="segmented" data-role="types" role="tablist" aria-label="Circuit type">
          ${TYPES.map(
            (t) =>
              `<button role="tab" data-type="${t.id}" aria-selected="${state.type === t.id}" class="${
                state.type === t.id ? 'active' : ''
              }">${t.label}</button>`,
          ).join('')}
        </div>
        <div class="row">
          <span class="chip chip-violet">${icon('git-fork')} Parallel network</span>
          <button class="btn btn-ghost btn-sm" data-role="defaults">${icon('sparkles')}Defaults</button>
        </div>
      </div>

      <div class="sim-body">
        <div class="card">
          <div class="card-head">
            <div>
              <div class="card-title">Simulation parameters</div>
              <div class="card-sub">All branches share the same RMS supply voltage</div>
            </div>
          </div>
          <div class="controls" data-role="controls"></div>
          <div class="controls-actions">
            <button class="btn btn-primary" data-role="run">${icon('calculator')}Calculate</button>
          </div>
          <div class="callout" style="margin-top:14px">
            ${icon('info')}
            <span>Sign convention: positive Q means inductive behaviour, negative Q means capacitive behaviour.</span>
          </div>
        </div>

        <div class="stack">
          <div class="card">
            <div class="card-head">
              <div>
                <div class="card-title">Operating point</div>
                <div class="card-sub" data-role="result-sub"></div>
              </div>
              <div data-role="nature"></div>
            </div>
            <div data-role="errors"></div>
            <div class="result-grid" data-role="results"></div>
          </div>

          <div class="grid grid-2">
            <div class="card">
              <div class="card-head">
                <div class="card-title">Circuit diagram</div>
                <span class="card-sub">Branch values update live</span>
              </div>
              <div class="diagram" data-role="diagram"></div>
            </div>
            <div class="card">
              <div class="card-head">
                <div class="card-title">Power triangle</div>
                <span class="card-sub" data-role="power-sub"></span>
              </div>
              <div class="diagram" data-role="power"></div>
            </div>
          </div>

          <div class="card">
            <div class="card-head">
              <div>
                <div class="card-title">Branch current phasors</div>
                <div class="card-sub">Magnitudes in RMS amperes</div>
              </div>
            </div>
            <div class="plot short" data-role="currents"></div>
          </div>
        </div>
      </div>
    </div>`;

  refreshIcons();

  const $ = (role) => container.querySelector(`[data-role="${role}"]`);
  const resultsHost = $('results');
  const errorsHost = $('errors');
  const diagramHost = $('diagram');
  const powerHost = $('power');
  const natureHost = $('nature');
  const currentsPlot = $('currents');
  let result = null;

  const persist = debounce(() => saveValue('parallel', state), 400);

  const handleChange = (key, value) => {
    state.params[key] = value;
    update();
    persist();
  };

  let controls = mountControls($('controls'), {
    keys: CONTROLS[state.type],
    values: state.params,
    onChange: handleChange,
  });

  function renderReadouts(res) {
    /* every branch current is reported separately — no "reactive" catch-all */
    const branches = [readout('Resistive branch I<sub>R</sub>', formatValue(res.IR, 3), 'A')];
    if (state.type !== 'parallel-rc') branches.push(readout('Inductive branch I<sub>L</sub>', formatValue(res.IL, 3), 'A'));
    if (state.type !== 'parallel-rl') branches.push(readout('Capacitive branch I<sub>C</sub>', formatValue(res.IC, 3), 'A'));

    const common = [
      readout('Total current <span class="sym">I</span>', formatValue(res.I, 3), 'A', 'hi'),
      readout('Impedance <span class="sym">Z</span>', formatValue(res.Z, 2), 'Ω'),
      readout('Admittance <span class="sym">Y</span>', formatValue(res.Y, 5), 'S'),
      readout('Phase angle <span class="sym">φ</span>', formatAngle(res.phiDeg), ''),
      readout('Power factor', formatPF(res.pf), ''),
      readout('Real power <span class="sym">P</span>', formatValue(res.P, 2), 'W'),
      readout('Reactive power <span class="sym">Q</span>', formatValue(res.Q, 2), 'VAR'),
      readout('Apparent power <span class="sym">S</span>', formatValue(res.S, 2), 'VA'),
      readout('X<sub>L</sub> / X<sub>C</sub>', `${formatValue(res.XL, 1)} / ${formatValue(res.XC, 1)}`, 'Ω'),
    ];

    resultsHost.innerHTML = [...common, ...branches].join('');
    natureHost.innerHTML = natureBadge(res.nature);
    $('result-sub').textContent = `${res.phaseRelation} · Y = ${formatValue(res.Y, 5)} S`;
    $('power-sub').textContent = res.Q >= 0 ? 'Inductive (Q > 0)' : res.Q < 0 ? 'Capacitive (Q < 0)' : 'Unity';
  }

  function renderCurrents(res) {
    const labels = ['I_R', 'I_L', 'I_C', 'I total'];
    const values = [res.IR, res.IL, res.IC, res.I];
    renderPlot(
      currentsPlot,
      [
        {
          x: labels,
          y: values,
          type: 'bar',
          name: 'RMS current',
          marker: {
            color: [PALETTE.cyan, PALETTE.amber, PALETTE.violet, PALETTE.blue],
            line: { color: 'rgba(255,255,255,.6)', width: 1 },
          },
          text: values.map((v) => `${formatValue(v, 3)} A`),
          textposition: 'outside',
          textfont: { size: 10, color: '#3a4a41' },
          hovertemplate: '%{x}: %{y:.4~f} A<extra></extra>',
        },
      ],
      {
        margin: { l: 56, r: 20, t: 18, b: 40 },
        xaxis: { title: { text: 'branch' }, tickfont: { size: 11 } },
        yaxis: { title: { text: 'current (A)' } },
        showlegend: false,
        bargap: 0.55,
      },
    );
  }

  function update() {
    const si = toSI(state.params);
    result = calculateParallel(state.type, si);
    diagramHost.innerHTML = schematicSVG(state.type, state.params);

    if (!result.ok) {
      errorsHost.innerHTML = errorBox(result.errors);
      resultsHost.innerHTML = '';
      natureHost.innerHTML = natureBadge('invalid');
      powerHost.innerHTML = '<div class="empty-state">No valid operating point.</div>';
      disposePlot(currentsPlot);
      currentsPlot.innerHTML = '';
      return;
    }

    errorsHost.innerHTML = '';
    renderReadouts(result);
    powerHost.innerHTML = powerTriangleSVG(result);
    renderCurrents(result);
  }

  const onClick = (event) => {
    const typeBtn = event.target.closest('[data-type]');
    if (typeBtn) {
      const nextType = typeBtn.getAttribute('data-type');
      if (nextType === state.type) return;
      state.type = nextType;
      container.querySelectorAll('[data-role="types"] button').forEach((btn) => {
        const active = btn.getAttribute('data-type') === nextType;
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-selected', String(active));
      });
      controls.destroy();
      controls = mountControls($('controls'), {
        keys: CONTROLS[state.type],
        values: state.params,
        onChange: handleChange,
      });
      update();
      persist();
      return;
    }

    const role = event.target.closest('[data-role]')?.getAttribute('data-role');
    if (role === 'defaults') {
      state.params = { ...DEFAULT_PARAMS };
      controls.setValues(state.params);
      update();
      persist();
      toast('Default parallel-circuit parameters restored.', 'ok');
    }
    if (role === 'run') {
      update();
      toast(
        result?.ok
          ? `Recomputed: I = ${formatValue(result.I, 3)} A, Z = ${formatValue(result.Z, 2)} Ω.`
          : 'Some inputs are not valid — check the highlighted values.',
        result?.ok ? 'ok' : 'err',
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
      disposePlot(currentsPlot);
    },
  };
}

export const meta = {
  route: 'parallel',
  title: 'Parallel Circuit Simulator',
  subtitle: 'Parallel RL, RC and RLC analysis with branch currents and admittance',
};
