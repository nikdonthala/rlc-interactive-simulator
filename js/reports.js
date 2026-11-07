/**
 * CSV export and print-friendly experiment reports (print → save as PDF).
 */

import { formatValue, formatAngle, formatPF } from './calculations.js';
import { downloadFile } from './ui.js';

export function buildCSV({ experiment, readings }) {
  const cols = experiment.columns;
  const header = cols.map((c) => `"${c.label}"`).join(',');
  const lines = readings.map((row, index) =>
    cols
      .map((col) => {
        if (col.key === 'index') return index + 1;
        const value = row[col.key];
        if (value === undefined || value === null || Number.isNaN(value)) return '';
        return Number.isFinite(value) ? Number(value).toFixed(col.digits ?? 3) : '';
      })
      .join(','),
  );

  return ['\uFEFF' + header, ...lines].join('\r\n');
}

export function downloadExperimentCSV({ experiment, readings }) {
  const csv = buildCSV({ experiment, readings });
  const stamp = new Date().toISOString().slice(0, 10);
  downloadFile(`rlc-lab-${experiment.id}-observations-${stamp}.csv`, csv, 'text/csv;charset=utf-8');
}

const PROJECT_TITLE =
  'Design and Development of a Software-Based Interactive AC Circuit Simulator for Analysis of RL, RC and RLC Circuits';

export function printExperimentReport({ experiment, readings, params, result }) {
  const existing = document.querySelector('.print-report');
  if (existing) existing.remove();

  const node = document.createElement('div');
  node.className = 'print-report';

  const paramRows = experiment.inputs
    .map(({ label, unit, key }) => `<tr><th>${label}</th><td>${formatValue(params[key], 2)} ${unit}</td></tr>`)
    .join('');

  const tableHead = experiment.columns.map((c) => `<th>${c.label}</th>`).join('');
  const tableBody = readings
    .map(
      (row, index) =>
        `<tr>${experiment.columns
          .map((col) => {
            if (col.key === 'index') return `<td>${index + 1}</td>`;
            const value = row[col.key];
            const text = Number.isFinite(value) ? Number(value).toFixed(col.digits ?? 2) : '—';
            return `<td>${text}</td>`;
          })
          .join('')}</tr>`,
    )
    .join('');

  node.innerHTML = `
    <h1>${PROJECT_TITLE}</h1>
    <p class="pr-sub">RLC Circuit Interactive Simulator · BEE Unit II · Laboratory Experiment 6</p>

    <p><strong>Experiment:</strong> ${experiment.title}</p>
    <p><strong>Date:</strong> ${new Date().toLocaleString()}</p>

    <h2>Aim</h2>
    <p>${experiment.aim}</p>

    <h2>Theory</h2>
    <p>${experiment.theory}</p>

    <h2>Formulas used</h2>
    <p class="pr-formula">${experiment.formulas.join('<br />')}</p>

    <h2>Input parameters</h2>
    <table><tbody>${paramRows}</tbody></table>

    <h2>Observation table (simulated)</h2>
    ${
      readings.length
        ? `<table><thead><tr>${tableHead}</tr></thead><tbody>${tableBody}</tbody></table>`
        : '<p>No observations were recorded.</p>'
    }

    <h2>Result</h2>
    <p>${
      result?.ok
        ? `For the present settings the calculated impedance is ${formatValue(result.Z, 2)} Ω, the RMS current is
           ${formatValue(result.I, 3)} A, the phase angle is ${formatAngle(result.phiDeg)} and the power factor is
           ${formatPF(result.pf)}. Real power = ${formatValue(result.P, 2)} W, reactive power =
           ${formatValue(result.Q, 2)} VAR and apparent power = ${formatValue(result.S, 2)} VA.`
        : 'The present parameter set is invalid, so no result is reported.'
    }</p>

    <h2>Conclusion</h2>
    <p>${experiment.conclusion}</p>

    <p class="pr-note">
      <strong>Declaration:</strong> all observations in this report are theoretical values calculated from fundamental
      AC circuit equations inside a web browser. No physical components or measuring instruments were used, and these
      values must not be presented as laboratory measurements.
    </p>`;

  document.body.appendChild(node);

  const cleanup = () => {
    window.setTimeout(() => node.remove(), 400);
    window.removeEventListener('afterprint', cleanup);
  };
  window.addEventListener('afterprint', cleanup);

  window.setTimeout(() => {
    window.print();
    window.setTimeout(() => node.remove(), 4000);
  }, 120);
}
