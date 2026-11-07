/**
 * Series Circuit Simulator page — Series RL, RC and RLC.
 * This is the core module: parameters drive calculations, the schematic,
 * the 3D scene and the waveform chart in real time.
 */

import {
  calculateSeries,
  toSI,
  formatValue,
  formatPF,
  formatAngle,
  DEFAULT_PARAMS,
  PARAM_LIMITS,
} from './calculations.js';
import { mountControls } from './input-controls.js';
import { schematicSVG } from './circuit-diagrams.js';
import { createCircuitScene } from './three-scene.js';
import { renderPlot, lineTrace, PALETTE, disposePlot } from './charts.js';
import { readout, natureBadge, errorBox, refreshIcons, toast, icon, debounce } from './ui.js';
import { powerTriangleSVG } from './power.js';
import { saveValue, loadValue } from './storage.js';

const TYPES = [
  { id: 'series-rl', label: 'Series RL' },
  { id: 'series-rc', label: 'Series RC' },
  { id: 'series-rlc', label: 'Series RLC' },
];

const CONTROLS = {
  'series-rl': ['R', 'L', 'V', 'f'],
  'series-rc': ['R', 'C', 'V', 'f'],
  'series-rlc': ['R', 'L', 'C', 'V', 'f'],
};

export function mount(container, ctx = {}) {
  const saved = loadValue('series', null) || {};
  const state = {
    type: TYPES.some((t) => t.id === saved.type) ? saved.type : 'series-rlc',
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
          <span class="chip chip-cyan">${icon('activity')} Live calculation</span>
          <button class="btn btn-ghost btn-sm" data-role="reset" title="Reset to the values you started with">
            ${icon('rotate-ccw')}Reset
          </button>
          <button class="btn btn-ghost btn-sm" data-role="defaults">${icon('sparkles')}Defaults</button>
        </div>
      </div>

      <div class="sim-body">
        <div class="stack">
          <div class="card">
            <div class="card-head">
              <div>
                <div class="card-title">Simulation parameters</div>
                <div class="card-sub" data-role="param-note">RMS supply · series circuit</div>
              </div>
            </div>
            <div class="controls" data-role="controls"></div>
            <div class="controls-actions">
              <button class="btn btn-primary" data-role="run">${icon('calculator')}Calculate</button>
              <button class="btn" data-role="anim">${icon('pause')}<span>Pause 3D</span></button>
            </div>
            <div class="callout" style="margin-top:14px">
              ${icon('info')}
              <span>Every value is calculated from circuit theory — nothing here is measured from physical hardware.</span>
            </div>
          </div>

          <div class="card">
            <div class="card-head">
              <div class="card-title">Power triangle</div>
            </div>
            <div class="diagram" data-role="power"></div>
          </div>
        </div>

        <div class="stack">
          <div class="card">
            <div class="card-head">
              <div>
                <div class="card-title">Operating point</div>
                <div class="card-sub" data-role="result-sub">Series RLC — steady state AC analysis</div>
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
                <span class="card-sub">Values update live</span>
              </div>
              <div class="diagram" data-role="diagram"></div>
            </div>
            <div class="card">
              <div class="card-head">
                <div class="card-title">3D series RLC view</div>
                <span class="card-sub">Drag to rotate · scroll to zoom</span>
              </div>
              <div class="three-wrap">
                <div class="three-toolbar">
                  <button class="icon-btn" data-role="three-play" aria-label="Play animation">${icon('play')}</button>
                  <button class="icon-btn active" data-role="three-pause" aria-label="Pause animation">${icon('pause')}</button>
                  <button class="icon-btn" data-role="three-reset" aria-label="Reset animation">${icon('rotate-ccw')}</button>
                </div>
                <div data-role="canvas" style="height:100%"></div>
              </div>
            </div>
          </div>

          <div class="card">
            <div class="card-head">
              <div>
                <div class="card-title">Supply voltage and current waveforms</div>
                <div class="card-sub" data-role="wave-sub">v(t) = Vm sin(ωt) · i(t) = Im sin(ωt − φ)</div>
              </div>
              <div class="legend-inline">
                <span><i style="background:${PALETTE.cyan}"></i>v(t)</span>
                <span><i style="background:${PALETTE.amber}"></i>i(t)</span>
              </div>
            </div>
            <div class="plot" data-role="waveform"></div>
          </div>
        </div>
      </div>
    </div>`;

  refreshIcons();

  const $ = (role) => container.querySelector(`[data-role="${role}"]`);
  const controlsHost = $('controls');
  const resultsHost = $('results');
  const errorsHost = $('errors');
  const diagramHost = $('diagram');
  const powerHost = $('power');
  const wavePlot = $('waveform');
  const natureHost = $('nature');
  const canvasHost = $('canvas');
  const animBtn = $('anim');

  let scene = null;
  let result = null;
  let playing = true;

  const persist = debounce(() => saveValue('series', state), 400);

  const controls = mountControls(controlsHost, {
    keys: CONTROLS[state.type],
    values: state.params,
    onChange: (key, value) => {
      state.params[key] = value;
      update();
      persist();
    },
  });

  /* ------------------------------------------------------------ rendering -- */

  function renderReadouts(res) {
    const common = [
      readout('Impedance <span class="sym">Z</span>', formatValue(res.Z, 2), 'Ω', 'hi'),
      readout('Current <span class="sym">I</span>', formatValue(res.I, 3), 'A'),
      readout('Phase angle <span class="sym">φ</span>', formatAngle(res.phiDeg), ''),
      readout('Power factor', formatPF(res.pf), ''),
      readout('Real power <span class="sym">P</span>', formatValue(res.P, 2), 'W'),
      readout('Reactive power <span class="sym">Q</span>', formatValue(res.Q, 2), 'VAR'),
      readout('Apparent power <span class="sym">S</span>', formatValue(res.S, 2), 'VA'),
      readout('V<sub>R</sub>', formatValue(res.VR, 2), 'V'),
    ];

    let extra = [];
    if (state.type === 'series-rl') {
      extra = [
        readout('Inductive reactance <span class="sym">X<sub>L</sub></span>', formatValue(res.XL, 2), 'Ω'),
        readout('V<sub>L</sub>', formatValue(res.VL, 2), 'V'),
      ];
    } else if (state.type === 'series-rc') {
      extra = [
        readout('Capacitive reactance <span class="sym">X<sub>C</sub></span>', formatValue(res.XC, 2), 'Ω'),
        readout('V<sub>C</sub>', formatValue(res.VC, 2), 'V'),
      ];
    } else {
      extra = [
        readout('Inductive reactance <span class="sym">X<sub>L</sub></span>', formatValue(res.XL, 2), 'Ω'),
        readout('Capacitive reactance <span class="sym">X<sub>C</sub></span>', formatValue(res.XC, 2), 'Ω'),
        readout('Net reactance <span class="sym">X</span>', formatValue(res.XL - res.XC, 2), 'Ω'),
        readout('V<sub>L</sub> / V<sub>C</sub>', `${formatValue(res.VL, 1)} / ${formatValue(res.VC, 1)}`, 'V'),
      ];
    }

    resultsHost.innerHTML = [...common, ...extra].join('');
    natureHost.innerHTML = natureBadge(res.nature);
    $('result-sub').textContent = `${res.phaseRelation} ω = ${formatValue(res.omega, 2)} rad/s`;
    $('wave-sub').textContent = `v(t) = ${formatValue(res.V * Math.SQRT2, 1)} sin(ωt) V · i(t) = ${formatValue(
      res.I * Math.SQRT2,
      2,
    )} sin(ωt − ${res.phiDeg.toFixed(2)}°) A`;
  }

  function renderWaveform(res) {
    const omega = res.omega;
    const period = (2 * Math.PI) / omega;
    const totalMs = period * 2 * 1000;
    const samples = 260;
    const t = [];
    const v = [];
    const i = [];
    for (let k = 0; k <= samples; k += 1) {
      const seconds = (totalMs / 1000) * (k / samples);
      t.push((seconds * 1000).toFixed(2) === '0' ? 0 : seconds * 1000);
      v.push(res.V * Math.SQRT2 * Math.sin(omega * seconds));
      i.push(res.I * Math.SQRT2 * Math.sin(omega * seconds - res.phiRad));
    }

    renderPlot(
      wavePlot,
      [
        lineTrace(t, v, { name: 'v(t) V', color: PALETTE.primary, width: 2.2 }),
        {
          ...lineTrace(t, i, { name: 'i(t) A', color: PALETTE.accent, width: 2, dash: 'dash' }),
          yaxis: 'y2',
        },
      ],
      {
        margin: { l: 56, r: 56, t: 10, b: 44 },
        xaxis: { title: { text: 'time (ms)' }, gridcolor: 'rgba(38,53,46,.12)' },
        yaxis: { title: { text: 'voltage (V)' }, gridcolor: 'rgba(38,53,46,.12)' },
        yaxis2: {
          title: { text: 'current (A)' },
          overlaying: 'y',
          side: 'right',
          showgrid: false,
          zeroline: false,
          color: PALETTE.accent,
        },
        showlegend: true,
      },
    );
  }

  function renderError(res) {
    errorsHost.innerHTML = errorBox(res.errors);
    resultsHost.innerHTML = '';
    natureHost.innerHTML = natureBadge('invalid');
    diagramHost.innerHTML = schematicSVG(state.type, state.params);
    powerHost.innerHTML = '<div class="empty-state">No valid operating point.</div>';
    disposePlot(wavePlot);
    wavePlot.innerHTML = '';
    if (scene) scene.updateCircuitVisuals(toSI(state.params));
  }

  function update() {
    const si = toSI(state.params);
    result = calculateSeries(state.type, si);

    $('param-note').textContent =
      state.type === 'series-rlc'
        ? 'Series R-L-C · RMS supply'
        : state.type === 'series-rl'
          ? 'Series R-L · RMS supply'
          : 'Series R-C · RMS supply';

    diagramHost.innerHTML = schematicSVG(state.type, state.params);

    if (!result.ok) {
      renderError(result);
      return;
    }

    errorsHost.innerHTML = '';
    renderReadouts(result);
    powerHost.innerHTML = powerTriangleSVG(result);
    renderWaveform(result);

    if (scene) {
      scene.updateCircuitVisuals({
        resistance: si.R,
        inductance: si.L,
        capacitance: si.C,
        frequency: si.f,
      });
    }
  }

  /* -------------------------------------------------------------- 3D view -- */

  scene = createCircuitScene(canvasHost, { compact: false });
  if (scene && scene.isSupported === false) {
    animBtn.disabled = true;
  }

  /* ------------------------------------------------------------- handlers -- */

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
      const nextControls = mountControls(controlsHost, {
        keys: CONTROLS[state.type],
        values: state.params,
        onChange: (key, value) => {
          state.params[key] = value;
          update();
          persist();
        },
      });
      Object.assign(controls, nextControls);
      update();
      persist();
      return;
    }

    const role = event.target.closest('[data-role]')?.getAttribute('data-role');
    if (role === 'reset') {
      const initial = loadValue('series:initial', null) || DEFAULT_PARAMS;
      state.params = { ...DEFAULT_PARAMS, ...initial };
      controls.setValues(state.params);
      update();
      persist();
      toast('Simulation reset to the starting values.', 'ok');
    }
    if (role === 'defaults') {
      state.params = { ...DEFAULT_PARAMS };
      controls.setValues(state.params);
      update();
      persist();
      toast('Default laboratory parameters restored.', 'ok');
    }
    if (role === 'run') {
      update();
      toast(
        result?.ok
          ? `Recomputed: Z = ${formatValue(result.Z, 2)} Ω, I = ${formatValue(result.I, 3)} A.`
          : 'Some inputs are not valid — check the highlighted values.',
        result?.ok ? 'ok' : 'err',
      );
    }
    if (role === 'anim') {
      playing = !playing;
      if (scene) playing ? scene.startCircuitAnimation() : scene.stopCircuitAnimation();
      animBtn.innerHTML = `${icon(playing ? 'pause' : 'play')}<span>${playing ? 'Pause' : 'Play'} 3D</span>`;
      refreshIcons();
    }
    if (role === 'three-play' || role === 'three-pause' || role === 'three-reset') {
      const playBtn = $('three-play');
      const pauseBtn = $('three-pause');
      if (!scene || scene.isSupported === false) return;
      if (role === 'three-play') {
        scene.startCircuitAnimation();
        playBtn.classList.add('active');
        pauseBtn.classList.remove('active');
      } else if (role === 'three-pause') {
        scene.stopCircuitAnimation();
        pauseBtn.classList.add('active');
        playBtn.classList.remove('active');
      } else {
        scene.resetCircuitAnimation();
        toast('Animation reset to t = 0.', 'ok');
      }
    }
  };

  container.addEventListener('click', onClick);

  /* --------------------------------------------------------------- boot up -- */

  saveValue('series:initial', { ...state.params });
  update();
  persist();

  return {
    destroy() {
      container.removeEventListener('click', onClick);
      controls.destroy();
      disposePlot(wavePlot);
      if (scene) scene.dispose();
      scene = null;
      if (ctx && typeof ctx.onCleanup === 'function') ctx.onCleanup();
    },
  };
}

export const meta = {
  route: 'series',
  title: 'Series Circuit Simulator',
  subtitle: 'Series RL, RC and RLC analysis with live 3D visualisation',
};

export { TYPES, PARAM_LIMITS };
