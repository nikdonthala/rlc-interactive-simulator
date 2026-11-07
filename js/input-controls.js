/**
 * Synchronised slider + numeric input controls.
 * The slider and the number field always stay in step, and every change
 * fires a single onChange(key, value, allValues) callback.
 */

import { PARAM_LIMITS } from './calculations.js';
import { clamp } from './ui.js';

const META = {
  R: { label: 'Resistance', symbol: 'R', unit: 'Ω' },
  L: { label: 'Inductance', symbol: 'L', unit: 'mH' },
  C: { label: 'Capacitance', symbol: 'C', unit: 'µF' },
  V: { label: 'Supply voltage', symbol: 'V', unit: 'V' },
  f: { label: 'Frequency', symbol: 'f', unit: 'Hz' },
};

/** HTML for one control row. */
export function controlMarkup(key, value) {
  const meta = META[key];
  const limits = PARAM_LIMITS[key];
  const id = `ctl-${key}-${Math.random().toString(36).slice(2, 8)}`;
  const decimals = Number.isInteger(value) ? 0 : 3;
  return `
    <div class="control" data-control="${key}">
      <div class="control-head">
        <label for="${id}-num">${meta.label} <span class="sym">${meta.symbol}</span></label>
        <div class="value-box">
          <input
            type="number"
            id="${id}-num"
            data-num="${key}"
            value="${Number(value).toFixed(decimals)}"
            min="${limits.min}"
            max="${limits.max}"
            step="${limits.step}"
            inputmode="decimal"
            aria-label="${meta.label} in ${meta.unit}"
          />
          <span class="unit">${meta.unit}</span>
        </div>
      </div>
      <input
        type="range"
        data-range="${key}"
        min="${limits.min}"
        max="${limits.max}"
        step="${limits.step}"
        value="${clamp(Number(value), limits.min, limits.max)}"
        aria-label="${meta.label} slider"
      />
      <div class="control-scale">
        <span>${limits.min} ${meta.unit}</span>
        <span>${limits.max} ${meta.unit}</span>
      </div>
    </div>`;
}

/**
 * Mount a synchronised control group.
 *
 * @param {HTMLElement} host      container element
 * @param {object} options
 * @param {string[]} options.keys controls to render, in order
 * @param {object} options.values initial values keyed by parameter name
 * @param {(key:string, value:number, all:object)=>void} options.onChange
 * @returns {{ setValues:(partial:object)=>void, getValues:()=>object, destroy:()=>void }}
 */
export function mountControls(host, { keys, values, onChange }) {
  const state = { ...values };
  const listeners = [];

  host.innerHTML = keys
    .filter((key) => META[key])
    .map((key) => controlMarkup(key, state[key]))
    .join('');

  const emit = (key, value) => {
    state[key] = value;
    if (typeof onChange === 'function') onChange(key, value, { ...state });
  };

  const elements = keys
    .filter((key) => META[key])
    .map((key) => ({
      key,
      range: host.querySelector(`[data-range="${key}"]`),
      num: host.querySelector(`[data-num="${key}"]`),
    }))
    .filter((entry) => entry.range && entry.num);

  const apply = (entry, rawValue, fromRange) => {
    const limits = PARAM_LIMITS[entry.key];
    const parsed = Number(rawValue);
    if (!Number.isFinite(parsed)) return;
    const value = Math.round(clamp(parsed, limits.min, limits.max) * 1000) / 1000;

    if (fromRange) {
      entry.num.value = String(value);
    } else {
      entry.range.value = String(value);
    }
    if (!fromRange) entry.num.value = String(value);
    emit(entry.key, value);
  };

  elements.forEach((entry) => {
    const onRange = () => apply(entry, entry.range.value, true);
    const onNumberInput = () => apply(entry, entry.num.value, false);
    const onNumberBlur = () => {
      const limits = PARAM_LIMITS[entry.key];
      const parsed = Number(entry.num.value);
      const safe = Number.isFinite(parsed) ? clamp(parsed, limits.min, limits.max) : state[entry.key];
      entry.num.value = String(Math.round(safe * 1000) / 1000);
      entry.range.value = String(safe);
      emit(entry.key, Math.round(safe * 1000) / 1000);
    };

    entry.range.addEventListener('input', onRange);
    entry.num.addEventListener('input', onNumberInput);
    entry.num.addEventListener('blur', onNumberBlur);
    listeners.push(() => {
      entry.range.removeEventListener('input', onRange);
      entry.num.removeEventListener('input', onNumberInput);
      entry.num.removeEventListener('blur', onNumberBlur);
    });
  });

  return {
    setValues(partial) {
      Object.entries(partial || {}).forEach(([key, value]) => {
        const entry = elements.find((e) => e.key === key);
        if (!entry) return;
        const limits = PARAM_LIMITS[key];
        const safe = clamp(Number(value), limits.min, limits.max);
        state[key] = safe;
        entry.num.value = String(Math.round(safe * 1000) / 1000);
        entry.range.value = String(safe);
      });
    },
    getValues() {
      return { ...state };
    },
    destroy() {
      listeners.forEach((off) => off());
      host.innerHTML = '';
    },
  };
}

export const PARAM_META = META;
