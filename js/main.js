/**
 * Application bootstrap.
 */

import '../css/style.css';
import '../css/dashboard.css';
import '../css/simulator.css';
import '../css/laboratory.css';
import '../css/responsive.css';

import { createRouter } from './navigation.js';
import { refreshIcons, toast } from './ui.js';
import { clearAllSaved, isStorageAvailable } from './storage.js';

const view = document.getElementById('view');
const titleEl = document.getElementById('page-title');
const subtitleEl = document.getElementById('page-subtitle');
const sidebar = document.getElementById('sidebar');
const scrim = document.getElementById('sidebar-scrim');
const menuBtn = document.getElementById('menu-btn');

const router = createRouter({
  view,
  titleEl,
  subtitleEl,
  sidebar,
  scrim,
  menuBtn,
});

router.start();
refreshIcons();

if (!isStorageAvailable()) {
  toast('Local storage is blocked — saved settings and observations will not persist.', 'err');
}

const resetButton = document.getElementById('reset-all');
if (resetButton) {
  resetButton.addEventListener('click', () => {
    clearAllSaved();
    toast('Saved settings, observations and preferences cleared.', 'ok');
    window.location.reload();
  });
}

/* Expose a tiny debugging surface for manual verification in the console. */
if (typeof window !== 'undefined') {
  window.rlcSimulator = {
    router,
    version: '1.0.0',
  };
}
