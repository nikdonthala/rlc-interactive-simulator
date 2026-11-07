/**
 * Power triangle rendering.
 * Horizontal side = real power P (W), vertical side = reactive power Q (VAR),
 * hypotenuse = apparent power S (VA), enclosed angle = phase angle φ.
 * Q is drawn upwards for inductive loads and downwards for capacitive loads.
 */

import { formatValue, formatAngle } from './calculations.js';

export function powerTriangleSVG(result) {
  const P = Number(result?.P) || 0;
  const Q = Number(result?.Q) || 0;
  const S = Number(result?.S) || 0;
  const phi = Number(result?.phiDeg) || 0;

  const largest = Math.max(Math.abs(P), Math.abs(Q), S * 0.001, 1e-9);
  const maxLen = 168;
  const scale = maxLen / largest;
  const pLen = Math.max(P > 0 ? 4 : 0, Math.abs(P) * scale);
  const qLen = Math.max(Q !== 0 ? 4 : 0, Math.abs(Q) * scale);

  const ox = 56;
  const oy = 118;
  const px = ox + pLen;
  const qy = Q >= 0 ? oy - qLen : oy + qLen;
  const inductive = Q >= 0;
  const qColor = inductive ? '#FBBF24' : '#9B7CFF';
  const qText = inductive ? 'Q (VAR, inductive)' : 'Q (VAR, capacitive)';

  const arcRadius = 34;
  const arcEnd = [ox + arcRadius * Math.cos((phi * Math.PI) / 180), oy - arcRadius * Math.sin((phi * Math.PI) / 180)];
  const largeArc = Math.abs(phi) > 180 ? 1 : 0;
  const sweep = phi >= 0 ? 0 : 1;

  return `
  <svg viewBox="0 0 320 210" role="img" aria-label="Power triangle: P, Q and S" xmlns="http://www.w3.org/2000/svg">
    <text x="16" y="18" class="lbl" fill="#9AA9C2" style="font-size:10px;letter-spacing:.08em">POWER TRIANGLE</text>

    <line x1="${ox}" y1="${oy}" x2="${px}" y2="${oy}" stroke="#35D9FF" stroke-width="2.4" />
    <line x1="${px}" y1="${oy}" x2="${px}" y2="${qy}" stroke="${qColor}" stroke-width="2.4" />
    <line x1="${ox}" y1="${oy}" x2="${px}" y2="${qy}" stroke="#3485FF" stroke-width="2.8" />

    <path d="M${px} ${oy} l ${Q >= 0 ? -9 : -9} ${Q >= 0 ? 9 : 0} l 9 ${Q >= 0 ? 9 : 0}" fill="none" stroke="rgba(154,169,194,.4)" stroke-width="1" />

    <path d="M ${ox + arcRadius} ${oy} A ${arcRadius} ${arcRadius} 0 ${largeArc} ${sweep} ${arcEnd[0]} ${arcEnd[1]}"
      fill="none" stroke="#34D399" stroke-width="1.2" stroke-dasharray="3 3" />
    <text x="${ox + arcRadius + 6}" y="${oy - 6}" class="lbl" fill="#34D399" style="font-size:10px">φ ${formatAngle(phi, 2)}</text>

    <circle cx="${ox}" cy="${oy}" r="3" fill="#35D9FF" />
    <circle cx="${px}" cy="${oy}" r="2.6" fill="${qColor}" />
    <circle cx="${px}" cy="${qy}" r="2.6" fill="#3485FF" />

    <text x="${ox + pLen / 2}" y="${oy + 22}" text-anchor="middle" class="lbl" fill="#35D9FF">P = ${formatValue(P, 2)} W</text>
    <text x="${px + 10}" y="${(oy + qy) / 2}" class="lbl" fill="${qColor}" style="font-size:10px">${qText}</text>
    <text x="${ox + pLen * 0.42}" y="${oy - qLen * 0.42 - 8}" text-anchor="middle" class="lbl" fill="#3485FF">S = ${formatValue(S, 2)} VA</text>
    <text x="${ox}" y="${oy + 46}" class="lbl" fill="#9AA9C2" style="font-size:10px">S² = P² + Q²</text>
  </svg>`;
}

/** Compact textual summary used on the dashboard and lab. */
export function powerSummary(result) {
  if (!result?.ok) return '';
  const kind = result.Q > 0 ? 'inductive' : result.Q < 0 ? 'capacitive' : 'resistive';
  return `${formatValue(result.P, 2)} W real, ${formatValue(result.Q, 2)} VAR ${kind}, ${formatValue(result.S, 2)} VA apparent at PF ${result.pf.toFixed(3)}.`;
}
