/**
 * Plotly helpers — one consistent dark scientific theme for every chart.
 */

import Plotly from 'plotly.js-dist-min';
import { mergeDeep } from './ui.js';

const FONT = { family: 'Inter, system-ui, sans-serif', size: 11, color: '#9AA9C2' };

export const PALETTE = {
  cyan: '#35D9FF',
  blue: '#3485FF',
  violet: '#9B7CFF',
  amber: '#FBBF24',
  green: '#34D399',
  red: '#F87171',
  pink: '#F472B6',
  muted: '#7E8CA6',
};

function axis(title) {
  return {
    title: { text: title, font: { ...FONT, size: 11 }, standoff: 10 },
    gridcolor: 'rgba(154,169,194,0.12)',
    zerolinecolor: 'rgba(154,169,194,0.22)',
    linecolor: 'rgba(154,169,194,0.18)',
    tickcolor: 'rgba(154,169,194,0.18)',
    tickfont: FONT,
    automargin: true,
  };
}

export function baseLayout(extra = {}) {
  return mergeDeep(
    {
      paper_bgcolor: 'rgba(0,0,0,0)',
      plot_bgcolor: 'rgba(0,0,0,0)',
      font: FONT,
      margin: { l: 62, r: 22, t: 16, b: 48 },
      hovermode: 'x unified',
      hoverlabel: {
        bgcolor: 'rgba(11,19,36,0.96)',
        bordercolor: 'rgba(53,217,255,0.35)',
        font: { ...FONT, size: 11.5, color: '#E7F1FF' },
      },
      legend: {
        orientation: 'h',
        y: 1.12,
        x: 0,
        font: { ...FONT, size: 10.5 },
        bgcolor: 'rgba(0,0,0,0)',
      },
      xaxis: axis(''),
      yaxis: axis(''),
      showlegend: true,
    },
    extra,
  );
}

/**
 * Build a Plotly trace.
 */
export function lineTrace(x, y, { name = '', color = PALETTE.cyan, dash = 'solid', width = 2, fill, hovertemplate } = {}) {
  return {
    x,
    y,
    type: 'scatter',
    mode: 'lines',
    name,
    line: { color, width, dash, shape: 'spline', smoothing: 0.4 },
    fill: fill || 'none',
    fillcolor: fill ? (fill === 'tozeroy' ? 'rgba(53,217,255,0.08)' : fill) : undefined,
    hovertemplate: hovertemplate || `${name ? `${name}: ` : ''}%{y:.4~f}<extra></extra>`,
  };
}

export function markerTrace(x, y, { name = '', color = PALETTE.amber, symbol = 'circle', size = 9, text } = {}) {
  return {
    x,
    y,
    type: 'scatter',
    mode: 'markers+text',
    name,
    text: text || undefined,
    textposition: 'top center',
    textfont: { ...FONT, size: 10, color },
    marker: { color, size, symbol, line: { color: '#0B1324', width: 2 } },
    hovertemplate: `${name ? `${name}: ` : ''}%{x:.2f}, %{y:.2f}<extra></extra>`,
  };
}

/**
 * Redraws are coalesced: during a slider drag at most one Plotly.react runs per
 * interval, always with the latest payload. This keeps interaction smooth on
 * ordinary laptops without delaying the first paint noticeably.
 */
const pendingRenders = new WeakMap();
const RENDER_INTERVAL = 55;

export function renderPlot(element, traces, layout = {}, config = {}) {
  if (!element) return Promise.resolve();

  const entry = pendingRenders.get(element) || { timer: 0, payload: null };
  entry.payload = { traces, layout, config };
  pendingRenders.set(element, entry);
  if (entry.timer) return Promise.resolve();

  entry.timer = window.setTimeout(() => {
    entry.timer = 0;
    const payload = entry.payload;
    if (!payload || !element.isConnected) return;
    Plotly.react(element, payload.traces, baseLayout(payload.layout), {
      responsive: true,
      displaylogo: false,
      displayModeBar: false,
      ...payload.config,
    }).catch(() => {
      /* rendering must never break the page — the chart area simply stays empty */
    });
  }, RENDER_INTERVAL);

  return Promise.resolve();
}

export function disposePlot(element) {
  if (!element) return;
  const entry = pendingRenders.get(element);
  if (entry && entry.timer) {
    window.clearTimeout(entry.timer);
    entry.timer = 0;
  }
  pendingRenders.delete(element);
  try {
    Plotly.purge(element);
  } catch (error) {
    /* ignore */
  }
}

export { Plotly };
