/* ──────────────────────────────────────────────────────────────────────
   layout.js — injects the shared topbar / sidebar / footer into every
   page. Each page tags itself with <body data-page="..."> so this script
   can highlight the matching sidebar link.

   Asset paths in the partials are relative to the SITE ROOT (the folder
   containing index.html). Sub-pages live in pages/*.html, so we rewrite
   relative paths in the injected HTML if the current document sits one
   directory below the root.
   ────────────────────────────────────────────────────────────────────── */
(function () {
  const body = document.body;
  const page = body.dataset.page || 'dashboard';

  // Detect whether we're a sub-page (pages/...) and need to prefix asset paths with "../"
  const isSubpage = /\/pages\//.test(location.pathname);
  const root = isSubpage ? '../' : '';

  function fix(html) {
    // Rewrite the leading bare relative paths so they work from any depth.
    return html
      .replace(/(src|href)="assets\//g,  `$1="${root}assets/`)
      .replace(/(src|href)="index\.html/g, `$1="${root}index.html`)
      .replace(/(src|href)="pages\//g,   `$1="${root}pages/`);
  }

  async function inject(slotSelector, partialPath) {
    const slot = document.querySelector(slotSelector);
    if (!slot) return;
    try {
      const r = await fetch(root + 'partials/' + partialPath, { cache: 'no-store' });
      if (!r.ok) throw new Error(partialPath + ' ' + r.status);
      slot.outerHTML = fix(await r.text());
    } catch (e) {
      console.error('layout: failed to load', partialPath, e);
    }
  }

  async function init() {
    await inject('[data-slot="topbar"]', 'topbar.html');
    await inject('[data-slot="sidebar"]', 'sidebar.html');
    await inject('[data-slot="footer"]', 'footer.html');
    // Mark the active sidebar link
    const active = document.querySelector(`.sidebar-link[data-page="${page}"]`);
    if (active) active.classList.add('sidebar-link-active');
    // Active item shows its filled icon when one exists (e.g. MyUS Family)
    const activeIc = active && active.querySelector('img[data-active-src]');
    if (activeIc) { activeIc.src = activeIc.dataset.activeSrc; activeIc.classList.add('nav-ic-filled'); } // data-active-src is already rewritten by fix()
    await renderFavorites();
    wireMobileMenu();
    wireBackLinks();
  }

  // Favorite locations in the left menu, as in Shop & Ship: every starred
  // location gets a link under All Addresses, in the order it was starred.
  // A favorite is only a shortcut (Karen, 12-10); it changes nothing else.
  // Same storage key as scripts/addresses.js, which fires "myus:favs" on change.
  const FAV_KEY = 'myus.facility-favs.v1';
  let FACILITIES = null;
  const escHtml = (v) => String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  async function renderFavorites() {
    const anchor = document.querySelector('[data-fav-anchor]');
    if (!anchor) return;
    if (!FACILITIES) {
      try {
        const r = await fetch(root + 'data/facilities.json', { cache: 'no-store' });
        FACILITIES = await r.json();
      } catch (e) { console.error('layout: favorites', e); return; }
    }
    let codes = null;
    try { codes = JSON.parse(localStorage.getItem(FAV_KEY) || 'null'); } catch (e) {}
    if (!Array.isArray(codes)) codes = FACILITIES.favorites || [];
    const byCode = (c) => FACILITIES.facilities.find((f) => f.code === c);
    const current = page === 'location' ? new URLSearchParams(location.search).get('code') : null;

    const nav = anchor.parentElement;
    nav.querySelectorAll('[data-fav-link]').forEach((n) => n.remove());
    // No star at rest (Igor 12-10). Hovering or focusing the row shows a small
    // remove button, which takes the location out of favorites everywhere.
    markLocationParent(codes.includes(current));
    anchor.insertAdjacentHTML('afterend', codes.map(byCode).filter(Boolean).map((f) =>
      `<div class="sidebar-fav" data-fav-link>
        <a class="sidebar-link${f.code === current ? ' sidebar-link-active' : ''}" href="${root}pages/location.html?code=${f.code}"${f.code === current ? ' aria-current="page"' : ''}>
          <span class="loc-avatar" style="background-image:url('${escHtml(f.flag)}')"></span>
          <span class="sidebar-fav-name">${escHtml(f.name)}</span>
        </a>
        <button class="sidebar-fav-remove" type="button" data-fav-remove="${f.code}" aria-label="Remove ${escHtml(f.name)} from favorites" title="Remove from favorites">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M7 7l10 10M17 7 7 17"/></svg>
        </button>
      </div>`).join(''));
  }
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-fav-remove]');
    if (!btn) return;
    let codes = null;
    try { codes = JSON.parse(localStorage.getItem(FAV_KEY) || 'null'); } catch (err) {}
    if (!Array.isArray(codes)) codes = (FACILITIES && FACILITIES.favorites) || [];
    codes = codes.filter((c) => c !== btn.dataset.favRemove);
    try { localStorage.setItem(FAV_KEY, JSON.stringify(codes)); } catch (err) {}
    const next = btn.closest('[data-fav-link]').nextElementSibling;
    window.dispatchEvent(new CustomEvent('myus:favs', { detail: { from: 'menu' } }));
    // Keep keyboard focus in the menu after the row disappears.
    (next && next.querySelector('a') || document.querySelector('[data-fav-anchor]'))?.focus();
  });
  // A location that isn't a starred favorite highlights All Addresses, its
  // parent in the menu, as Shop & Ship does (Igor 12-10).
  function markLocationParent(isFav) {
    if (page !== 'location') return;
    const parent = document.querySelector('.sidebar-link[data-page="all-locations"]');
    if (!parent) return;
    const ic = parent.querySelector('img[data-active-src]');
    if (ic && !ic.dataset.idleSrc) ic.dataset.idleSrc = ic.getAttribute('src');
    parent.classList.toggle('sidebar-link-active', !isFav);
    if (ic) { ic.src = isFav ? ic.dataset.idleSrc : ic.dataset.activeSrc; ic.classList.toggle('nav-ic-filled', !isFav); }
  }

  // Back arrow, as in Shop & Ship: returns to wherever you came from (dashboard,
  // All Addresses, …); with no in-app history it goes to its href. Hidden when
  // the page was opened from the left menu, which is already the way back.
  const MENU_NAV_KEY = 'myus.menu-nav';
  document.addEventListener('click', (e) => {
    const a = e.target.closest('.sidebar a[href]');
    if (!a) return;
    try { sessionStorage.setItem(MENU_NAV_KEY, JSON.stringify({ href: a.pathname + a.search, t: Date.now() })); } catch (err) {}
  }, true);
  function wireBackLinks() {
    let fromMenu = false;
    try {
      const m = JSON.parse(sessionStorage.getItem(MENU_NAV_KEY) || 'null');
      fromMenu = !!m && m.href === location.pathname + location.search && Date.now() - m.t < 5000;
    } catch (e) {}
    document.querySelectorAll('[data-back]').forEach((b) => {
      if (fromMenu) { b.hidden = true; return; }
      b.addEventListener('click', (e) => {
        let sameSite = false;
        try { sameSite = !!document.referrer && new URL(document.referrer).origin === location.origin; } catch (err) {}
        if (sameSite && history.length > 1) { e.preventDefault(); history.back(); }
      });
    });
  }

  window.addEventListener('myus:favs', renderFavorites);
  window.addEventListener('storage', (e) => { if (e.key === FAV_KEY) renderFavorites(); });

  // Mobile drawer wiring — hamburger ↔ sidebar slide-in, with backdrop, Esc,
  // auto-close on link click, and auto-close on resize past the breakpoint.
  function wireMobileMenu() {
    // Insert a single backdrop element once
    let backdrop = document.querySelector('.sidebar-backdrop');
    if (!backdrop) {
      backdrop = document.createElement('div');
      backdrop.className = 'sidebar-backdrop';
      document.body.appendChild(backdrop);
    }
    const open  = () => { document.body.classList.add('sidebar-open'); };
    const close = () => { document.body.classList.remove('sidebar-open'); };

    document.querySelectorAll('[data-menu-toggle]').forEach(b => b.addEventListener('click', open));
    document.querySelectorAll('[data-menu-close]').forEach(b => b.addEventListener('click', close));
    backdrop.addEventListener('click', close);
    document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });

    // Close when a sidebar link is tapped on mobile
    document.querySelectorAll('.sidebar a').forEach(a => a.addEventListener('click', () => {
      if (window.matchMedia('(max-width: 900px)').matches) close();
    }));

    // If the user resizes back up to desktop, drop the open state
    window.addEventListener('resize', () => {
      if (window.innerWidth > 900) close();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
