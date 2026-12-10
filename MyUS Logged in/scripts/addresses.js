/* ──────────────────────────────────────────────────────────────────────
   addresses.js — everything about MyUS addresses, repurposed from the
   Shop & Ship build. One script, three views; each renders only when its
   mount point is on the page:

     [data-ma-pipeline]  Package pipeline stats line        (index.html)
     [data-ma-detail]    My Addresses locator + facility    (index.html,
                         guide                               pages/addresses.html)
     [data-ma-table]     All Addresses: filter tiles +      (pages/all-locations.html)
                         sortable table

   Data: data/facilities.json
     features[]   the facility guide rows (label, short text, info text)
     facilities[] one entry per origin: address, feature values, and
                  packages { ready, action, review, queue, shipped }
   To add an origin or change a value, edit the JSON only.

   URL: pages/addresses.html?code=tr&guide=a|b|c
        pages/all-locations.html?filter=ready
   ────────────────────────────────────────────────────────────────────── */
(function () {
  const inPages = /\/pages\//.test(location.pathname);
  const root = inPages ? '../' : '';
  // Facility guide option B uses the two-tone feature icons from the Atlas file
  // (Figma wK1Bf6k7o5vY1suQ46BqlH, node 8843:51127), saved in assets/icons/feature.
  // Option E tile titles (Igor 12-10): a short sentence per feature.
  const TILE_TITLE = {
    consolidation: 'Package consolidation',
    trueprice: 'TruePrice weight‑only pricing',
    schedule: 'Flexible shipping schedule',
    carrier: 'Carrier choice',
    dangerous: 'Dangerous goods shipping',
  };
  const FEATURE_ICON = {
    consolidation: 'shipping-box',
    trueprice: 'price-tag',
    schedule: 'calendar',
    carrier: 'airplane-landing',
    dangerous: 'attention',
  };
  const pg = inPages ? '' : 'pages/';
  const PAGE = document.body.dataset.page || '';
  const FAV_KEY = 'myus.facility-favs.v1';
  const GUIDE_KEY = 'myus.guide-layout.v1';
  const MEMBER = 'John Goodman';

  // The five package statuses, in pipeline order (same as Shop & Ship).
  const STATUS = [
    { key: 'ready', label: 'Ready to send' },
    { key: 'action', label: 'Action required' },
    { key: 'review', label: 'In review' },
    { key: 'queue', label: 'Shipping queue' },
    { key: 'shipped', label: 'Shipped' },
  ];

  const $ = (sel, el = document) => el.querySelector(sel);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const ICON = {
    yes: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="m8 12.5 2.7 2.7L16 9.5"/></svg>',
    no: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M8 12h8"/></svg>',
    auto: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M13 6.5 8.5 13H12l-1 4.5 4.5-6.5H12z"/></svg>',
    info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 11v6"/><path d="M12 7.5h.01"/></svg>',
    copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 7l10 10M17 7 7 17"/></svg>',
    notHere: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="m6 18 12-12"/></svg>',
    dash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M7 12h10"/></svg>',
    f_consolidation: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 9.5 7.5 7l4.5 2.5V15l-4.5 2.5L3 15V9.5Z"/><path d="m3 9.5 4.5 2.5L12 9.5M7.5 12v5.5"/><path d="M12 9.5 16.5 7 21 9.5V15l-4.5 2.5L12 15"/><path d="m12 9.5 4.5 2.5L21 9.5M16.5 12v5.5"/></svg>',
    f_trueprice: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5.5 9.5h13l2 10.5h-17l2-10.5Z"/><circle cx="12" cy="6" r="2.5"/><path d="M9.5 15h5"/></svg>',
    f_schedule: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 9.5h17M8 3v4M16 3v4"/><path d="m9 14.5 2 2 4-4"/></svg>',
    f_carrier: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 6.5h11v9.5h-11zM13.5 10h4.5l3.5 3.5V16h-8"/><circle cx="7" cy="17.5" r="1.9"/><circle cx="17" cy="17.5" r="1.9"/></svg>',
    f_dangerous: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.5 21.5 20h-19L12 3.5Z"/><path d="M12 10v4.5M12 17.5h.01"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
    star: '<svg viewBox="-0.6 -0.6 16.1 16.1" fill="currentColor" aria-hidden="true"><path d="M6.45988 0.604467C6.55057 0.422851 6.69007 0.270092 6.86273 0.163324C7.03539 0.0565554 7.23438 0 7.43738 0C7.64038 0 7.83937 0.0565554 8.01203 0.163324C8.18469 0.270092 8.32419 0.422851 8.41488 0.604467L10.2296 4.08168L13.9682 4.81303C14.8313 4.98197 15.1738 6.07457 14.5724 6.7397L11.9558 9.63147L12.4449 13.5698C12.5576 14.4775 11.658 15.1543 10.8632 14.7602L7.43738 13.0612L4.01188 14.7602C3.21713 15.1543 2.31755 14.4775 2.43017 13.5702L2.91928 9.63111L0.302693 6.73934C-0.298682 6.07457 0.0441514 4.98197 0.906901 4.81268L4.64513 4.08168L6.45988 0.604467Z"/></svg>',
    starO: '<svg viewBox="-0.6 -0.6 16.1 16.1" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round" aria-hidden="true"><path d="M6.45988 0.604467C6.55057 0.422851 6.69007 0.270092 6.86273 0.163324C7.03539 0.0565554 7.23438 0 7.43738 0C7.64038 0 7.83937 0.0565554 8.01203 0.163324C8.18469 0.270092 8.32419 0.422851 8.41488 0.604467L10.2296 4.08168L13.9682 4.81303C14.8313 4.98197 15.1738 6.07457 14.5724 6.7397L11.9558 9.63147L12.4449 13.5698C12.5576 14.4775 11.658 15.1543 10.8632 14.7602L7.43738 13.0612L4.01188 14.7602C3.21713 15.1543 2.31755 14.4775 2.43017 13.5702L2.91928 9.63111L0.302693 6.73934C-0.298682 6.07457 0.0441514 4.98197 0.906901 4.81268L4.64513 4.08168L6.45988 0.604467Z"/></svg>',
    chevDown: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>',
    arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    chevRight: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>',
    address: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h3"/></svg>',
  };

  let DATA, FAVS = [], selected, query = '', guide = 'a';
  let filter = [], sort = 'fav';

  const isAuto = (f) => f.features.schedule === 'automatic';
  const byCode = (code) => DATA.facilities.find((f) => f.code === code);

  // ─── Package counts ─────────────────────────────────────────────────
  const counts = (f) => Object.assign({ ready: 0, action: 0, review: 0, queue: 0, shipped: 0 }, f.packages);
  const sum = (c) => STATUS.reduce((n, s) => n + c[s.key], 0);
  function totals() {
    const t = { ready: 0, action: 0, review: 0, queue: 0, shipped: 0 };
    for (const f of DATA.facilities) { const c = counts(f); for (const s of STATUS) t[s.key] += c[s.key]; }
    return t;
  }
  const countsLabel = (c) => STATUS.filter((s) => c[s.key] > 0).map((s) => `${c[s.key]} ${s.label.toLowerCase()}`).join(', ');

  // Overlapping dots, one per status that has packages (left of the star).
  function dotsHTML(f) {
    const c = counts(f);
    const on = STATUS.filter((s) => c[s.key] > 0);
    if (!on.length) return '';
    return `<span class="ma-dots" role="img" aria-label="${esc(countsLabel(c))}">${on.map((s) => `<i class="ma-dot is-${s.key}"></i>`).join('')}</span>`;
  }

  function favBtn(f, where) {
    const fav = FAVS.includes(f.code);
    return `<button class="ma-fav${fav ? ' is-fav' : ''}" type="button" data-fav="${f.code}" data-fav-in="${where}" aria-pressed="${fav}"
      aria-label="${fav ? 'Remove ' + esc(f.name) + ' from favorites' : 'Add ' + esc(f.name) + ' to favorites'}">${fav ? ICON.star : ICON.starO}</button>`;
  }

  function loadFavs() {
    try {
      const v = JSON.parse(localStorage.getItem(FAV_KEY) || 'null');
      if (Array.isArray(v)) return v.filter(byCode);
    } catch (e) {}
    return DATA.favorites.slice();
  }
  function saveFavs() {
    try { localStorage.setItem(FAV_KEY, JSON.stringify(FAVS)); } catch (e) {}
    window.dispatchEvent(new Event('myus:favs')); // the left menu (layout.js) follows the stars
  }
  // A favorite removed from the left menu: re-read and redraw the stars here.
  window.addEventListener('myus:favs', (e) => {
    if (!e.detail || e.detail.from !== 'menu' || !DATA) return;
    FAVS = loadFavs(); render();
  });

  // Only the standalone My Addresses page mirrors its state into the URL.
  function setUrl() {
    if (PAGE !== 'addresses') return;
    const p = new URLSearchParams(location.search);
    p.set('code', selected);
    if (guide === 'a') p.delete('guide'); else p.set('guide', guide);
    history.replaceState(null, '', location.pathname + '?' + p.toString());
  }

  // ─── Package pipeline (stats line) ──────────────────────────────────
  function renderPipeline() {
    const el = $('[data-ma-pipeline]');
    if (!el) return;
    const t = totals();
    const open = el.classList.contains('is-open');
    el.innerHTML = `
      <button class="ma-pipe-bar" type="button" aria-expanded="${open}" aria-controls="ma-pipe-body" data-pipe-toggle>
        <span class="ma-pipe-title"><strong>Package pipeline</strong><span>${sum(t)} packages across all addresses</span></span>
        <span class="ma-pipe-sum">
          ${STATUS.map((s) => `<span class="is-${s.key}"><i class="ma-dot is-${s.key}"></i><b>${t[s.key]}</b> ${s.label}</span>`).join('')}
        </span>
        <span class="ma-pipe-chev">${ICON.chevDown}</span>
      </button>
      <div class="ma-pipe-body" id="ma-pipe-body">
        <div>
          <ul class="ma-tiles">
            ${STATUS.map((s) => `
              <li><a class="ma-tile is-${s.key}" href="${pg}all-locations.html?filter=${s.key}">
                <span class="ma-tile-label"><i class="ma-dot is-${s.key}"></i>${s.label}</span>
                <span class="ma-tile-num">${t[s.key]}</span>
              </a></li>`).join('')}
          </ul>
        </div>
      </div>`;
  }

  // ─── Locator: left list ─────────────────────────────────────────────
  function rowHTML(f) {
    return `
      <li class="ma-row${f.code === selected ? ' is-active' : ''}">
        <button class="ma-row-main" type="button" data-select="${f.code}" ${f.code === selected ? 'aria-current="true"' : ''}>
          <span class="ma-flag" style="background-image:url('${esc(f.flag)}')"></span>
          <span class="ma-row-name">${esc(f.name)}</span>
          ${dotsHTML(f)}
        </button>
        ${favBtn(f, 'list')}
      </li>`;
  }

  function renderList() {
    if (!$('[data-ma-detail]')) return;
    const q = query.trim().toLowerCase();
    const match = (f) => !q || f.name.toLowerCase().includes(q) || f.city.toLowerCase().includes(q) || f.code === q;
    const favs = FAVS.map(byCode).filter(Boolean).filter(match);
    const rest = DATA.facilities.filter((f) => !FAVS.includes(f.code)).filter(match);
    $('[data-ma-favs-count]').textContent = favs.length;
    $('[data-ma-all-count]').textContent = rest.length;
    $('[data-ma-favs]').innerHTML = favs.map(rowHTML).join('') || '<li class="ma-empty">Tap a star to keep a location here.</li>';
    $('[data-ma-all]').innerHTML = rest.map(rowHTML).join('') || `<li class="ma-empty">${q ? 'No locations match your search.' : 'All locations are in your favorites.'}</li>`;
  }

  // ─── Locator: right panel ───────────────────────────────────────────
  // One address per facility (the Standard layout from Shop & Ship). "suite" marks the line with the suite number.
  function addressRows(f) {
    const [first, ...rest] = MEMBER.split(' ');
    return [
      { key: 'first', label: 'First name', value: first },
      { key: 'last', label: 'Last name', value: rest.join(' ') },
      { key: 'a1', label: 'Address 1', value: f.a1 },
      { key: 'a2', label: 'Address 2', value: f.a2, suite: true },
      { key: 'city', label: 'City', value: f.city },
      { key: 'state', label: 'State', value: f.state },
      { key: 'zip', label: 'Zip Code', value: f.zip },
      { key: 'tel', label: 'Tel', value: f.tel },
    ].filter((r) => r.value);
  }

  function featureHTML(def, f, i, total) {
    const v = f.features[def.key];
    let state, value, sub;
    if (def.type === 'schedule') {
      state = v === 'automatic' ? 'auto' : 'yes';
      value = v === 'automatic' ? 'Automatic' : 'Flexible';
      sub = def.sub[v];
    } else {
      state = v ? 'yes' : 'no';
      value = v ? 'Yes' : 'No';
      sub = def.sub[v ? 'yes' : 'no'];
    }
    // Checklist (layout A): every feature is "available here or not". The schedule
    // reads as "Flexible shipping schedule", so automatic facilities get an X.
    const can = def.type === 'schedule' ? v !== 'automatic' : !!v;
    const ckLabel = def.type === 'schedule' ? 'Flexible shipping schedule' : def.label;
    const id = `ma-tip-${def.key}`;
    const edge = i === 0 ? ' tip-left' : i === total - 1 ? ' tip-right' : '';
    return `
      <li class="ma-feature is-${state}${def.type === 'schedule' ? ' is-mode' : ''} ${can ? 'is-can' : 'is-cant'}">
        <span class="ma-feature-state">${ICON[state]}</span>
        <span class="ma-feature-ck">${can ? ICON.check : ICON.notHere}<span class="ma-sr">${can ? 'Available: ' : 'Not available: '}</span></span>
        <span class="ma-feature-ico">${FEATURE_ICON[def.key] ? `<img src="${root}assets/icons/${guide !== 'f2' && 'cdef'.includes(guide[0]) ? 'feature-outline' : 'feature'}/${FEATURE_ICON[def.key]}.svg?v=2" alt="" width="20" height="20">` : ''}<span class="ma-feature-badge" aria-hidden="true">${can ? ICON.check : (ICON.x || ICON.notHere)}</span></span>
        <span class="ma-feature-text">
          <span class="ma-feature-name">
            <span class="ma-feature-label"><span class="ma-l-ck">${esc(ckLabel)}</span><span class="ma-l-ico">${esc(def.type === 'schedule' ? 'Flexible schedule' : (def.short || def.label))}</span><span class="ma-l-tile">${esc(TILE_TITLE[def.key] || def.label)}</span><span class="ma-l-full">${esc(def.label)}</span><span class="ma-l-short">${esc(def.short || def.label)}</span></span>&nbsp;<span class="ma-info${edge}">
              <button class="ma-info-btn" type="button" aria-label="About ${esc(def.label)}" aria-describedby="${id}" aria-expanded="false">${ICON.info}</button>
              <span class="ma-tip" role="tooltip" id="${id}"><strong>${esc(sub)}</strong>${esc(def.info)}</span>
            </span>
          </span>
          <span class="ma-feature-sub">${esc(sub)}</span>
          <span class="ma-feature-status">${can ? 'Active' : 'Not active'}</span>
        </span>
        <span class="ma-feature-value">${value}</span>
      </li>`;
  }

  function renderDetail() {
    const el = $('[data-ma-detail]');
    if (!el) return;
    const f = byCode(selected);
    const c = counts(f);
    el.dataset.guide = 'a';          // both options sit beside the address
    // a/b = checklist / feature icons; a2/b2 = the same, listing only what the facility offers (Igor 12-10)
    el.dataset.markers = guide.replace(/2$/, '');
    el.dataset.only = /2$/.test(guide) ? 'available' : '';
    el.innerHTML = `
      <header class="ma-head">
        <a class="ma-head-link" href="${pg}location.html?code=${f.code}">
          <span class="ma-flag" style="background-image:url('${esc(f.flag)}')"></span>
          <h2>${esc(f.name)}</h2>
          <span class="ma-btn ma-btn--xs"><span class="ma-btn-label">See Location</span>${ICON.arrow}</span>
        </a>
        <ul class="ma-status" aria-label="Packages at ${esc(f.name)}">
          ${STATUS.map((s) => `<li class="is-${s.key}"><b>${c[s.key]}</b> ${s.label}</li>`).join('')}
        </ul>
      </header>


      <section class="ma-addr" aria-label="Your ${esc(f.name)} address">
        <div class="ma-addr-top">
          <button class="ma-copy-all" type="button" data-copy-all>${ICON.copy}<span>Copy full address</span></button>
        </div>
        <ul class="ma-lines">
          ${addressRows(f).map((r) => `
            <li><button class="ma-line" type="button" data-copy="${esc(r.value)}" aria-label="Copy ${esc(r.label)}: ${esc(r.value)}">
              <span class="ma-line-label">${r.label}</span>
              <span class="ma-line-value"><span>${esc(r.value)}</span>${r.suite ? '<span class="ma-suite"><small>Suite</small>Required on every package</span>' : ''}</span>
              <span class="ma-line-copy">${ICON.copy}<span>Copied</span></span>
            </button></li>`).join('')}
        </ul>
      </section>

      <section class="ma-guide" aria-label="What you can do at the ${esc(f.name)} facility">
        <h3 class="ma-panel-title">At this facility</h3>
        <ul class="ma-features">
          ${DATA.features.map((def, i) => featureHTML(def, f, i, DATA.features.length)).join('')}
        </ul>
      </section>`;
    if (PAGE === 'addresses') document.title = `${f.name} address · MyUS.com`;
  }

  // ─── All Addresses: filter tiles + table ────────────────────────────
  function renderTiles() {
    const el = $('[data-ma-filter-tiles]');
    if (!el) return;
    const t = totals();
    el.innerHTML = STATUS.map((s) => `
      <li><button class="ma-tile is-${s.key}" type="button" data-filter="${s.key}" aria-pressed="${filter.includes(s.key)}">
        <span class="ma-tile-label"><i class="ma-dot is-${s.key}"></i>${s.label}</span>
        <span class="ma-tile-num">${t[s.key]}</span>
      </button></li>`).join('');
  }

  function tableRows() {
    const q = query.trim().toLowerCase();
    let rows = DATA.facilities.filter((f) => !q || f.name.toLowerCase().includes(q) || f.city.toLowerCase().includes(q) || f.code === q);
    if (filter.length) rows = rows.filter((f) => { const c = counts(f); return filter.some((k) => c[k] > 0); });
    const name = (a, b) => a.name.localeCompare(b.name);
    if (sort === 'name') rows.sort(name);
    else if (sort === 'packages') rows.sort((a, b) => sum(counts(b)) - sum(counts(a)) || name(a, b));
    else rows.sort((a, b) => (FAVS.includes(b.code) - FAVS.includes(a.code)));   // favorites first, then list order
    return rows;
  }

  function renderTable() {
    const el = $('[data-ma-table]');
    if (!el) return;
    const rows = tableRows();
    $('[data-ma-count]').textContent = `${rows.length} ${rows.length === 1 ? 'location' : 'locations'}`;
    const clear = $('[data-filter-clear]');
    if (clear) clear.hidden = !filter.length;
    $('tbody', el).innerHTML = rows.map((f) => {
      const c = counts(f);
      return `
        <tr>
          <td class="ma-t-fav">${favBtn(f, 'table')}</td>
          <th scope="row" class="ma-t-loc">
            <a href="${pg}location.html?code=${f.code}">
              <span class="ma-flag" style="background-image:url('${esc(f.flag)}')"></span>
              <span class="ma-row-name">${esc(f.name)}</span>
            </a>
          </th>
          ${STATUS.map((s) => `<td class="ma-t-num">${c[s.key]
            ? `<span class="ma-badge is-${s.key}">${c[s.key]}</span>`
            : '<span class="ma-dash" aria-hidden="true">—</span><span class="ma-sr">0</span>'}</td>`).join('')}
          <td class="ma-t-act"><a class="ma-icon-btn" href="${pg}addresses.html?code=${f.code}" aria-label="View ${esc(f.name)} address" title="View address">${ICON.address}</a></td>
          <td class="ma-t-act"><a class="ma-icon-btn" href="${pg}location.html?code=${f.code}" aria-label="Open ${esc(f.name)}" title="Open location">${ICON.chevRight}</a></td>
        </tr>`;
    }).join('') || `<tr><td colspan="9" class="ma-t-empty">${query.trim() ? `No locations match “${esc(query.trim())}”.` : 'No locations have packages in the selected status.'}</td></tr>`;
  }

  function render() { renderList(); renderDetail(); renderTiles(); renderTable(); setUrl(); }

  // ─── Copy ───────────────────────────────────────────────────────────
  // Feedback is inline, as in Shop & Ship: the copied line (or the copy-all
  // button) shows a check and "Copied" for 1.5 s.
  function flash(el, on, off) {
    el.classList.add('is-copied');
    if (on) on();
    clearTimeout(el._t);
    el._t = setTimeout(() => { el.classList.remove('is-copied'); if (off) off(); }, 1500);
  }
  async function copy(text) {
    try {
      if (navigator.clipboard?.writeText) { await navigator.clipboard.writeText(text); return true; }
    } catch (e) {}
    try {
      const ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      const ok = document.execCommand('copy'); ta.remove();
      return ok;
    } catch (e) { return false; }
  }

  // Keep an info pop-up inside the screen (phones): shift it sideways, keep the arrow on the "i"
  function placeTip(wrap) {
    const tip = wrap && wrap.querySelector('.ma-tip');
    if (!tip) return;
    tip.style.setProperty('--tip-shift', '0px');
    requestAnimationFrame(() => {
      const r = tip.getBoundingClientRect(), pad = 12, vw = document.documentElement.clientWidth;
      let shift = 0;
      if (r.right > vw - pad) shift = (vw - pad) - r.right;
      if (r.left + shift < pad) shift = pad - r.left;
      tip.style.setProperty('--tip-shift', Math.round(shift) + 'px');
    });
  }
  document.addEventListener('mouseover', (e) => { const w = e.target.closest && e.target.closest('.ma-info'); if (w) placeTip(w); });
  document.addEventListener('focusin', (e) => { const w = e.target.closest && e.target.closest('.ma-info'); if (w) placeTip(w); });

  function closeTips(except) {
    document.querySelectorAll('.ma-info.is-open').forEach((n) => {
      if (n === except) return;
      n.classList.remove('is-open');
      $('.ma-info-btn', n).setAttribute('aria-expanded', 'false');
    });
  }

  // ─── Events ─────────────────────────────────────────────────────────
  document.addEventListener('click', async (e) => {
    const info = e.target.closest('.ma-info-btn');
    if (info) {
      const wrap = info.parentElement;
      const open = !wrap.classList.contains('is-open');
      closeTips(wrap);
      wrap.classList.toggle('is-open', open);
      info.setAttribute('aria-expanded', String(open));
      if (open) placeTip(wrap);
      return;
    }
    closeTips();

    const pipe = e.target.closest('[data-pipe-toggle]');
    if (pipe) {
      const open = pipe.parentElement.classList.toggle('is-open');
      pipe.setAttribute('aria-expanded', String(open));
      return;
    }

    const fav = e.target.closest('[data-fav]');
    if (fav) {
      const code = fav.dataset.fav, where = fav.dataset.favIn;
      FAVS = FAVS.includes(code) ? FAVS.filter((c) => c !== code) : [...FAVS, code];
      saveFavs(); render();
      // The row was re-rendered: put keyboard focus back on the same star.
      document.querySelector(`[data-fav="${code}"][data-fav-in="${where}"]`)?.focus();
      return;
    }
    const sel = e.target.closest('[data-select]');
    if (sel) {
      selected = sel.dataset.select; render();
      document.querySelector(`[data-select="${selected}"]`)?.focus();
      return;
    }

    const tile = e.target.closest('[data-filter]');
    if (tile) {
      const k = tile.dataset.filter;
      filter = filter.includes(k) ? filter.filter((x) => x !== k) : [...filter, k];
      renderTiles(); renderTable();
      document.querySelector(`[data-filter="${k}"]`)?.focus();
      return;
    }
    if (e.target.closest('[data-filter-clear]')) { filter = []; renderTiles(); renderTable(); return; }

    const line = e.target.closest('[data-copy]');
    if (line) {
      if (await copy(line.dataset.copy)) {
        const ic = $('.ma-line-copy', line);
        flash(line, () => { ic.firstElementChild.outerHTML = ICON.check; }, () => { ic.firstElementChild.outerHTML = ICON.copy; });
      }
      return;
    }
    const all = e.target.closest('[data-copy-all]');
    if (all) {
      const text = addressRows(byCode(selected)).map((r) => r.value).join('\n');
      if (await copy(text)) {
        flash(all, () => { all.innerHTML = ICON.check + '<span>Copied</span>'; }, () => { all.innerHTML = ICON.copy + '<span>Copy full address</span>'; });
      }
      return;
    }
    const st = e.target.closest('[data-status-set]');
    if (st) {
      setStatusStyle(st.dataset.statusSet);
      try { localStorage.setItem(STATUS_STYLE_KEY, st.dataset.statusSet); } catch (err) {}
      return;
    }
    const g = e.target.closest('[data-guide-set]');
    if (g) {
      guide = g.dataset.guideSet;
      try { localStorage.setItem(GUIDE_KEY, guide); } catch (err) {}
      paintSwitch(); render();
    }
  });

  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeTips(); });

  // Prototype only: how the five package counts look (Igor 12-10).
  // A = coloured numbers; B = dark label + coloured badge, as on the location page tabs.
  const STATUS_STYLE_KEY = 'myus.status-style.v1';
  function setStatusStyle(v) {
    document.documentElement.dataset.statusStyle = v === 'b' ? 'b' : 'a';
    document.querySelectorAll('[data-status-set]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.statusSet === document.documentElement.dataset.statusStyle)));
  }
  try { setStatusStyle(localStorage.getItem(STATUS_STYLE_KEY) || 'a'); } catch (err) { setStatusStyle('a'); }

  function paintSwitch() {
    document.querySelectorAll('[data-guide-set]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.guideSet === guide)));
  }

  async function main() {
    try {
      DATA = await (await fetch(root + 'data/facilities.json', { cache: 'no-store' })).json();
    } catch (e) {
      console.error('addresses: failed to load facilities.json', e);
      return;
    }
    FAVS = loadFavs();
    const p = new URLSearchParams(location.search);
    const code = (p.get('code') || '').toLowerCase();
    selected = byCode(code) ? code : (FAVS[0] || DATA.facilities[0].code);

    let saved = null;
    try { saved = localStorage.getItem(GUIDE_KEY); } catch (e) {}
    let want = p.get('guide') || saved;
    if (want === 'b') want = 'b2'; // B1 removed 12-10, B2 kept
    guide = ['a', 'a2', 'b2', 'c', 'c2', 'd', 'e', 'f', 'f2'].includes(want) ? want : 'a';

    const f0 = p.get('filter');
    if (STATUS.some((s) => s.key === f0)) filter = [f0];

    const search = $('[data-ma-search]');
    if (search) search.addEventListener('input', (e) => { query = e.target.value; renderList(); renderTable(); });
    const sortEl = $('[data-ma-sort]');
    if (sortEl) sortEl.addEventListener('change', (e) => { sort = e.target.value; renderTable(); });

    const counter = $('[data-page-counter]');
    if (counter) counter.textContent = `${DATA.facilities.length} locations`;
    paintSwitch();
    renderPipeline();
    render();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', main);
  else main();
})();
