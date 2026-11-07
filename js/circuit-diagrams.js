/**
 * Programmatic SVG circuit diagrams.
 * Every diagram uses standard electrical symbols, shows component values and
 * updates whenever the simulator parameters change.
 */

import { formatValue } from './calculations.js';

const W = 560;
const H = 220;

const BODY_WIDTH = { res: 64, ind: 80, cap: 24 };
const LABELS = { res: 'R', ind: 'L', cap: 'C' };

/* ------------------------------------------------------------ primitives -- */

function sourceSymbol(x, y) {
  return `
    <circle class="comp" cx="${x}" cy="${y}" r="26" />
    <path d="M${x - 12} ${y} C ${x - 6} ${y - 13}, ${x + 6} ${y - 13}, ${x + 12} ${y} C ${x + 6} ${y + 13}, ${x - 6} ${y + 13}, ${x - 12} ${y}" fill="none" stroke="#35D9FF" stroke-width="1.8" />
    <text x="${x}" y="${y + 44}" text-anchor="middle" class="lbl">AC source</text>
  `;
}

function resSymbol(cx, cy) {
  return `<rect class="comp" x="${cx - 32}" y="${cy - 13}" width="64" height="26" rx="3" />`;
}

function indSymbol(cx, cy) {
  const start = cx - 40;
  let d = `M${start} ${cy}`;
  for (let i = 0; i < 4; i += 1) d += ' a 10 10 0 0 1 20 0';
  return `<path class="comp" d="${d}" />`;
}

function capSymbol(cx, cy) {
  return `
    <line class="comp" x1="${cx - 5}" y1="${cy - 17}" x2="${cx - 5}" y2="${cy + 17}" stroke-width="3" />
    <line class="comp" x1="${cx + 5}" y1="${cy - 17}" x2="${cx + 5}" y2="${cy + 17}" stroke-width="3" />
  `;
}

function symbolFor(kind, cx, cy) {
  if (kind === 'res') return resSymbol(cx, cy);
  if (kind === 'ind') return indSymbol(cx, cy);
  return capSymbol(cx, cy);
}

function componentLabels(comp, cx, cy) {
  return `
    <text x="${cx}" y="${cy - 24}" text-anchor="middle" class="lbl">${LABELS[comp.kind]}${comp.index ? `<tspan class="val">${comp.index}</tspan>` : ''}</text>
    <text x="${cx}" y="${cy + 38}" text-anchor="middle" class="val">${comp.value || ''}</text>
  `;
}

function nodeDots(points) {
  return points
    .map(([x, y]) => `<circle class="node" cx="${x}" cy="${y}" r="2.6" />`)
    .join('');
}

function wrap(inner, label) {
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${label}" xmlns="http://www.w3.org/2000/svg">${inner}</svg>`;
}

/* --------------------------------------------------------------- builders -- */

function buildSeries(comps) {
  const topY = 62;
  const leftX = 64;
  const rightX = 496;
  const spanStart = 138;
  const spanEnd = 430;

  const total = comps.reduce((sum, c) => sum + BODY_WIDTH[c.kind], 0);
  const gap = (spanEnd - spanStart - total) / (comps.length + 1);

  let cursor = spanStart;
  const placed = comps.map((comp) => {
    const x = cursor + gap;
    cursor = x + BODY_WIDTH[comp.kind];
    return { ...comp, x, w: BODY_WIDTH[comp.kind] };
  });

  const segments = [];
  let prevEnd = leftX;
  placed.forEach((comp) => {
    segments.push(`M${prevEnd} ${topY} H${comp.x}`);
    prevEnd = comp.x + comp.w;
  });
  segments.push(`M${prevEnd} ${topY} H${rightX}`);

  const body = placed
    .map((comp) => {
      const cx = comp.x + comp.w / 2;
      return symbolFor(comp.kind, cx, topY) + componentLabels(comp, cx, topY);
    })
    .join('');

  return wrap(
    `
    ${segments.map((d) => `<path class="wire" d="${d}" />`).join('')}
    <path class="wire" d="M${rightX} ${topY} V168 H${leftX}" />
    <path class="wire" d="M${leftX} 168 V142" />
    <path class="wire" d="M${leftX} 90 V${topY}" />
    ${sourceSymbol(leftX, 116)}
    ${body}
    ${nodeDots([
      [leftX, topY],
      [rightX, topY],
      [rightX, 168],
      [leftX, 168],
    ])}
    `,
    'Circuit diagram',
  );
}

function buildParallel(comps) {
  const topY = 56;
  const botY = 184;
  const leftX = 108;
  const rightX = 468;
  const srcX = 64;

  const rows =
    comps.length === 1 ? [120] : comps.length === 2 ? [88, 152] : [78, 120, 162];

  const branches = comps
    .map((comp, index) => {
      const y = rows[index] ?? 120;
      const half = BODY_WIDTH[comp.kind] / 2;
      const cx = (leftX + rightX) / 2;
      return `
        <path class="wire" d="M${leftX} ${y} H${cx - half}" />
        <path class="wire" d="M${cx + half} ${y} H${rightX}" />
        ${symbolFor(comp.kind, cx, y)}
        ${componentLabels(comp, cx, y)}
      `;
    })
    .join('');

  const branchNodes = comps.flatMap((comp, index) => {
    const y = rows[index] ?? 120;
    return [
      [leftX, y],
      [rightX, y],
    ];
  });

  return wrap(
    `
    <path class="wire" d="M${leftX} ${topY} V${botY}" />
    <path class="wire" d="M${rightX} ${topY} V${botY}" />
    <path class="wire" d="M${leftX} ${topY} H${rightX}" />
    <path class="wire" d="M${leftX} ${botY} H${rightX}" />
    <path class="wire" d="M${srcX} 90 V${topY} H${leftX}" />
    <path class="wire" d="M${srcX} 142 V${botY} H${leftX}" />
    ${sourceSymbol(srcX, 116)}
    ${branches}
    ${nodeDots([[leftX, topY], [rightX, topY], [leftX, botY], [rightX, botY], ...branchNodes])}
    `,
    'Parallel circuit diagram',
  );
}

/* ------------------------------------------------------------------ public -- */

const TOPOLOGY = {
  'pure-r': ['series', [{ kind: 'res', key: 'R' }]],
  'pure-l': ['series', [{ kind: 'ind', key: 'L' }]],
  'pure-c': ['series', [{ kind: 'cap', key: 'C' }]],
  'series-rl': ['series', [{ kind: 'res', key: 'R' }, { kind: 'ind', key: 'L' }]],
  'series-rc': ['series', [{ kind: 'res', key: 'R' }, { kind: 'cap', key: 'C' }]],
  'series-rlc': [
    'series',
    [{ kind: 'res', key: 'R' }, { kind: 'ind', key: 'L' }, { kind: 'cap', key: 'C' }],
  ],
  'parallel-rl': ['parallel', [{ kind: 'res', key: 'R' }, { kind: 'ind', key: 'L' }]],
  'parallel-rc': ['parallel', [{ kind: 'res', key: 'R' }, { kind: 'cap', key: 'C' }]],
  'parallel-rlc': [
    'parallel',
    [{ kind: 'res', key: 'R' }, { kind: 'ind', key: 'L' }, { kind: 'cap', key: 'C' }],
  ],
};

/** Human readable values for each component, e.g. { R: '100 Ω' }. */
export function diagramValues(params = {}) {
  const units = { R: 'Ω', L: 'mH', C: 'µF' };
  const values = {};
  Object.keys(units).forEach((key) => {
    if (params[key] === undefined || params[key] === null) return;
    values[key] = `${formatValue(params[key], params[key] % 1 === 0 ? 0 : 2)} ${units[key]}`;
  });
  return values;
}

/**
 * Return SVG markup for one of the supported circuit types.
 * @param {string} type  one of pure-r, pure-l, pure-c, series-rl, series-rc,
 *                       series-rlc, parallel-rl, parallel-rc, parallel-rlc
 * @param {object} params simulator parameters (UI units)
 */
export function schematicSVG(type, params = {}) {
  const entry = TOPOLOGY[type] || TOPOLOGY['series-rlc'];
  const [topology, comps] = entry;
  const values = diagramValues(params);
  const withValues = comps.map((comp) => ({ ...comp, value: values[comp.key] || '' }));
  return topology === 'series' ? buildSeries(withValues) : buildParallel(withValues);
}

/** Compact phasor-style diagram of the voltage/current relationship. */
export function phaseRelationshipSVG(type) {
  const isRl = type === 'series-rl';
  const isRc = type === 'series-rc';
  const label = isRl ? 'I lags V by φ' : isRc ? 'I leads V by φ' : 'I and V in phase at resonance';
  const current = isRl
    ? `<path d="M90 110 L250 110" stroke="#34D399" stroke-width="2" marker-end="url(#arrow-g)" />`
    : isRc
      ? `<path d="M90 110 L250 40" stroke="#34D399" stroke-width="2" marker-end="url(#arrow-g)" />`
      : `<path d="M90 110 L250 110" stroke="#34D399" stroke-width="2" marker-end="url(#arrow-g)" />`;
  const voltage = isRl
    ? `<path d="M90 110 L250 30" stroke="#35D9FF" stroke-width="2" marker-end="url(#arrow-c)" />`
    : isRc
      ? `<path d="M90 110 L250 30" stroke="#35D9FF" stroke-width="2" marker-end="url(#arrow-c)" />`
      : `<path d="M90 110 L250 110" stroke="#35D9FF" stroke-width="2" stroke-dasharray="6 4" marker-end="url(#arrow-c)" />`;

  return `<svg viewBox="0 0 300 160" role="img" aria-label="${label}" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <marker id="arrow-c" markerWidth="7" markerHeight="7" refX="5" refY="3" orient="auto"><path d="M0 0 L6 3 L0 6 z" fill="#35D9FF" /></marker>
      <marker id="arrow-g" markerWidth="7" markerHeight="7" refX="5" refY="3" orient="auto"><path d="M0 0 L6 3 L0 6 z" fill="#34D399" /></marker>
    </defs>
    <path d="M90 110 H250" stroke="rgba(154,169,194,.3)" stroke-width="1" stroke-dasharray="3 3" />
    <path d="M90 110 V30" stroke="rgba(154,169,194,.3)" stroke-width="1" stroke-dasharray="3 3" />
    ${voltage}
    ${current}
    <text x="258" y="34" class="lbl" fill="#35D9FF">V</text>
    <text x="258" y="114" class="lbl" fill="#34D399">I</text>
    <text x="90" y="140" class="lbl">${label}</text>
  </svg>`;
}
