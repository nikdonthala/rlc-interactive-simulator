/**
 * Optional self-check quiz with instant explanations.
 */

import { refreshIcons, icon } from './ui.js';

export const QUESTIONS = [
  {
    q: 'In a purely inductive circuit, the current…',
    options: ['is in phase with the voltage', 'lags the voltage by 90°', 'leads the voltage by 90°', 'lags by 45°'],
    answer: 1,
    explain: 'In a pure inductor the current lags the applied voltage by exactly 90° (φ = +90° with our convention).',
  },
  {
    q: 'The RMS value of a sinusoid with a peak value of 325 V is about…',
    options: ['325 V', '230 V', '460 V', '162.5 V'],
    answer: 1,
    explain: 'Vrms = Vm/√2 = 325/1.414 ≈ 229.8 V, which is the familiar 230 V mains value.',
  },
  {
    q: 'At series resonance the impedance of an RLC circuit is…',
    options: ['maximum and equal to R', 'minimum and equal to R', 'zero', 'infinite'],
    answer: 1,
    explain: 'XL and XC cancel at resonance, so Z = √(R² + 0) = R — the minimum possible value, giving maximum current.',
  },
  {
    q: 'Reactive power is measured in…',
    options: ['watts (W)', 'volt-amperes (VA)', 'volt-amperes reactive (VAR)', 'joules (J)'],
    answer: 2,
    explain: 'Real power is in watts, apparent power in VA and reactive power in VAR.',
  },
  {
    q: 'A circuit has R = 100 Ω and XL = 100 Ω in series. The power factor is…',
    options: ['1.0', '0.707', '0.5', '0'],
    answer: 1,
    explain: 'φ = tan⁻¹(100/100) = 45°, so PF = cos 45° = 0.707 lagging.',
  },
  {
    q: 'Capacitive reactance XC = 1/(2πfC). As frequency increases, XC…',
    options: ['increases', 'decreases', 'stays constant', 'becomes zero'],
    answer: 1,
    explain: 'XC is inversely proportional to frequency, so it falls as the frequency rises.',
  },
  {
    q: 'The resonant frequency of L = 0.1 H and C = 100 µF is approximately…',
    options: ['50.3 Hz', '159.2 Hz', '31.8 Hz', '100 Hz'],
    answer: 0,
    explain: 'fr = 1/(2π√(LC)) = 1/(2π × 0.003162) ≈ 50.33 Hz.',
  },
  {
    q: 'S² = P² + Q² is the relationship of the…',
    options: ['voltage divider', 'power triangle', 'form factor', 'phasor rotation'],
    answer: 1,
    explain: 'The power triangle has P along the horizontal, Q vertical and S as the hypotenuse.',
  },
  {
    q: 'The form factor of a pure sine wave is…',
    options: ['1.414', '1.11', '0.707', '2.0'],
    answer: 1,
    explain: 'Kf = Vrms/Vavg(rectified) = (Vm/√2)/(2Vm/π) = π/(2√2) ≈ 1.11.',
  },
  {
    q: 'A resistor of 50 Ω carries an RMS current of 2 A. The real power is…',
    options: ['100 W', '200 W', '50 W', '400 W'],
    answer: 1,
    explain: 'P = I²R = 2² × 50 = 200 W. RMS values are used for power calculations.',
  },
];

export function mountQuiz(host) {
  const state = { answered: new Array(QUESTIONS.length).fill(-1) };

  function render() {
    host.innerHTML = `
      <div class="card">
        <div class="card-head">
          <div>
            <div class="card-title">Self-check quiz</div>
            <div class="card-sub">Ten questions with instant explanations</div>
          </div>
          <div class="row">
            <div class="quiz-score">
              <strong data-role="score">0 / ${QUESTIONS.length}</strong>
              <span class="small muted">correct</span>
            </div>
            <button class="btn btn-ghost btn-sm" data-role="quiz-reset">${icon('rotate-ccw')}Retry</button>
          </div>
        </div>
        <div class="stack" data-role="questions"></div>
      </div>`;

    refreshIcons();
    renderQuestions();
  }

  function renderQuestions() {
    const host2 = host.querySelector('[data-role="questions"]');
    host2.innerHTML = QUESTIONS.map((item, index) => {
      const chosen = state.answered[index];
      return `
        <div class="quiz-q" data-index="${index}">
          <h4><span class="q-num">Q${index + 1}</span>${item.q}</h4>
          <div class="quiz-options">
            ${item.options
              .map((option, optionIndex) => {
                let cls = '';
                if (chosen !== -1) {
                  if (optionIndex === item.answer) cls = 'correct';
                  else if (optionIndex === chosen) cls = 'wrong';
                }
                return `<button class="quiz-opt ${cls}" data-option="${optionIndex}" ${chosen !== -1 ? 'disabled' : ''}>
                  <span class="key">${String.fromCharCode(65 + optionIndex)}</span>
                  <span>${option}</span>
                </button>`;
              })
              .join('')}
          </div>
          ${chosen !== -1 ? `<div class="quiz-explain">${item.explain}</div>` : ''}
        </div>`;
    }).join('');
    updateScore();
  }

  function updateScore() {
    const score = state.answered.reduce((sum, value, index) => (value === QUESTIONS[index].answer ? sum + 1 : sum), 0);
    const scoreEl = host.querySelector('[data-role="score"]');
    if (scoreEl) scoreEl.textContent = `${score} / ${QUESTIONS.length}`;
  }

  const onClick = (event) => {
    const optionBtn = event.target.closest('[data-option]');
    if (optionBtn) {
      const card = optionBtn.closest('[data-index]');
      const index = Number(card.getAttribute('data-index'));
      if (state.answered[index] !== -1) return;
      state.answered[index] = Number(optionBtn.getAttribute('data-option'));
      renderQuestions();
      return;
    }
    if (event.target.closest('[data-role="quiz-reset"]')) {
      state.answered = new Array(QUESTIONS.length).fill(-1);
      renderQuestions();
    }
  };

  host.addEventListener('click', onClick);
  render();

  return {
    destroy() {
      host.removeEventListener('click', onClick);
      host.innerHTML = '';
    },
  };
}
