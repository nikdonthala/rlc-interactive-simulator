/**
 * Shared UI helpers: icon rendering, toasts, escaping, formatting and small builders.
 */

import {
  createIcons,
  LayoutDashboard,
  BookOpen,
  Activity,
  GitFork,
  Radio,
  Waves,
  Compass,
  FlaskConical,
  Info,
  Menu,
  RotateCcw,
  GraduationCap,
  Play,
  Pause,
  Save,
  Download,
  Printer,
  Trash2,
  Check,
  X,
  AlertTriangle,
  ArrowRight,
  Lightbulb,
  Target,
  ExternalLink,
  Sparkles,
  Gauge,
  Calculator,
  Zap,
  Table,
  SlidersHorizontal,
  TrendingUp,
  Sigma,
  Layers,
  ListChecks,
  RefreshCw,
  FileText,
  ChevronRight,
} from 'lucide';

const ICONS = {
  LayoutDashboard,
  BookOpen,
  Activity,
  GitFork,
  Radio,
  Waves,
  Compass,
  FlaskConical,
  Info,
  Menu,
  RotateCcw,
  GraduationCap,
  Play,
  Pause,
  Save,
  Download,
  Printer,
  Trash2,
  Check,
  X,
  AlertTriangle,
  ArrowRight,
  Lightbulb,
  Target,
  ExternalLink,
  Sparkles,
  Gauge,
  Calculator,
  Zap,
  Table,
  SlidersHorizontal,
  TrendingUp,
  Sigma,
  Layers,
  ListChecks,
  RefreshCw,
  FileText,
  ChevronRight,
};

/** Replace every <i data-lucide="name"> placeholder with an inline SVG. */
export function refreshIcons() {
  try {
    createIcons({ icons: ICONS, attrs: { 'stroke-width': 1.8, 'aria-hidden': 'true' } });
  } catch (error) {
    /* icon rendering must never break the app */
  }
}

/** Icon placeholder markup for template strings. */
export function icon(name) {
  return `<i data-lucide="${name}"></i>`;
}

export function escapeHTML(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Non-blocking notification. */
export function toast(message, type = 'info') {
  const stack = document.getElementById('toast-stack');
  if (!stack) return;
  const node = document.createElement('div');
  node.className = `toast ${type}`;
  const iconName = type === 'ok' ? 'check' : type === 'err' ? 'alert-triangle' : 'info';
  node.innerHTML = `${icon(iconName)}<span>${escapeHTML(message)}</span>`;
  stack.appendChild(node);
  refreshIcons();
  window.setTimeout(() => {
    node.style.transition = 'opacity .2s ease, transform .2s ease';
    node.style.opacity = '0';
    node.style.transform = 'translateY(6px)';
    window.setTimeout(() => node.remove(), 240);
  }, 3600);
}

export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

/** Debounce helper used by sliders and resize handlers. */
export function debounce(fn, wait = 120) {
  let handle = null;
  return (...args) => {
    window.clearTimeout(handle);
    handle = window.setTimeout(() => fn(...args), wait);
  };
}

export function downloadFile(filename, content, mime = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

/** Small readout card used across the simulators. */
export function readout(label, value, unit = '', extraClass = '') {
  return `
    <div class="readout ${extraClass}">
      <span class="k">${label}</span>
      <span class="v">${value}${unit ? `<small>${unit}</small>` : ''}</span>
    </div>`;
}

export function natureBadge(nature) {
  const map = {
    inductive: 'Inductive',
    capacitive: 'Capacitive',
    resistive: 'Resistive',
    invalid: 'Invalid input',
  };
  return `<span class="badge-nature ${nature}">${map[nature] || nature}</span>`;
}

export function errorBox(errors) {
  return `
    <div class="error-box">
      ${icon('alert-triangle')}
      <div>
        <strong>Check the input values</strong>
        <ul>${errors.map((e) => `<li>${escapeHTML(e)}</li>`).join('')}</ul>
      </div>
    </div>`;
}

export function emptyState(message) {
  return `<div class="empty-state">${escapeHTML(message)}</div>`;
}

/** Deep-ish merge used for Plotly layouts. */
export function mergeDeep(target, source) {
  const out = { ...target };
  Object.keys(source || {}).forEach((key) => {
    const value = source[key];
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      out[key] = mergeDeep(target[key] || {}, value);
    } else {
      out[key] = value;
    }
  });
  return out;
}
