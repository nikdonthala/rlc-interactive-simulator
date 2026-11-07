/**
 * Plotly helpers — one consistent, light "forest laboratory" theme for every
 * chart: alabaster/white plot areas, dark slate green primary series, moss
 * green secondary series and deep jungle green markers.
 */

import Plotly from 'plotly.js-dist-min';
import { mergeDeep } from './ui.js';

const FONT = { family: 'Inter, system-ui, sans-serif', size: 11, color: '#68756B' };

export const PALETTE = {
  primary: '#2D5A4A',
  accent: '#7BA05B',
  deep: '#0D4C3C',
  amber: '#A9761F',
  green: '#2F7D5E',
  red: '#B4453A',
  muted: '#8A968D',
  /* aliases so existing modules keep their series colours */
  cyan: '#2D5A4A',
  blue: '#0D4C3C',
  violet: '#7BA05B',
  pink: '#B4453A',
};

function axis(title) {
  return {
    title: { text: title, font: { ...FONT, size: 11 }, standoff: 10 },
    gridcolor: 'rgba(38,53,46,0.10)',
    zerolinecolor: 'rgba(38,53,46,0.18)',
    linecolor: 'rgba(38,53,46,0.16)',
    tickcolor: 'rgba(38,53,46,0.16)',
    tickfont: { ...FONT, color: '#4F5C53' },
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
        bgcolor: '#FFFFFF',
        bordercolor: '#DEDCD2',
        font: { ...FONT, size: 11.5, color: '#26352E' },
      },
      legend: {
        orientation: 'h',
        y: 1.12,
        x: 0,
        font: { ...FONT, size: 10.5, color: '#4F5C53' },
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
 * Build a Plotly line trace.
 */
export function lineTrace(x, y, { name = '', color = PALETTE.primary, dash = 'solid', width = 2, fill, hovertemplate } = {}) {
  return {
    x,
    y,
    type: 'scatter',
    mode: 'lines',
    name,
    line: { color, width, dash, shape: 'spline', smoothing: 0.4 },
    fill: fill || 'none',
    fillcolor: fill ? (fill === 'tozeroy' ? 'rgba(123,160,91,0.12)' : fill) : undefined,
    hovertemplate: hovertemplate || `${name ? `${name}: ` : ''}%{y:.4~f}<extra></extra>`,
  };
}

export function markerTrace(x, y, { name = '', color = PALETTE.deep, symbol = 'circle', size = 9, text } = {}) {
  return {
    x,
    y,
    type: 'scatter',
    mode: 'markers+text',
    name,
    text: text || undefined,
    textposition: 'top center',
    textfont: { ...FONT, size: 10, color },
    marker: { color, size, symbol, line: { color: '#FFFFFF', width: 2 } },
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
