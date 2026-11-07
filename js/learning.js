/**
 * Learning mode content — one entry per BEE Unit II topic with definition,
 * purpose, principle, formula, symbol table, solved example and application.
 */

export const LESSON_TOPICS = [
  {
    id: 'ac-fundamentals',
    title: 'AC Fundamentals',
    definition:
      'An alternating current periodically reverses its direction. A sinusoidal supply is written v(t) = Vm sin(ωt).',
    purpose: 'To describe electricity that is transmitted and used on AC supplies such as the 230 V, 50 Hz mains.',
    principle:
      'The waveform repeats every T seconds (the time period). Frequency f = 1/T and angular frequency ω = 2πf. Because the wave is symmetric about zero, its average over a full cycle is zero, so the RMS value is used to express its magnitude.',
    formula: 'v(t) = Vm sin(ωt)\nω = 2πf = 2π/T\nVrms = Vm/√2 ≈ 0.707 Vm',
    symbols: [
      ['v(t)', 'instantaneous voltage', 'V'],
      ['Vm', 'peak (maximum) voltage', 'V'],
      ['ω', 'angular frequency', 'rad/s'],
      ['f', 'frequency', 'Hz'],
      ['T', 'time period', 's'],
    ],
    example:
      'A 50 Hz supply has a peak value of 325 V. Then ω = 2π × 50 = 314.16 rad/s, T = 1/50 = 20 ms and Vrms = 325/√2 = 229.8 V ≈ 230 V.',
    application:
      'Every domestic socket, transformer and induction motor works on a sinusoidal AC supply described by these quantities.',
  },
  {
    id: 'resistance',
    title: 'Resistance (R)',
    definition:
      'Resistance is the property that opposes the flow of current and converts electrical energy into heat.',
    purpose: 'To limit current, divide voltage and dissipate power intentionally (heaters, lamps, resistors).',
    principle:
      'In a resistor the current and voltage rise and fall together, so they are in phase. There is no energy storage and therefore no reactive power.',
    formula: 'V = IR\nP = I²R = V²/R\nφ = 0°,  PF = 1',
    symbols: [
      ['R', 'resistance', 'Ω'],
      ['V', 'voltage across R', 'V'],
      ['I', 'current through R', 'A'],
      ['P', 'real power', 'W'],
    ],
    example:
      'A 100 Ω resistor carries 2.3 A. Voltage V = IR = 230 V and power P = I²R = 2.3² × 100 = 529 W.',
    application: 'Heating elements, lamp filaments, current-limiting resistors and braking resistors.',
  },
  {
    id: 'inductance',
    title: 'Inductance (L)',
    definition:
      'Inductance is the property of a coil that opposes any change in the current flowing through it, storing energy in a magnetic field.',
    purpose: 'To store magnetic energy and to filter or limit high-frequency current (chokes, transformers, motors).',
    principle:
      'The induced EMF e = L(di/dt) always opposes the change. In a purely inductive circuit the current lags the voltage by exactly 90°.',
    formula: 'XL = 2πfL\nVL = I·XL\nφ = +90° (current lags),  P = 0',
    symbols: [
      ['L', 'inductance', 'H'],
      ['XL', 'inductive reactance', 'Ω'],
      ['VL', 'voltage across L', 'V'],
      ['f', 'frequency', 'Hz'],
    ],
    example:
      'For L = 0.1 H at 50 Hz: XL = 2π × 50 × 0.1 = 31.42 Ω. With 2.3 A flowing, VL = 2.3 × 31.42 = 72.3 V.',
    application: 'Chokes in tube lights, motor windings, transformers and EMI filters.',
  },
  {
    id: 'capacitance',
    title: 'Capacitance (C)',
    definition:
      'Capacitance is the ability of two insulated conductors to store electric charge in an electric field.',
    purpose: 'To store electrostatic energy, block DC and pass or bypass AC signals.',
    principle:
      'Charging current i = C(dv/dt) leads the voltage. In a purely capacitive circuit the current leads the voltage by exactly 90° and the reactance falls as frequency rises.',
    formula: 'XC = 1/(2πfC)\nVC = I·XC\nφ = −90° (current leads),  P = 0',
    symbols: [
      ['C', 'capacitance', 'F'],
      ['XC', 'capacitive reactance', 'Ω'],
      ['VC', 'voltage across C', 'V'],
      ['f', 'frequency', 'Hz'],
    ],
    example:
      'For C = 100 µF at 50 Hz: XC = 1/(2π × 50 × 100×10⁻⁶) = 31.83 Ω. With 2.3 A, VC = 2.3 × 31.83 = 73.2 V.',
    application: 'Power-factor correction capacitors, coupling capacitors in audio circuits, filter networks.',
  },
  {
    id: 'reactance',
    title: 'Reactance (X)',
    definition:
      'Reactance is the opposition offered by an inductor or capacitor to alternating current, measured in ohms.',
    purpose: 'To quantify how much a coil or capacitor impedes AC at a particular frequency.',
    principle:
      'Inductive reactance XL = 2πfL increases with frequency, while capacitive reactance XC = 1/(2πfC) decreases. At DC (f = 0), an inductor is a short circuit and a capacitor is an open circuit.',
    formula: 'XL = 2πfL  (↑ with f)\nXC = 1/(2πfC)  (↓ with f)\nX = XL − XC',
    symbols: [
      ['XL', 'inductive reactance', 'Ω'],
      ['XC', 'capacitive reactance', 'Ω'],
      ['X', 'net reactance', 'Ω'],
    ],
    example:
      'L = 0.1 H and C = 100 µF at 50 Hz give XL = 31.42 Ω and XC = 31.83 Ω, so the net reactance is X = −0.41 Ω (slightly capacitive).',
    application: 'Selecting filter components so that a chosen frequency is passed or blocked.',
  },
  {
    id: 'impedance',
    title: 'Impedance (Z)',
    definition:
      'Impedance is the total opposition offered by a circuit to alternating current, combining resistance and reactance.',
    purpose: 'To describe the complete AC behaviour of a network so that current can be found from I = V/Z.',
    principle:
      'Resistance and reactance are 90° apart, so they add as vectors rather than arithmetically. Impedance has magnitude in ohms and an associated phase angle.',
    formula: 'Z = √(R² + (XL − XC)²)\nφ = tan⁻¹((XL − XC)/R)\nI = V/Z',
    symbols: [
      ['Z', 'impedance', 'Ω'],
      ['R', 'resistance', 'Ω'],
      ['X', 'net reactance', 'Ω'],
      ['φ', 'phase angle', '°'],
    ],
    example:
      'R = 100 Ω, XL = 31.42 Ω, XC = 31.83 Ω: Z = √(100² + (31.42 − 31.83)²) = 100.001 Ω, so Z ≈ R.',
    application: 'Cable and transformer impedance governs fault levels and voltage regulation.',
  },
  {
    id: 'phase-angle',
    title: 'Phase Angle (φ)',
    definition:
      'The phase angle is the angular difference between the supply voltage and the current in a circuit.',
    purpose: 'To state whether a circuit is inductive (current lagging) or capacitive (current leading).',
    principle:
      'Using atan2 keeps the correct quadrant: a positive angle means the current lags, a negative angle means it leads, and zero means the two are in phase.',
    formula: 'φ = tan⁻¹((XL − XC)/R)\nPositive φ → inductive (I lags)\nNegative φ → capacitive (I leads)',
    symbols: [
      ['φ', 'phase angle', '° or rad'],
      ['XL', 'inductive reactance', 'Ω'],
      ['XC', 'capacitive reactance', 'Ω'],
    ],
    example:
      'A series RL circuit with R = 100 Ω and XL = 100 Ω has φ = tan⁻¹(100/100) = 45°, so the current lags by 45°.',
    application: 'Synchronising generators and connecting loads with the correct phase relationship.',
  },
  {
    id: 'power-factor',
    title: 'Power Factor',
    definition: 'Power factor is the cosine of the phase angle: PF = cos φ = P/S.',
    purpose: 'To measure how effectively the supplied current is converted into useful power.',
    principle:
      'A purely resistive circuit has PF = 1. Motors and transformers have lagging PF because of their inductance, which increases current and losses for the same useful power.',
    formula: 'PF = cos φ = P/S\n0 ≤ PF ≤ 1',
    symbols: [
      ['PF', 'power factor', '—'],
      ['φ', 'phase angle', '°'],
      ['P', 'real power', 'W'],
      ['S', 'apparent power', 'VA'],
    ],
    example:
      'If φ = 60°, PF = cos 60° = 0.5. The same 10 kW load then needs 20 kVA instead of 10 kVA.',
    application: 'Industries install capacitor banks to improve power factor and avoid utility penalties.',
  },
  {
    id: 'active-power',
    title: 'Active (Real) Power',
    definition: 'Active power is the power actually consumed and converted into useful work or heat.',
    purpose: 'To measure the useful power delivered to the load, billed in kilowatt-hours.',
    principle:
      'Only the resistive part dissipates power. The voltage and current components that are in phase produce the real power.',
    formula: 'P = VI cos φ\nP = I²R  (series circuit)',
    symbols: [
      ['P', 'real power', 'W'],
      ['V', 'RMS voltage', 'V'],
      ['I', 'RMS current', 'A'],
      ['φ', 'phase angle', '°'],
    ],
    example:
      '230 V, 2.3 A at PF 0.99999 gives P = 230 × 2.3 × 0.99999 ≈ 529 W, which equals I²R = 2.3² × 100 = 529 W.',
    application: 'Energy metering, motor rating and load sizing.',
  },
  {
    id: 'reactive-power',
    title: 'Reactive Power',
    definition:
      'Reactive power is the power exchanged with the magnetic field of an inductor or the electric field of a capacitor.',
    purpose: 'To quantify the circulating current that does no useful work but loads the supply.',
    principle:
      'It alternates between source and component without being consumed. By convention Q is positive for inductive circuits and negative for capacitive circuits.',
    formula: 'Q = VI sin φ\nQ = I²(XL − XC)  (series)\nPositive → inductive',
    symbols: [
      ['Q', 'reactive power', 'VAR'],
      ['φ', 'phase angle', '°'],
      ['X', 'net reactance', 'Ω'],
    ],
    example:
      'A series RL circuit with I = 2 A and XL = 50 Ω absorbs Q = I²XL = 200 VAR from the supply.',
    application: 'Capacitor banks supply reactive power locally and reduce transmission losses.',
  },
  {
    id: 'apparent-power',
    title: 'Apparent Power',
    definition: 'Apparent power is the product of RMS voltage and RMS current: S = VI.',
    purpose: 'To express the total capacity that must be provided by the supply, regardless of phase.',
    principle:
      'S is the vector sum of P and Q, so S² = P² + Q². Equipment is rated in VA or kVA because current, not real power, heats the conductors.',
    formula: 'S = VI\nS² = P² + Q²\nS = P/PF',
    symbols: [
      ['S', 'apparent power', 'VA'],
      ['P', 'real power', 'W'],
      ['Q', 'reactive power', 'VAR'],
    ],
    example:
      '230 V and 2.3 A give S = 529 VA. With P = 529 W the power factor is 1 + j0 → 1.0.',
    application: 'Transformer and generator ratings are in kVA, not kW.',
  },
  {
    id: 'resonance',
    title: 'Resonance',
    definition:
      'Series resonance is the condition in a series RLC circuit where XL = XC, so the reactances cancel completely.',
    purpose: 'To select a frequency (tuning) or to obtain maximum current for a given supply voltage.',
    principle:
      'At resonance the impedance is minimum and equal to R, the current is maximum, the phase angle is zero and the power factor is unity.',
    formula: 'fr = 1/(2π√(LC))\nAt fr: XL = XC, Z = R, I = V/R, φ = 0°',
    symbols: [
      ['fr', 'resonant frequency', 'Hz'],
      ['L', 'inductance', 'H'],
      ['C', 'capacitance', 'F'],
      ['Z', 'impedance', 'Ω'],
    ],
    example:
      'L = 0.1 H, C = 100 µF: fr = 1/(2π√(0.1 × 100×10⁻⁶)) = 50.33 Hz. With R = 100 Ω and 230 V, I = 2.30 A.',
    application: 'Radio tuning circuits, band-pass filters and induction heating.',
  },
  {
    id: 'quality-factor',
    title: 'Quality Factor (Qf)',
    definition:
      'The quality factor of a series resonant circuit is the ratio of reactive power to real power at resonance.',
    purpose: 'To measure how sharp (selective) the resonance of a circuit is.',
    principle:
      'A high Qf means a narrow, sharply peaked response and large voltages across L and C. It also equals the voltage magnification at resonance. Do not confuse Qf with reactive power Q.',
    formula: 'Qf = (1/R)√(L/C) = fr/BW = XL/R\nVC = Qf·V at resonance',
    symbols: [
      ['Qf', 'quality factor', '—'],
      ['BW', 'bandwidth', 'Hz'],
      ['R', 'resistance', 'Ω'],
    ],
    example:
      'R = 100 Ω, L = 0.1 H, C = 100 µF: Qf = (1/100)√(0.1/100×10⁻⁶) = (1/100) × 31.62 = 0.316.',
    application: 'Filter and antenna design, where a high Qf gives better frequency selectivity.',
  },
  {
    id: 'bandwidth',
    title: 'Bandwidth (BW)',
    definition:
      'Bandwidth is the range of frequencies over which the current is at least 70.7% (1/√2) of its maximum value.',
    purpose: 'To describe how wide the usable frequency band of a resonant circuit is.',
    principle:
      'The half-power frequencies f1 and f2 lie on either side of fr where the power falls to half its maximum. The bandwidth is BW = f2 − f1 and is inversely proportional to Qf.',
    formula: 'BW = f2 − f1 = R/(2πL)\nBW = fr/Qf',
    symbols: [
      ['BW', 'bandwidth', 'Hz'],
      ['f1, f2', 'half-power frequencies', 'Hz'],
      ['Qf', 'quality factor', '—'],
    ],
    example:
      'With R = 100 Ω and L = 0.1 H: BW = 100/(2π × 0.1) = 159.2 Hz around fr = 50.33 Hz.',
    application: 'Communication receivers use bandwidth to separate adjacent channels.',
  },
  {
    id: 'phasor-diagrams',
    title: 'Phasor Diagrams',
    definition:
      'A phasor is a rotating vector that represents the magnitude and phase of a sinusoid at a given frequency.',
    purpose: 'To add sinusoidal quantities graphically instead of solving trigonometric equations.',
    principle:
      'All phasors rotate together at ω, so only their relative positions matter. VR is in phase with I, VL leads by 90°, VC lags by 90° and the supply voltage is their vector sum.',
    formula: 'V = VR + j(VL − VC)\nV = √(VR² + (VL − VC)²)\nφ = tan⁻¹((VL − VC)/VR)',
    symbols: [
      ['V', 'supply voltage phasor', 'V'],
      ['VR, VL, VC', 'component voltage phasors', 'V'],
      ['φ', 'phase angle', '°'],
    ],
    example:
      'VR = 100 V, VL = 80 V, VC = 30 V → V = √(100² + (80 − 30)²) = 111.8 V with φ = +26.6°.',
    application: 'Power system analysis, transformer phasor diagrams and AC machine studies.',
  },
];

export function lessonMarkup(topic) {
  if (!topic) return '';
  return `
    <div class="topic-body">
      <h3>${topic.title}</h3>

      <div class="topic-block">
        <h5>Definition</h5>
        <p>${topic.definition}</p>
      </div>

      <div class="topic-block">
        <h5>Purpose</h5>
        <p>${topic.purpose}</p>
      </div>

      <div class="topic-block">
        <h5>Working principle</h5>
        <p>${topic.principle}</p>
      </div>

      <div class="topic-block">
        <h5>Formula</h5>
        <code class="formula">${topic.formula}</code>
      </div>

      <div class="topic-block">
        <h5>Symbols and SI units</h5>
        <table class="sym-table">
          <tbody>
            ${topic.symbols.map(([symbol, meaning, unit]) => `<tr><td>${symbol}</td><td>${meaning}</td><td>${unit}</td></tr>`).join('')}
          </tbody>
        </table>
      </div>

      <div class="topic-block">
        <h5>Solved example</h5>
        <p>${topic.example}</p>
      </div>

      <div class="topic-block">
        <h5>Practical application</h5>
        <p>${topic.application}</p>
      </div>
    </div>`;
}
