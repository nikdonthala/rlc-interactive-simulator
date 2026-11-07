/**
 * Dashboard — hero with a live 3D circuit, quick access cards, default
 * parameter overview, educational summaries and project information.
 */

import { DEFAULT_PARAMS, formatValue, inductiveReactance, capacitiveReactance } from './calculations.js';
import { createCircuitScene } from './three-scene.js';
import { refreshIcons, icon } from './ui.js';
import { loadValue, saveValue } from './storage.js';

const QUICK_ACCESS = [
  {
    title: 'Series RL',
    detail: 'Resistance and inductance in series — current lags the voltage.',
    icon: 'activity',
    route: '#/series',
    series: 'series-rl',
  },
  {
    title: 'Series RC',
    detail: 'Resistance and capacitance in series — current leads the voltage.',
    icon: 'zap',
    route: '#/series',
    series: 'series-rc',
  },
  {
    title: 'Series RLC',
    detail: 'The complete series circuit with reactance cancellation and resonance.',
    icon: 'sliders-horizontal',
    route: '#/series',
    series: 'series-rlc',
  },
  {
    title: 'Parallel RLC',
    detail: 'Branch currents, admittance and parallel networks.',
    icon: 'git-fork',
    route: '#/parallel',
    parallel: 'parallel-rlc',
  },
  {
    title: 'Resonance Analysis',
    detail: 'Resonant frequency, quality factor, bandwidth and response curves.',
    icon: 'radio',
    route: '#/resonance',
  },
  {
    title: 'Waveform Analyzer',
    detail: 'RMS, average, form factor and peak factor of sinusoids.',
    icon: 'waves',
    route: '#/waveform',
  },
];

const EDUCATION = [
  {
    title: 'What is an AC circuit?',
    icon: 'waves',
    text: 'An alternating current circuit is driven by a supply whose magnitude and direction reverse periodically. The standard expression is v(t) = Vm sin(ωt), where ω = 2πf. In India the domestic supply is 230 V RMS at 50 Hz.',
  },
  {
    title: 'What is impedance?',
    icon: 'gauge',
    text: 'Impedance Z is the total opposition to alternating current. It combines resistance R with reactance X: for a series circuit Z = √(R² + (XL − XC)²) and is measured in ohms.',
  },
  {
    title: 'What is resonance?',
    icon: 'radio',
    text: 'Resonance in a series RLC circuit occurs at the frequency where XL = XC. Reactance cancels, Z falls to R, current reaches its maximum and the circuit behaves as purely resistive.',
  },
  {
    title: 'What is power factor?',
    icon: 'sigma',
    text: 'Power factor is cos φ, the ratio of real power to apparent power. A value of 1 means all the supplied power does useful work; lower values mean more reactive power circulates in the circuit.',
  },
];

export function mount(container, ctx = {}) {
  const params = { ...DEFAULT_PARAMS, ...(loadValue('dashboard:params', null) || {}) };
  const xl = inductiveReactance(params.L / 1000, params.f);
  const xc = capacitiveReactance(params.C / 1e6, params.f);

  container.innerHTML = `
    <div class="page">
      <section class="hero">
        <div class="hero-copy">
          <span class="eyebrow">${icon('sparkles')} Software-based virtual laboratory</span>
          <h2>Design and analysis of <em>RL, RC and RLC</em> AC circuits</h2>
          <p>
            Change resistance, inductance, capacitance, supply voltage and frequency — then watch impedance,
            current, phase angle, power factor, resonance and the 3D circuit respond instantly. Built for
            BEE Unit II and Laboratory Experiment 6.
          </p>
          <div class="hero-actions">
            <a class="btn btn-primary" href="#/series">${icon('play')}Start Simulation</a>
            <a class="btn" href="#/fundamentals">${icon('book-open')}Explore Circuits</a>
          </div>
          <div class="hero-metrics">
            <div><strong>9</strong><span>Circuit configurations</span></div>
            <div><strong>3</strong><span>Lab experiments</span></div>
            <div><strong>0</strong><span>Hardware required</span></div>
          </div>
        </div>
        <div class="hero-canvas" data-role="canvas" aria-label="3D series RLC circuit preview"></div>
      </section>

      <section>
        <div class="section-title">
          <h3>Quick access</h3>
          <span>Jump straight into a simulator</span>
        </div>
        <div class="grid grid-3" data-role="quick"></div>
      </section>

      <section class="grid grid-2">
        <div class="card">
          <div class="card-head">
            <div>
              <div class="card-title">Electrical overview</div>
              <div class="card-sub">Default simulation parameters — not live measurements</div>
            </div>
            <span class="chip chip-violet">${icon('sliders-horizontal')} Defaults</span>
          </div>
          <dl style="margin:0">
            ${[
              ['Selected circuit', 'Series RLC'],
              ['Supply voltage (RMS)', `${formatValue(params.V, 0)} V`],
              ['Frequency', `${formatValue(params.f, 0)} Hz`],
              ['Resistance', `${formatValue(params.R, 0)} Ω`],
              ['Inductance', `${formatValue(params.L, 0)} mH`],
              ['Capacitance', `${formatValue(params.C, 0)} µF`],
              ['Inductive reactance X<sub>L</sub>', `${formatValue(xl, 2)} Ω`],
              ['Capacitive reactance X<sub>C</sub>', `${formatValue(xc, 2)} Ω`],
            ]
              .map(
                ([label, value]) => `
              <div class="overview-item"><dt>${label}</dt><dd>${value}</dd></div>`,
              )
              .join('')}
          </dl>
          <p class="small muted" style="margin-top:12px">
            These are the starting values of the simulator. Open a simulator to change them and recalculate.
          </p>
        </div>

        <div class="stack">
          <div class="grid grid-2">
            ${EDUCATION.map(
              (item) => `
              <article class="edu-card">
                <h4>${icon(item.icon)}${item.title}</h4>
                <p>${item.text}</p>
              </article>`,
            ).join('')}
          </div>
        </div>
      </section>

      <section class="card">
        <div class="card-head">
          <div>
            <div class="card-title">Project information</div>
            <div class="card-sub">Alignment with the Basic Electrical Engineering syllabus</div>
          </div>
          <a class="btn btn-ghost btn-sm" href="#/about">${icon('arrow-right')}About the project</a>
        </div>
        <div class="project-panel">
          <div>
            <p class="small" style="line-height:1.7;color:var(--muted)">
              The simulator covers the whole of <strong style="color:#26352e">BEE Unit II — Steady State AC Circuits</strong>:
              representation of sinusoidal waveforms, average and RMS values, form factor and peak factor, phasor
              representation, single-phase AC circuits, pure R, L and C circuits, series RL, RC and RLC circuits,
              real, reactive and apparent power and power factor.
            </p>
            <ul class="list-check" style="margin-top:12px">
              <li>${icon('check')}Interactive digital version of Laboratory Experiment 6</li>
              <li>${icon('check')}Guided theory, solved examples and a self-check quiz</li>
              <li>${icon('check')}Exportable observation tables and printable reports</li>
            </ul>
          </div>
          <div>
            <div class="callout warn">
              ${icon('alert-triangle')}
              <span>
                <strong>Simulated results only.</strong> Every number is calculated from circuit theory in the browser.
                This application is a learning aid and does not replace physical laboratory measurements with real
                components and instruments.
              </span>
            </div>
            <div class="grid grid-2" style="margin-top:12px">
              <div class="stat"><div class="stat-label">Stack</div><div class="stat-value" style="font-size:14px">HTML · CSS · JS</div><div class="stat-hint">Three.js · Plotly.js</div></div>
              <div class="stat"><div class="stat-label">Deployment</div><div class="stat-value" style="font-size:14px">Vercel</div><div class="stat-hint">Static build · no backend</div></div>
            </div>
          </div>
        </div>
      </section>
    </div>`;

  /* Quick access cards are generated in JS so the icon set stays consistent. */
  const quickHost = container.querySelector('[data-role="quick"]');
  quickHost.innerHTML = QUICK_ACCESS.map(
    (item) => `
    <button class="quick-card" data-goto="${item.route}" data-series="${item.series || ''}" data-parallel="${
      item.parallel || ''
    }">
      <span class="quick-icon">${icon(item.icon)}</span>
      <h4>${item.title}</h4>
      <p>${item.detail}</p>
      <span class="quick-go">Open ${icon('arrow-right')}</span>
    </button>`,
  ).join('');

  refreshIcons();

  quickHost.addEventListener('click', (event) => {
    const card = event.target.closest('[data-goto]');
    if (!card) return;
    const seriesType = card.getAttribute('data-series');
    const parallelType = card.getAttribute('data-parallel');
    if (seriesType) {
      const saved = loadValue('series', null) || {};
      saveValue('series', { ...saved, type: seriesType });
    }
    if (parallelType) {
      const saved = loadValue('parallel', null) || {};
      saveValue('parallel', { ...saved, type: parallelType });
    }
    if (ctx.navigate) ctx.navigate(card.getAttribute('data-goto'));
    else window.location.hash = card.getAttribute('data-goto');
  });

  const canvasHost = container.querySelector('[data-role="canvas"]');
  const scene = createCircuitScene(canvasHost, { compact: true });
  if (scene && scene.updateCircuitVisuals) {
    scene.updateCircuitVisuals({
      resistance: params.R,
      inductance: params.L / 1000,
      capacitance: params.C / 1e6,
      frequency: params.f,
    });
  }

  return {
    destroy() {
      if (scene) scene.dispose();
    },
  };
}

export const meta = {
  route: 'dashboard',
  title: 'Dashboard',
  subtitle: 'Interactive AC circuit analysis workspace',
};
