/**
 * Circuit Fundamentals — circuit library, learning mode and quiz.
 * Each circuit card carries its own small live demonstration.
 */

import {
  calculatePureR,
  calculatePureL,
  calculatePureC,
  calculateSeriesRL,
  calculateSeriesRC,
  calculateSeriesRLC,
  calculateParallelRLC,
  formatValue,
  formatAngle,
  DEFAULT_PARAMS,
} from './calculations.js';
import { schematicSVG } from './circuit-diagrams.js';
import { mountQuiz } from './quiz.js';
import { LESSON_TOPICS, lessonMarkup } from './learning.js';
import { refreshIcons, icon } from './ui.js';

const CIRCUITS = [
  {
    type: 'pure-r',
    name: 'Pure Resistance',
    tag: 'R only',
    text: 'The current is limited only by resistance. Voltage and current are in phase, so the circuit absorbs real power and no reactive power.',
    formula: 'Z = R = 100 Ω\nI = V/R\nφ = 0°,  PF = 1',
    phase: 'Current and voltage are in phase (0°).',
  },
  {
    type: 'pure-l',
    name: 'Pure Inductance',
    tag: 'L only',
    text: 'The coil opposes changes in current, so the current cannot rise as quickly as the voltage. Energy is stored in the magnetic field and returned to the supply.',
    formula: 'XL = 2πfL\nZ = XL\nφ = +90°,  P = 0',
    phase: 'Current lags the voltage by 90°.',
  },
  {
    type: 'pure-c',
    name: 'Pure Capacitance',
    tag: 'C only',
    text: 'The capacitor charges and discharges continuously. No real power is consumed; energy oscillates between the electric field and the supply.',
    formula: 'XC = 1/(2πfC)\nZ = XC\nφ = −90°,  P = 0',
    phase: 'Current leads the voltage by 90°.',
  },
  {
    type: 'series-rl',
    name: 'Series RL',
    tag: 'R + L',
    text: 'Resistance and inductive reactance are 90° apart, so they combine as vectors. The current lags the supply by an angle between 0° and 90°.',
    formula: 'Z = √(R² + XL²)\nφ = tan⁻¹(XL/R)\nPF = cos φ',
    phase: 'Current lags the supply voltage.',
  },
  {
    type: 'series-rc',
    name: 'Series RC',
    tag: 'R + C',
    text: 'Capacitive reactance opposes the voltage rather than the current, so the current leads. This is the basis of capacitive power-factor correction.',
    formula: 'Z = √(R² + XC²)\nφ = tan⁻¹(−XC/R)\nQ is negative',
    phase: 'Current leads the supply voltage.',
  },
  {
    type: 'series-rlc',
    name: 'Series RLC',
    tag: 'R + L + C',
    text: 'The two reactances oppose each other. Their difference sets the net reactance, and when they are equal the circuit is at resonance.',
    formula: 'Z = √(R² + (XL − XC)²)\nφ = tan⁻¹((XL − XC)/R)',
    phase: 'Inductive, capacitive or resistive depending on frequency.',
  },
  {
    type: 'parallel-rlc',
    name: 'Parallel RLC',
    tag: 'R ∥ L ∥ C',
    text: 'Every branch has the same voltage but its own current. The total current is the vector sum of the branch currents and the admittance adds directly.',
    formula: 'I = √(IR² + (IL − IC)²)\nY = √((1/R)² + (1/XL − 1/XC)²)\nZ = 1/Y',
    phase: 'Depends on which branch current dominates.',
  },
];

const DEMO_SPEC = {
  'pure-r': { key: 'R', symbol: 'R', unit: 'Ω', min: 10, max: 500, step: 1, value: 100 },
  'pure-l': { key: 'f', symbol: 'f', unit: 'Hz', min: 10, max: 500, step: 1, value: 50 },
  'pure-c': { key: 'f', symbol: 'f', unit: 'Hz', min: 10, max: 500, step: 1, value: 50 },
  'series-rl': { key: 'f', symbol: 'f', unit: 'Hz', min: 10, max: 500, step: 1, value: 50 },
  'series-rc': { key: 'f', symbol: 'f', unit: 'Hz', min: 10, max: 500, step: 1, value: 50 },
  'series-rlc': { key: 'f', symbol: 'f', unit: 'Hz', min: 10, max: 500, step: 1, value: 50 },
  'parallel-rlc': { key: 'f', symbol: 'f', unit: 'Hz', min: 10, max: 500, step: 1, value: 50 },
};

function demoResult(type, value) {
  const base = { R: 100, L: 0.1, C: 100e-6, V: 230, f: 50 };
  let res;
  if (type === 'pure-r') res = calculatePureR({ R: value, V: 230 });
  else if (type === 'pure-l') res = calculatePureL({ L: base.L, V: 230, f: value });
  else if (type === 'pure-c') res = calculatePureC({ C: base.C, V: 230, f: value });
  else if (type === 'series-rl') res = calculateSeriesRL({ ...base, f: value });
  else if (type === 'series-rc') res = calculateSeriesRC({ ...base, f: value });
  else if (type === 'series-rlc') res = calculateSeriesRLC({ ...base, f: value });
  else res = calculateParallelRLC({ ...base, f: value });

  if (!res.ok) return '<span class="muted">Invalid value</span>';

  const parts = [`Z = <b>${formatValue(res.Z, 2)} Ω</b>`, `I = <b>${formatValue(res.I, 3)} A</b>`];
  if (res.XL > 0) parts.unshift(`X<sub>L</sub> = <b>${formatValue(res.XL, 2)} Ω</b>`);
  if (res.XC > 0) parts.unshift(`X<sub>C</sub> = <b>${formatValue(res.XC, 2)} Ω</b>`);
  parts.push(`φ = <b>${formatAngle(res.phiDeg, 2)}</b>`);
  return parts.map((p) => `<span>${p}</span>`).join('');
}

function circuitCard(item) {
  const spec = DEMO_SPEC[item.type];
  return `
    <article class="type-card" data-card="${item.type}">
      <div class="type-card-head">
        <div>
          <h4>${item.name}</h4>
          <span class="type-tag">${item.tag}</span>
        </div>
        <span class="chip chip-cyan">${formatValue(DEFAULT_PARAMS.R, 0)} Ω · ${formatValue(
          DEFAULT_PARAMS.L,
          0,
        )} mH · ${formatValue(DEFAULT_PARAMS.C, 0)} µF</span>
      </div>

      <div class="diagram">${schematicSVG(item.type, DEFAULT_PARAMS)}</div>
      <p>${item.text}</p>
      <code class="formula">${item.formula}</code>
      <div class="phase-row">
        <div><span>Phase relationship</span><b>${item.phase}</b></div>
      </div>

      <div class="mini-demo" data-demo="${item.type}">
        <div class="mini-demo-head">
          <span>${icon('sliders-horizontal')} Try it live</span>
          <span data-demo-value>${spec.value} ${spec.unit}</span>
        </div>
        <input
          type="range"
          min="${spec.min}"
          max="${spec.max}"
          step="${spec.step}"
          value="${spec.value}"
          data-demo-input="${item.type}"
          aria-label="Change ${spec.symbol} for the ${item.name} demonstration"
        />
        <div class="mini-out" data-out>${demoResult(item.type, spec.value)}</div>
        <p class="small muted" style="margin-top:6px">
          Fixed: R = 100 Ω, L = 100 mH, C = 100 µF, V = 230 V RMS. Vary ${spec.symbol} in ${spec.unit}.
        </p>
      </div>
    </article>`;
}

export function mount(container, ctx = {}) {
  container.innerHTML = `
    <div class="page">
      <div class="tabs" data-role="tabs">
        <button class="tab active" data-tab="circuits">Circuit library</button>
        <button class="tab" data-tab="learning">Learning mode</button>
        <button class="tab" data-tab="quiz">Quiz</button>
      </div>
      <div data-role="panel"></div>
    </div>`;

  const tabHost = container.querySelector('[data-role="tabs"]');
  const panel = container.querySelector('[data-role="panel"]');
  let quizInstance = null;

  function renderCircuits() {
    panel.innerHTML = `
      <div class="page">
        <div class="page-head">
          <div>
            <h2>Circuit essentials</h2>
            <p>Standard symbols, working principle, equations and the voltage–current phase relationship for every
            circuit in the syllabus. Use the mini demonstration to see the numbers react.</p>
          </div>
          <a class="btn btn-primary" href="#/series">${icon('play')}Open the full simulator</a>
        </div>
        <div class="grid grid-2">
          ${CIRCUITS.map(circuitCard).join('')}
        </div>
      </div>`;
    refreshIcons();
  }

  function renderLearning(activeIndex = 0) {
    panel.innerHTML = `
      <div class="page">
        <div class="page-head">
          <div>
            <h2>Learning mode</h2>
            <p>First-year friendly explanations: definition, purpose, working principle, formula, symbols and units,
            one solved numerical example and a practical application.</p>
          </div>
        </div>
        <div class="learn-layout">
          <div class="card" style="padding:12px">
            <div class="panel-title">Topics</div>
            <div class="topic-list" data-role="topics">
              ${LESSON_TOPICS.map(
                (topic, index) => `
                <button class="topic-btn ${index === activeIndex ? 'active' : ''}" data-topic="${index}">
                  <span class="idx">${String(index + 1).padStart(2, '0')}</span>
                  <span>${topic.title}</span>
                </button>`,
              ).join('')}
            </div>
          </div>
          <div class="card" data-role="topic-body">${lessonMarkup(LESSON_TOPICS[activeIndex])}</div>
        </div>
      </div>`;
  }

  function setTab(tab) {
    if (quizInstance) {
      quizInstance.destroy();
      quizInstance = null;
    }
    tabHost.querySelectorAll('[data-tab]').forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-tab') === tab);
    });
    if (tab === 'circuits') renderCircuits();
    if (tab === 'learning') renderLearning(0);
    if (tab === 'quiz') {
      panel.innerHTML = '<div class="page" data-role="quiz-host"></div>';
      quizInstance = mountQuiz(panel.querySelector('[data-role="quiz-host"]'));
    }
    refreshIcons();
  }

  const onTabClick = (event) => {
    const btn = event.target.closest('[data-tab]');
    if (btn) setTab(btn.getAttribute('data-tab'));
  };

  const onInput = (event) => {
    const input = event.target.closest('[data-demo-input]');
    if (!input) return;
    const type = input.getAttribute('data-demo-input');
    const demo = input.closest('[data-demo]');
    const out = demo?.querySelector('[data-out]');
    const valueLabel = demo?.querySelector('[data-demo-value]');
    const spec = DEMO_SPEC[type];
    const value = Number(input.value);
    if (out) out.innerHTML = demoResult(type, value);
    if (valueLabel) valueLabel.textContent = `${value} ${spec.unit}`;
  };

  const onTopicClick = (event) => {
    const btn = event.target.closest('[data-topic]');
    if (!btn) return;
    const index = Number(btn.getAttribute('data-topic'));
    panel.querySelectorAll('[data-topic]').forEach((el) => {
      el.classList.toggle('active', el === btn);
    });
    const body = panel.querySelector('[data-role="topic-body"]');
    if (body) body.innerHTML = lessonMarkup(LESSON_TOPICS[index]);
  };

  tabHost.addEventListener('click', onTabClick);
  panel.addEventListener('input', onInput);
  panel.addEventListener('click', onTopicClick);

  renderCircuits();

  return {
    destroy() {
      tabHost.removeEventListener('click', onTabClick);
      panel.removeEventListener('input', onInput);
      panel.removeEventListener('click', onTopicClick);
      if (quizInstance) quizInstance.destroy();
    },
  };
}

export const meta = {
  route: 'fundamentals',
  title: 'Circuit Fundamentals',
  subtitle: 'Circuit library, guided learning mode and self-check quiz',
};

export { CIRCUITS };
