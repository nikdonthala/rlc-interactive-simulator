/**
 * Phasor diagram drawing for a series RLC circuit (current-reference frame).
 * I is the reference phasor at 0°, VR is in phase with I, VL leads by 90°,
 * VC lags by 90° and the supply voltage V leads I by the circuit phase angle φ.
 */

import { formatValue } from './calculations.js';

const CX = 190;
const CY = 170;
const R_MAX = 128;

export function phasorDiagramSVG(result) {
  if (!result?.ok) {
    return '<div class="empty-state">Enter valid circuit parameters to display the phasor diagram.</div>';
  }

  const { VR, VL, VC, V, I, phiDeg } = result;
  const maxV = Math.max(V, VR, VL, VC, 1e-9);
  const unit = R_MAX / maxV;
  const currentLen = R_MAX * 0.62;

  const point = (angleDeg, length) => {
    const rad = (angleDeg * Math.PI) / 180;
    return [CX + Math.cos(rad) * length, CY - Math.sin(rad) * length];
  };

  const arrow = (from, to, color, width, dash = '') =>
    `<line x1="${from[0]}" y1="${from[1]}" x2="${to[0]}" y2="${to[1]}" stroke="${color}" stroke-width="${width}" ${
      dash ? `stroke-dasharray="${dash}"` : ''
    } stroke-linecap="round" />`;

  const dot = (p, color) => `<circle cx="${p[0]}" cy="${p[1]}" r="2.8" fill="${color}" />`;

  const vr = point(0, Math.max(0, VR * unit));
  const vl = point(90, Math.max(0, VL * unit));
  const vc = point(-90, Math.max(0, VC * unit));
  const v = point(phiDeg, Math.max(0, V * unit));
  const iEnd = point(0, currentLen);

  const label = (p, text, color, dx = 8, dy = 4) =>
    `<text x="${p[0] + dx}" y="${p[1] + dy}" fill="${color}" style="font-size:10.5px">${text}</text>`;

  const phiArcR = 40;
  const arcEnd = point(phiDeg, phiArcR);
  const sweep = phiDeg >= 0 ? 0 : 1;

  return `
  <svg viewBox="0 0 380 300" role="img" aria-label="Phasor diagram of a series RLC circuit" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <marker id="ph-cyan" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0 0 L7 3 L0 6 z" fill="#2d5a4a" /></marker>
      <marker id="ph-amber" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0 0 L7 3 L0 6 z" fill="#7ba05b" /></marker>
      <marker id="ph-violet" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0 0 L7 3 L0 6 z" fill="#a9761f" /></marker>
      <marker id="ph-blue" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0 0 L7 3 L0 6 z" fill="#0d4c3c" /></marker>
      <marker id="ph-green" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0 0 L7 3 L0 6 z" fill="#1b6b52" /></marker>
    </defs>

    <line x1="${CX - 150}" y1="${CY}" x2="${CX + 150}" y2="${CY}" stroke="rgba(38,53,46,.22)" stroke-width="1" />
    <line x1="${CX}" y1="${CY - 150}" x2="${CX}" y2="${CY + 60}" stroke="rgba(38,53,46,.22)" stroke-width="1" />
    <text x="${CX + 140}" y="${CY - 8}" fill="#68756b" style="font-size:9px">real</text>
    <text x="${CX + 6}" y="${CY - 138}" fill="#68756b" style="font-size:9px">+j</text>

    ${arrow([CX, CY], [CX + 120, CY], '#2d5a4a', 2, '5 4').replace('/>', ' marker-end="url(#ph-cyan)" />')}
    ${arrow([CX, CY], vl, '#7ba05b', 2).replace('/>', ' marker-end="url(#ph-amber)" />')}
    ${arrow([CX, CY], vc, '#a9761f', 2).replace('/>', ' marker-end="url(#ph-violet)" />')}
    ${arrow([CX, CY], v, '#0d4c3c', 3).replace('/>', ' marker-end="url(#ph-blue)" />')}
    ${arrow([CX, CY], iEnd, '#1b6b52', 2).replace('/>', ' marker-end="url(#ph-green)" />')}

    ${dot([CX, CY], '#2d5a4a')}
    ${dot(vr, '#2d5a4a')}
    ${dot(vl, '#7ba05b')}
    ${dot(vc, '#a9761f')}
    ${dot(v, '#0d4c3c')}
    ${dot(iEnd, '#1b6b52')}

    ${label(vr, `V_R = ${formatValue(VR, 1)} V`, '#2d5a4a', 6, -8)}
    ${label(vl, `V_L = ${formatValue(VL, 1)} V`, '#7ba05b', 6, -6)}
    ${label(vc, `V_C = ${formatValue(VC, 1)} V`, '#a9761f', 6, 14)}
    ${label(v, `V = ${formatValue(V, 1)} V`, '#0d4c3c', 6, -8)}
    ${label(iEnd, `I = ${formatValue(I, 3)} A (reference)`, '#1b6b52', -10, 18)}

    <path d="M ${CX + phiArcR} ${CY} A ${phiArcR} ${phiArcR} 0 0 ${sweep} ${arcEnd[0]} ${arcEnd[1]}"
      fill="none" stroke="#1b6b52" stroke-width="1.1" stroke-dasharray="3 3" />
    <text x="${CX + phiArcR + 4}" y="${CY - 8}" fill="#1b6b52" style="font-size:9.5px">φ = ${phiDeg.toFixed(2)}°</text>

    <g style="font-size:9.5px">
      <rect x="14" y="14" width="9" height="9" fill="#2d5a4a" rx="2" />
      <text x="28" y="22" fill="#68756b">V_R</text>
      <rect x="62" y="14" width="9" height="9" fill="#7ba05b" rx="2" />
      <text x="76" y="22" fill="#68756b">V_L</text>
      <rect x="110" y="14" width="9" height="9" fill="#a9761f" rx="2" />
      <text x="124" y="22" fill="#68756b">V_C</text>
      <rect x="158" y="14" width="9" height="9" fill="#0d4c3c" rx="2" />
      <text x="172" y="22" fill="#68756b">V</text>
      <rect x="196" y="14" width="9" height="9" fill="#1b6b52" rx="2" />
      <text x="210" y="22" fill="#68756b">I</text>
    </g>
  </svg>`;
}
