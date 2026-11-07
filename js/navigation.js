/**
 * Hash router + sidebar navigation.
 * Page modules are imported on demand so the heavy visualisation libraries
 * (Three.js, Plotly) only download when a page that needs them is opened.
 */

import { refreshIcons } from './ui.js';

const PAGES = {
  dashboard: () => import('./dashboard.js'),
  fundamentals: () => import('./fundamentals.js'),
  series: () => import('./series.js'),
  parallel: () => import('./parallel.js'),
  resonance: () => import('./resonance.js'),
  waveform: () => import('./waveform.js'),
  phasor: () => import('./phasor-analyzer.js'),
  lab: () => import('./virtual-lab.js'),
  about: () => import('./about.js'),
};

const ROUTE_META = {
  dashboard: ['Dashboard', 'Interactive AC circuit analysis workspace'],
  fundamentals: ['Circuit Fundamentals', 'Circuit library, guided learning mode and self-check quiz'],
  series: ['Series Circuit Simulator', 'Series RL, RC and RLC analysis with live 3D visualisation'],
  parallel: ['Parallel Circuit Simulator', 'Parallel RL, RC and RLC analysis with branch currents and admittance'],
  resonance: ['Resonance Analyzer', 'Resonant frequency, quality factor, bandwidth and frequency response'],
  waveform: ['Waveform Analyzer', 'Sinusoidal waveforms with RMS, form factor and peak factor analysis'],
  phasor: ['Phasor & Power Analyzer', 'Phasor diagram, power triangle and real / reactive / apparent power'],
  lab: ['Virtual Laboratory', 'BEE Laboratory Experiment 6 — series RL, RC and RLC analysis'],
  about: ['About the Project', 'Abstract, objectives, syllabus mapping and architecture'],
};

const DEFAULT_ROUTE = 'dashboard';

function currentRoute() {
  const raw = window.location.hash.replace(/^#\/?/, '').split('?')[0];
  return PAGES[raw] ? raw : DEFAULT_ROUTE;
}

export function createRouter({ view, titleEl, subtitleEl, sidebar, scrim, menuBtn }) {
  let activePage = null;
  let activeRoute = null;
  let loadToken = 0;

  const navItems = Array.from(document.querySelectorAll('[data-route]'));

  function setActiveNav(route) {
    navItems.forEach((item) => {
      const isActive = item.getAttribute('data-route') === route;
      item.classList.toggle('active', isActive);
      if (isActive) item.setAttribute('aria-current', 'page');
      else item.removeAttribute('aria-current');
    });
  }

  function navigate(target) {
    const route = target.replace(/^#\/?/, '');
    if (route === activeRoute) return;
    window.location.hash = `#/${route}`;
  }

  function closeSidebar() {
    if (!sidebar) return;
    sidebar.classList.remove('open');
    if (scrim) scrim.hidden = true;
    if (menuBtn) menuBtn.setAttribute('aria-expanded', 'false');
  }

  async function render() {
    const route = currentRoute();
    if (route === activeRoute) return;

    const token = (loadToken += 1);
    if (activePage && typeof activePage.destroy === 'function') {
      try {
        activePage.destroy();
      } catch (error) {
        /* a page must never block navigation */
      }
    }
    activePage = null;
    activeRoute = route;

    setActiveNav(route);
    const [title, subtitle] = ROUTE_META[route] || ['RLC Simulator', ''];
    titleEl.textContent = title;
    subtitleEl.textContent = subtitle;
    document.title = `${title} · RLC Circuit Interactive Simulator`;

    view.innerHTML = `
      <div class="page">
        <div class="card"><div class="empty-state">Loading ${title}…</div></div>
      </div>`;

    try {
      const module = await PAGES[route]();
      if (token !== loadToken) return;

      view.innerHTML = '';
      const meta = module.meta || {};
      if (meta.title) titleEl.textContent = meta.title;
      if (meta.subtitle) subtitleEl.textContent = meta.subtitle;

      try {
        activePage = module.mount(view, { navigate }) || null;
      } catch (error) {
        view.innerHTML = `
          <div class="card">
            <div class="card-head"><div class="card-title">This module could not be started</div></div>
            <p class="small muted">${String(error?.message || error)}</p>
            <p class="small muted" style="margin-top:8px">Reload the page or open another module from the sidebar.</p>
          </div>`;
      }
    } catch (error) {
      if (token !== loadToken) return;
      view.innerHTML = `
        <div class="card">
          <div class="card-head"><div class="card-title">This module could not be loaded</div></div>
          <p class="small muted">${String(error?.message || error)}</p>
          <p class="small muted" style="margin-top:8px">Check the connection and reload the page.</p>
        </div>`;
    }

    refreshIcons();
    closeSidebar();
    window.scrollTo(0, 0);
  }

  function start() {
    window.addEventListener('hashchange', render);

    if (menuBtn && sidebar) {
      menuBtn.addEventListener('click', () => {
        const open = sidebar.classList.toggle('open');
        menuBtn.setAttribute('aria-expanded', String(open));
        if (scrim) scrim.hidden = !open;
      });
    }
    if (scrim) scrim.addEventListener('click', closeSidebar);
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') closeSidebar();
    });

    if (!window.location.hash) window.location.hash = `#/${DEFAULT_ROUTE}`;
    render();
  }

  return { start, navigate, render, getRoute: () => activeRoute };
}
