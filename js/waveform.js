/**
 * Waveform Analyzer — sinusoidal voltage/current generator with RMS, average,
 * form factor and peak factor calculations and an animated waveform cursor.
 */

import { calculateWaveform, formatValue, TWO_PI } from './calculations.js';
import { renderPlot, lineTrace, PALETTE, disposePlot, Plotly } from './charts.js';
import { readout, errorBox, refreshIcons, toast, icon, clamp, debounce } from './ui.js';
import { saveValue, loadValue } from './storage.js';

const DEFAULTS = { f: 50, Vrms: 230, Irms: 2.3, phase: 0, mode: 'rms' };

function slider(id, label, symbol, value, min, max, step, unit) {
  return `
    <div class="control">
      <div class="control-head">
        <label for="${id}-num">${label} <span class="sym">${symbol}</span></label>
        <div class="value-box">
          <input type="number" id="${id}-num" data-num="${id}" value="${value}" min="${min}" max="${max}" step="${step}" inputmode="decimal" />
          <span class="unit" data-unit="${id}">${unit}</span>
        </div>
      </div>
      <input type="range" id="${id}-range" data-range="${id}" min="${min}" max="${max}" step="${step}" value="${value}" />
      <div class="control-scale"><span>${min} ${unit}</span><span>${max} ${unit}</span></div>
    </div>`;
}

export function mount(container) {
  const saved = { ...DEFAULTS, ...(loadValue('waveform', null) || {}) };
  const state = { ...saved };
  let animationId = 0;
  let cursor = 0;
  let playing = true;
  let lastRendered = null;

  container.innerHTML = `
    <div class="page">
      <div class="sim-body">
        <div class="card">
          <div class="card-head">
            <div>
              <div class="card-title">Waveform generator</div>
              <div class="card-sub">v(t) = V<sub>m</sub> sin(ωt) · i(t) = I<sub>m</sub> sin(ωt − φ)</div>
            </div>
          </div>

          <div class="row" style="margin-bottom:14px">
            <span class="small muted">Display amplitudes as</span>
            <div class="segmented" data-role="mode">
              <button data-mode="rms" class="${state.mode === 'rms' ? 'active' : ''}">RMS</button>
              <button data-mode="peak" class="${state.mode === 'peak' ? 'active' : ''}">Peak</button>
            </div>
          </div>

          <div class="controls">
            ${slider('f', 'Frequency', 'f', state.f, 1, 1000, 1, 'Hz')}
            <div class="control">
              <div class="control-head">
                <label for="amp-v-num">Supply voltage <span class="sym">V</span></label>
                <div class="value-box">
                  <input type="number" id="amp-v-num" data-num="ampV" value="0" min="1" max="460" step="1" />
                  <span class="unit" data-unit="ampV">V</span>
                </div>
              </div>
              <input type="range" id="amp-v-range" data-range="ampV" min="1" max="460" step="1" value="0" />
              <div class="control-scale"><span>1 V</span><span>460 V</span></div>
            </div>
            <div class="control">
              <div class="control-head">
                <label for="amp-i-num">Load current <span class="sym">I</span></label>
                <div class="value-box">
                  <input type="number" id="amp-i-num" data-num="ampI" value="0" min="0.1" max="20" step="0.1" />
                  <span class="unit" data-unit="ampI">A</span>
                </div>
              </div>
              <input type="range" id="amp-i-range" data-range="ampI" min="0.1" max="20" step="0.1" value="0" />
              <div class="control-scale"><span>0.1 A</span><span>20 A</span></div>
            </div>
            ${slider('phase', 'Phase difference', 'φ', state.phase, -90, 90, 1, '°')}
          </div>

          <div class="controls-actions">
            <button class="btn btn-primary" data-role="play">${icon(playing ? 'pause' : 'play')}<span>${
              playing ? 'Pause' : 'Resume'
            }</span></button>
            <button class="btn btn-ghost btn-sm" data-role="reset">${icon('rotate-ccw')}Reset</button>
          </div>
        </div>

        <div class="stack">
          <div class="card">
            <div class="card-head">
              <div>
                <div class="card-title">Derived quantities</div>
                <div class="card-sub" data-role="sub"></div>
              </div>
              <div class="legend-inline">
                <span><i style="background:${PALETTE.cyan}"></i>v(t)</span>
                <span><i style="background:${PALETTE.amber}"></i>i(t)</span>
              </div>
            </div>
            <div data-role="errors"></div>
            <div class="result-grid" data-role="results"></div>
          </div>

          <div class="card">
            <div class="card-head">
              <div>
                <div class="card-title">Waveform display</div>
                <div class="card-sub">Two complete cycles · cursor shows the instantaneous value</div>
              </div>
            </div>
            <div class="plot tall" data-role="chart"></div>
          </div>

          <div class="card">
            <div class="card-head"><div class="card-title">Why these values matter</div></div>
            <div class="grid grid-2">
              <div class="type-card" style="padding:12px">
                <p>For a sine wave the <strong>RMS value</strong> is 1/√2 of the peak value and is the value a
                voltmeter or ammeter would read. Power calculations always use RMS quantities.</p>
              </div>
              <div class="type-card" style="padding:12px">
                <p>The <strong>form factor</strong> π/(2√2) ≈ 1.11 and the <strong>peak factor</strong> √2 ≈ 1.414 are
                fixed properties of every pure sinusoid, whatever the frequency or amplitude.</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>`;

  refreshIcons();

  const $ = (role) => container.querySelector(`[data-role="${role}"]`);
  const chart = $('chart');
  const resultsHost = $('results');
  const errorsHost = $('errors');

  const persist = debounce(() => saveValue('waveform', state), 400);

  /* --------------------------------------------------------------- inputs -- */

  function displayed(key) {
    if (key === 'ampV') return state.mode === 'rms' ? state.Vrms : state.Vrms * Math.SQRT2;
    if (key === 'ampI') return state.mode === 'rms' ? state.Irms : state.Irms * Math.SQRT2;
    return state[key];
  }

  function toState(key, value) {
    if (key === 'ampV') {
      state.Vrms = state.mode === 'rms' ? value : value / Math.SQRT2;
      return;
    }
    if (key === 'ampI') {
      state.Irms = state.mode === 'rms' ? value : value / Math.SQRT2;
      return;
    }
    state[key] = value;
  }

  function syncInputs() {
    const values = {
      f: { value: state.f, min: 1, max: 1000 },
      ampV: { value: displayed('ampV'), min: 1, max: 460 },
      ampI: { value: displayed('ampI'), min: 0.1, max: 20 },
      phase: { value: state.phase, min: -90, max: 90 },
    };
    Object.entries(values).forEach(([key, cfg]) => {
      const num = container.querySelector(`[data-num="${key}"]`);
      const range = container.querySelector(`[data-range="${key}"]`);
      const digits = key === 'ampI' ? 2 : 1;
      if (num) num.value = String(Number(cfg.value.toFixed(digits)));
      if (range) range.value = String(cfg.value);
    });
    const unit = state.mode === 'rms' ? 'V (RMS)' : 'V (peak)';
    const iunit = state.mode === 'rms' ? 'A (RMS)' : 'A (peak)';
    const vUnitEl = container.querySelector('[data-unit="ampV"]');
    const iUnitEl = container.querySelector('[data-unit="ampI"]');
    if (vUnitEl) vUnitEl.textContent = unit;
    if (iUnitEl) iUnitEl.textContent = iunit;
  }

  const onInput = (event) => {
    const el = event.target;
    const key = el.getAttribute('data-num') || el.getAttribute('data-range');
    if (!key) return;
    const raw = Number(el.value);
    if (!Number.isFinite(raw)) return;
    const limits = {
      f: [1, 1000],
      ampV: [1, 460],
      ampI: [0.1, 20],
      phase: [-90, 90],
    }[key];
    const value = clamp(raw, limits[0], limits[1]);
    toState(key, value);
    syncInputs();
    update();
    persist();
  };

  container.addEventListener('input', onInput);
  container.addEventListener('change', onInput);

  /* -------------------------------------------------------------- rendering -- */

  function update() {
    syncInputs();
    const Vm = state.Vrms * Math.SQRT2;
    const Im = state.Irms * Math.SQRT2;
    const res = calculateWaveform({ f: state.f, Vm, Im, phaseDeg: state.phase });

    if (!res.ok) {
      errorsHost.innerHTML = errorBox(res.errors);
      resultsHost.innerHTML = '';
      return;
    }

    errorsHost.innerHTML = '';
    lastRendered = res;
    $('sub').textContent = `ω = ${formatValue(res.omega, 2)} rad/s · T = ${formatValue(
      res.period * 1000,
      2,
    )} ms · φ = ${res.inputs.phaseDeg.toFixed(1)}° (${res.phaseRelation.replace(/\.$/, '')})`;

    resultsHost.innerHTML = [
      readout('Peak voltage V<sub>m</sub>', formatValue(res.Vm, 1), 'V'),
      readout('RMS voltage V<sub>rms</sub>', formatValue(res.Vrms, 1), 'V', 'hi'),
      readout('Peak current I<sub>m</sub>', formatValue(res.Im, 2), 'A'),
      readout('RMS current I<sub>rms</sub>', formatValue(res.Irms, 2), 'A'),
      readout('Average (full cycle)', '0.00', 'V'),
      readout('Average (half cycle)', formatValue(res.VavgHalfCycle, 1), 'V'),
      readout('Form factor', formatValue(res.formFactor, 4), ''),
      readout('Peak factor', formatValue(res.peakFactor, 4), ''),
    ].join('');

    drawChart(res, state.phase);
  }

  function drawChart(res, phaseDeg) {
    const periodMs = res.period * 1000;
    const totalMs = periodMs * 2;
    const omega = res.omega;
    const phiRad = (phaseDeg * Math.PI) / 180;
    const t = [];
    const v = [];
    const i = [];
    for (let k = 0; k <= 320; k += 1) {
      const ms = (totalMs * k) / 320;
      const seconds = ms / 1000;
      t.push(ms);
      v.push(res.Vm * Math.sin(omega * seconds));
      i.push(res.Im * Math.sin(omega * seconds - phiRad));
    }

    const cursorX = (cursor % 1) * totalMs;

    renderPlot(
      chart,
      [
        lineTrace(t, v, { name: 'v(t) V', color: PALETTE.primary, width: 2.2 }),
        {
          ...lineTrace(t, i, { name: 'i(t) A', color: PALETTE.accent, width: 2, dash: 'dash' }),
          yaxis: 'y2',
        },
      ],
      {
        margin: { l: 58, r: 58, t: 12, b: 46 },
        xaxis: { title: { text: 'time (ms)' }, gridcolor: 'rgba(38,53,46,.12)' },
        yaxis: { title: { text: 'voltage (V)' }, gridcolor: 'rgba(38,53,46,.12)' },
        yaxis2: { title: { text: 'current (A)' }, overlaying: 'y', side: 'right', showgrid: false, zeroline: false, color: PALETTE.accent },
        shapes: [
          {
            type: 'line',
            x0: cursorX,
            x1: cursorX,
            y0: 0,
            y1: 1,
            yref: 'paper',
            line: { color: 'rgba(47,125,94,.9)', width: 1.2, dash: 'dot' },
          },
        ],
      },
    );
  }

  /* ------------------------------------------------------------- animation -- */

  function tick() {
    animationId = window.requestAnimationFrame(tick);
    if (!playing || !lastRendered) return;
    const now = performance.now();
    if (!tick.last || now - tick.last < 40) return;
    const dt = tick.last ? (now - tick.last) / 1000 : 0;
    tick.last = now;
    cursor = (cursor + dt * 0.35) % 1;
    const total = lastRendered.period * 1000 * 2;
    const x = cursor * total;
    try {
      Plotly.relayout(chart, { 'shapes[0].x0': x, 'shapes[0].x1': x });
    } catch (error) {
      /* chart may be mid-transition — ignore */
    }
  }

  /* --------------------------------------------------------------- actions -- */

  const onClick = (event) => {
    const modeBtn = event.target.closest('[data-mode]');
    if (modeBtn) {
      const mode = modeBtn.getAttribute('data-mode');
      if (mode === state.mode) return;
      state.mode = mode;
      container.querySelectorAll('[data-mode]').forEach((btn) => {
        btn.classList.toggle('active', btn.getAttribute('data-mode') === mode);
      });
      syncInputs();
      update();
      persist();
      return;
    }

    const role = event.target.closest('[data-role]')?.getAttribute('data-role');
    if (role === 'play') {
      playing = !playing;
      event.target
        .closest('[data-role="play"]')
        .querySelector('span').textContent = playing ? 'Pause' : 'Resume';
      const btn = event.target.closest('[data-role="play"]');
      btn.innerHTML = `${icon(playing ? 'pause' : 'play')}<span>${playing ? 'Pause' : 'Resume'}</span>`;
      refreshIcons();
    }
    if (role === 'reset') {
      Object.assign(state, { ...DEFAULTS });
      cursor = 0;
      container.querySelectorAll('[data-mode]').forEach((btn) => {
        btn.classList.toggle('active', btn.getAttribute('data-mode') === 'rms');
      });
      syncInputs();
      update();
      persist();
      toast('Waveform analyzer reset.', 'ok');
    }
  };

  container.addEventListener('click', onClick);

  syncInputs();
  update();
  tick();

  return {
    destroy() {
      window.cancelAnimationFrame(animationId);
      container.removeEventListener('input', onInput);
      container.removeEventListener('change', onInput);
      container.removeEventListener('click', onClick);
      disposePlot(chart);
    },
  };
}

export const meta = {
  route: 'waveform',
  title: 'Waveform Analyzer',
  subtitle: 'Sinusoidal waveform generator with RMS, form factor and peak factor analysis',
};

export { TWO_PI };
