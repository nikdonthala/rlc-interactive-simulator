/**
 * Resonance Analyzer — series RLC resonance, quality factor, bandwidth and
 * the frequency-response graphs (I, Z, XL and XC versus frequency).
 */

import {
  calculateResonance,
  frequencySweep,
  toSI,
  formatValue,
  DEFAULT_PARAMS,
  PARAM_LIMITS,
} from './calculations.js';
import { mountControls } from './input-controls.js';
import { renderPlot, lineTrace, PALETTE, disposePlot } from './charts.js';
import { readout, errorBox, refreshIcons, toast, icon, debounce } from './ui.js';
import { saveValue, loadValue } from './storage.js';

export function mount(container) {
  const saved = loadValue('resonance', null) || {};
  const state = { params: { ...DEFAULT_PARAMS, ...(saved.params || {}) } };

  container.innerHTML = `
    <div class="page">
      <div class="callout">
        ${icon('lightbulb')}
        <span>
          <strong>Series resonance</strong> occurs when X<sub>L</sub> = X<sub>C</sub>. The impedance falls to its minimum value
          Z = R, the current peaks and the circuit behaves as purely resistive (φ = 0°, PF = 1).
        </span>
      </div>

      <div class="sim-body">
        <div class="card">
          <div class="card-head">
            <div>
              <div class="card-title">Resonance parameters</div>
              <div class="card-sub">Change R, L or C and watch the response move</div>
            </div>
          </div>
          <div class="controls" data-role="controls"></div>
          <div class="controls-actions">
            <button class="btn btn-primary" data-role="run">${icon('calculator')}Recalculate</button>
            <button class="btn btn-ghost btn-sm" data-role="defaults">${icon('sparkles')}Defaults</button>
          </div>
          <div class="formula" style="margin-top:14px">f<sub>r</sub> = 1 / (2π√(LC))
Q<sub>f</sub> = (1/R)√(L/C)
BW = f<sub>2</sub> − f<sub>1</sub> = R / (2πL)</div>
        </div>

        <div class="stack">
          <div class="card">
            <div class="card-head">
              <div>
                <div class="card-title">Resonance summary</div>
                <div class="card-sub" data-role="summary"></div>
              </div>
              <span class="chip chip-warn" data-role="q-chip"></span>
            </div>
            <div data-role="errors"></div>
            <div class="result-grid" data-role="results"></div>
          </div>

          <div class="card">
            <div class="card-head">
              <div>
                <div class="card-title">Current versus frequency</div>
                <div class="card-sub">Peak current occurs exactly at the resonant frequency</div>
              </div>
            </div>
            <div class="plot tall" data-role="chart-current"></div>
          </div>

          <div class="card">
            <div class="card-head">
              <div>
                <div class="card-title">Impedance and reactance versus frequency</div>
                <div class="card-sub">At resonance X<sub>L</sub> and X<sub>C</sub> cross and Z = R</div>
              </div>
              <div class="legend-inline">
                <span><i style="background:${PALETTE.blue}"></i>Z</span>
                <span><i style="background:${PALETTE.amber}"></i>X<sub>L</sub></span>
                <span><i style="background:${PALETTE.violet}"></i>X<sub>C</sub></span>
              </div>
            </div>
            <div class="plot tall" data-role="chart-impedance"></div>
          </div>
        </div>
      </div>
    </div>`;

  refreshIcons();

  const $ = (role) => container.querySelector(`[data-role="${role}"]`);
  const currentPlot = $('chart-current');
  const impedancePlot = $('chart-impedance');
  let last = null;

  const persist = debounce(() => saveValue('resonance', state), 400);

  const handleChange = (key, value) => {
    state.params[key] = value;
    update();
    persist();
  };

  const controls = mountControls($('controls'), {
    keys: ['R', 'L', 'C', 'V'],
    values: state.params,
    onChange: handleChange,
  });

  const resonanceShapes = (fr) => [
    {
      type: 'line',
      x0: fr,
      x1: fr,
      y0: 0,
      y1: 1,
      yref: 'paper',
      line: { color: 'rgba(251,191,36,.85)', width: 1.4, dash: 'dot' },
    },
    {
      type: 'rect',
      x0: last?.fLow ?? fr,
      x1: last?.fHigh ?? fr,
      y0: 0,
      y1: 1,
      yref: 'paper',
      fillcolor: 'rgba(53,217,255,.045)',
      line: { width: 0 },
      layer: 'below',
    },
  ];

  const resonanceAnnotations = (fr) => [
    {
      x: fr,
      y: 1,
      yref: 'paper',
      text: `f<sub>r</sub> = ${formatValue(fr, 2)} Hz`,
      showarrow: false,
      yanchor: 'bottom',
      font: { size: 10, color: '#FBBF24' },
    },
  ];

  function update() {
    const si = toSI(state.params);
    const res = calculateResonance(si);

    if (!res.ok) {
      $('errors').innerHTML = errorBox(res.errors);
      $('results').innerHTML = '';
      $('summary').textContent = 'Invalid parameters.';
      disposePlot(currentPlot);
      disposePlot(impedancePlot);
      currentPlot.innerHTML = '';
      impedancePlot.innerHTML = '';
      return;
    }

    last = res;
    $('errors').innerHTML = '';
    $('summary').textContent = `Resonant frequency ${formatValue(res.fr, 2)} Hz · bandwidth ${formatValue(
      res.BW,
      2,
    )} Hz · quality factor ${formatValue(res.Qf, 3)}`;
    $('q-chip').textContent = res.Qf >= 10 ? 'High-Q circuit' : res.Qf >= 1 ? 'Medium-Q circuit' : 'Low-Q circuit';

    $('results').innerHTML = [
      readout('Resonant frequency <span class="sym">f<sub>r</sub></span>', formatValue(res.fr, 2), 'Hz', 'hi'),
      readout('Quality factor <span class="sym">Q<sub>f</sub></span>', formatValue(res.Qf, 3), ''),
      readout('Bandwidth <span class="sym">BW</span>', formatValue(res.BW, 2), 'Hz'),
      readout('Lower cut-off <span class="sym">f<sub>1</sub></span>', formatValue(res.fLow, 2), 'Hz'),
      readout('Upper cut-off <span class="sym">f<sub>2</sub></span>', formatValue(res.fHigh, 2), 'Hz'),
      readout('Minimum impedance', formatValue(res.Zmin, 2), 'Ω'),
      readout('Maximum current', formatValue(res.Imax, 3), 'A'),
      readout('V<sub>L</sub> = V<sub>C</sub> at f<sub>r</sub>', formatValue(res.VCr, 1), 'V'),
    ].join('');

    const sweep = frequencySweep(si, { points: 420 });
    if (!sweep.ok) return;

    renderPlot(
      currentPlot,
      [
        lineTrace(sweep.f, sweep.I, {
          name: 'I (A)',
          color: PALETTE.cyan,
          width: 2.4,
          fill: 'tozeroy',
          hovertemplate: '%{x:.1f} Hz → %{y:.3f} A<extra></extra>',
        }),
        {
          x: [res.fr],
          y: [res.Imax],
          type: 'scatter',
          mode: 'markers',
          name: 'resonance',
          marker: { color: PALETTE.amber, size: 10, line: { color: '#0B1324', width: 2 } },
          hovertemplate: 'f<sub>r</sub> = %{x:.2f} Hz<br>I<sub>max</sub> = %{y:.3f} A<extra></extra>',
        },
      ],
      {
        margin: { l: 60, r: 20, t: 24, b: 48 },
        xaxis: { title: { text: 'frequency (Hz)' }, gridcolor: 'rgba(154,169,194,.12)' },
        yaxis: { title: { text: 'current (A)' }, gridcolor: 'rgba(154,169,194,.12)' },
        shapes: resonanceShapes(res.fr),
        annotations: resonanceAnnotations(res.fr),
        showlegend: false,
      },
    );

    renderPlot(
      impedancePlot,
      [
        lineTrace(sweep.f, sweep.Z, { name: 'Z (Ω)', color: PALETTE.blue, width: 2.4 }),
        lineTrace(sweep.f, sweep.XL, { name: 'X_L (Ω)', color: PALETTE.amber, width: 1.8, dash: 'dot' }),
        lineTrace(sweep.f, sweep.XC, { name: 'X_C (Ω)', color: PALETTE.violet, width: 1.8, dash: 'dot' }),
      ],
      {
        margin: { l: 60, r: 20, t: 24, b: 48 },
        xaxis: { title: { text: 'frequency (Hz)' }, gridcolor: 'rgba(154,169,194,.12)' },
        yaxis: { title: { text: 'reactance / impedance (Ω)' }, gridcolor: 'rgba(154,169,194,.12)' },
        shapes: [
          {
            type: 'line',
            x0: res.fr,
            x1: res.fr,
            y0: 0,
            y1: 1,
            yref: 'paper',
            line: { color: 'rgba(251,191,36,.6)', width: 1, dash: 'dot' },
          },
        ],
        showlegend: true,
      },
    );
  }

  const onClick = (event) => {
    const role = event.target.closest('[data-role]')?.getAttribute('data-role');
    if (role === 'defaults') {
      state.params = { ...DEFAULT_PARAMS };
      controls.setValues(state.params);
      update();
      persist();
      toast('Default resonance parameters restored.', 'ok');
    }
    if (role === 'run') {
      update();
      if (last) toast(`f_r = ${formatValue(last.fr, 2)} Hz, Q_f = ${formatValue(last.Qf, 3)}.`, 'ok');
    }
  };

  container.addEventListener('click', onClick);
  update();
  persist();

  return {
    destroy() {
      container.removeEventListener('click', onClick);
      controls.destroy();
      disposePlot(currentPlot);
      disposePlot(impedancePlot);
    },
  };
}

export const meta = {
  route: 'resonance',
  title: 'Resonance Analyzer',
  subtitle: 'Resonant frequency, quality factor, bandwidth and frequency response',
};

export { PARAM_LIMITS };
