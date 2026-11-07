/**
 * About the Project — documentation page shown inside the application.
 */

import { refreshIcons, icon } from './ui.js';

const REPO_URL = 'https://github.com/nikdonthala/rlc-interactive-simulator';
const DEPLOY_URL = 'https://rlc-simulator-circuit.vercel.app';

export function mount(container) {
  container.innerHTML = `
    <div class="page">
      <div class="page-head">
        <div>
          <h2>Design and Development of a Software-Based Interactive AC Circuit Simulator</h2>
          <p>
            For analysis of RL, RC and RLC circuits — a software-only virtual laboratory aligned with BEE Unit II and
            Laboratory Experiment 6.
          </p>
        </div>
        <div class="stack" style="align-items:flex-end;gap:8px">
          <div class="row">
            <a class="btn" href="${REPO_URL}" target="_blank" rel="noopener noreferrer">${icon('external-link')}GitHub repository</a>
            <a class="btn btn-primary" href="${DEPLOY_URL}" target="_blank" rel="noopener noreferrer">${icon('external-link')}Live deployment</a>
          </div>
          <p class="small muted" style="text-align:right;max-width:38ch">
            The source repository is private — sign in to GitHub with collaborator access to open it.
          </p>
        </div>
      </div>

      <div class="grid grid-2">
        <section class="card">
          <div class="card-head"><div class="card-title">Abstract</div></div>
          <p class="small" style="line-height:1.75;color:var(--muted)">
            This project presents a browser-based interactive simulator that reproduces the behaviour of single-phase
            series and parallel AC circuits. All electrical quantities — reactance, impedance, current, phase angle,
            power factor, real, reactive and apparent power, resonance, quality factor and bandwidth — are computed
            from fundamental circuit equations in JavaScript. A procedural Three.js scene, dynamic Plotly charts and
            programmatic SVG schematics turn those numbers into something a first-year student can see and explore.
          </p>
        </section>

        <section class="card">
          <div class="card-head"><div class="card-title">Problem statement</div></div>
          <p class="small" style="line-height:1.75;color:var(--muted)">
            Physical laboratories are limited by equipment availability, bench time and the risk of damaging
            components. Students often complete the experiment without seeing how individual parameters change the
            result. This simulator removes those constraints: any voltage, frequency, resistance, inductance or
            capacitance can be explored instantly and safely, with every intermediate quantity displayed.
          </p>
        </section>
      </div>

      <div class="grid grid-3">
        <section class="card">
          <div class="card-head"><div class="card-title">Objectives</div></div>
          <ul class="list-check">
            <li>${icon('check')}Calculate steady-state AC quantities accurately</li>
            <li>${icon('check')}Visualise circuits in 2D and 3D</li>
            <li>${icon('check')}Show phase relationships graphically</li>
            <li>${icon('check')}Provide a digital Experiment 6 laboratory</li>
            <li>${icon('check')}Support self-learning with explanations and a quiz</li>
          </ul>
        </section>

        <section class="card">
          <div class="card-head"><div class="card-title">Scope</div></div>
          <ul class="list-check">
            <li>${icon('check')}Single-phase AC, sinusoidal steady state</li>
            <li>${icon('check')}Pure R, L, C and series / parallel RL, RC, RLC</li>
            <li>${icon('check')}Ideal components — no parasitic effects</li>
            <li>${icon('check')}Resonance, Q factor and bandwidth</li>
            <li>${icon('check')}Out of scope: transients, three-phase, machines</li>
          </ul>
        </section>

        <section class="card">
          <div class="card-head"><div class="card-title">Limitations</div></div>
          <ul class="list-check">
            <li>${icon('alert-triangle')}Results are theoretical, not measured</li>
            <li>${icon('alert-triangle')}Components are treated as ideal</li>
            <li>${icon('alert-triangle')}No temperature, tolerance or instrument error</li>
            <li>${icon('alert-triangle')}Graphs are plotted from computed data</li>
            <li>${icon('alert-triangle')}Cannot replace physical laboratory practice</li>
          </ul>
        </section>
      </div>

      <section class="card">
        <div class="card-head">
          <div>
            <div class="card-title">Syllabus mapping — BEE Unit II: Steady State AC Circuits</div>
            <div class="card-sub">Where each syllabus topic is covered inside the application</div>
          </div>
        </div>
        <div class="table-wrap">
          <table class="table">
            <thead><tr><th style="text-align:left">Syllabus topic</th><th style="text-align:left">Module</th></tr></thead>
            <tbody>
              ${[
                ['Representation of sinusoidal waveforms', 'Waveform Analyzer'],
                ['Average and RMS values', 'Waveform Analyzer'],
                ['Form factor and peak factor', 'Waveform Analyzer'],
                ['Phasor representation', 'Phasor &amp; Power Analyzer'],
                ['Single-phase AC circuits', 'Circuit Fundamentals'],
                ['Pure R, L and C circuits', 'Circuit Fundamentals'],
                ['Series RL, RC and RLC circuits', 'Series Simulator'],
                ['Real, reactive and apparent power', 'Phasor &amp; Power Analyzer'],
                ['Power factor', 'Series / Parallel Simulators'],
                ['Resonance and bandwidth', 'Resonance Analyzer'],
                ['Laboratory Experiment 6', 'Virtual Laboratory'],
              ]
                .map(
                  ([topic, module]) =>
                    `<tr><td class="label" style="text-align:left">${topic}</td><td class="label" style="text-align:left">${module}</td></tr>`,
                )
                .join('')}
            </tbody>
          </table>
        </div>
      </section>

      <div class="grid grid-2">
        <section class="card">
          <div class="card-head"><div class="card-title">Technologies used</div></div>
          <div class="pill-row">
            ${['HTML5', 'CSS3', 'JavaScript ES6+', 'Three.js', 'Plotly.js', 'Lucide icons', 'Google Fonts (Inter)', 'Vite', 'GitHub', 'Vercel']
              .map((tech) => `<span class="chip chip-cyan">${tech}</span>`)
              .join('')}
          </div>
          <p class="small muted" style="margin-top:12px">
            No backend, no database, no API keys and no authentication. The whole application runs in the browser and
            all user data stays in local storage.
          </p>
        </section>

        <section class="card">
          <div class="card-head"><div class="card-title">System requirements</div></div>
          <ul class="list-check">
            <li>${icon('check')}Any modern browser with WebGL support</li>
            <li>${icon('check')}No dedicated hardware, no instruments, no components</li>
            <li>${icon('check')}Runs on an ordinary laptop; ~2 GB RAM is sufficient</li>
            <li>${icon('check')}Works offline after the first page load (fonts fall back to system fonts)</li>
          </ul>
        </section>
      </div>

      <section class="card">
        <div class="card-head"><div class="card-title">Module architecture</div></div>
        <div class="grid grid-3">
          ${[
            ['calculations.js', 'Pure calculation engine: reactance, impedance, phase, power, resonance, waveform, sweeps.'],
            ['three-scene.js', 'Procedural 3D RLC circuit, animation and disposal.'],
            ['charts.js', 'Shared Plotly theme and trace builders.'],
            ['circuit-diagrams.js', 'Programmatic SVG schematics with live values.'],
            ['phasor.js / power.js', 'Phasor diagram and power triangle rendering.'],
            ['virtual-lab.js / reports.js', 'Experiment 6 workflow, CSV export and printable reports.'],
            ['input-controls.js', 'Synchronised slider and numeric inputs.'],
            ['storage.js', 'Defensive localStorage wrapper.'],
            ['navigation.js / main.js', 'Hash router, sidebar state and application bootstrap.'],
          ]
            .map(
              ([file, detail]) => `
              <div class="stat">
                <div class="stat-label mono">${file}</div>
                <div class="stat-hint" style="font-size:11.5px;margin-top:6px;line-height:1.55">${detail}</div>
              </div>`,
            )
            .join('')}
        </div>
      </section>

      <div class="callout warn">
        ${icon('alert-triangle')}
        <span>
          <strong>Academic integrity notice.</strong> This simulator is an educational aid. Its outputs are simulated
          (theoretical) results computed in the browser; they are not experimental measurements and must be labelled as
          such in any laboratory record, report or submission.
        </span>
      </div>
    </div>`;

  refreshIcons();

  return { destroy() {} };
}

export const meta = {
  route: 'about',
  title: 'About the Project',
  subtitle: 'Abstract, objectives, syllabus mapping and architecture',
};
