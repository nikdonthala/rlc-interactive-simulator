/**
 * Thin, defensive wrapper around localStorage.
 * Every failure (private mode, quota, disabled storage) degrades gracefully.
 */

const PREFIX = 'rlc-sim:v1:';

export const STORAGE_KEYS = {
  params: 'params',
  lab: 'lab',
  prefs: 'prefs',
  history: 'history',
};

export function isStorageAvailable() {
  try {
    const probe = `${PREFIX}__probe__`;
    window.localStorage.setItem(probe, '1');
    window.localStorage.removeItem(probe);
    return true;
  } catch (error) {
    return false;
  }
}

export function saveValue(key, value) {
  try {
    window.localStorage.setItem(PREFIX + key, JSON.stringify(value));
    return true;
  } catch (error) {
    return false;
  }
}

export function loadValue(key, fallback = null) {
  try {
    const raw = window.localStorage.getItem(PREFIX + key);
    if (raw === null) return fallback;
    return JSON.parse(raw);
  } catch (error) {
    return fallback;
  }
}

export function removeValue(key) {
  try {
    window.localStorage.removeItem(PREFIX + key);
    return true;
  } catch (error) {
    return false;
  }
}

export function clearAllSaved() {
  try {
    const keys = [];
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const key = window.localStorage.key(i);
      if (key && key.startsWith(PREFIX)) keys.push(key);
    }
    keys.forEach((key) => window.localStorage.removeItem(key));
    return true;
  } catch (error) {
    return false;
  }
}
