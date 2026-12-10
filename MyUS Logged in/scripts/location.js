/* ──────────────────────────────────────────────────────────────────────
   location.js — hydrates pages/location.html from ?code=<iso2>,
   falling back to the first favorite or US. Wires the favorite-star
   button into the same `myus.facility-favs.v1` list as My Addresses and the
   left menu: any number of favorites, each one a shortcut (Karen, 12-10).
   ────────────────────────────────────────────────────────────────────── */
(function () {
  const isSubpage = /\/pages\//.test(location.pathname);
  const root = isSubpage ? '../' : '';
  const STORAGE_KEY = 'myus.facility-favs.v1';
  const DEFAULT_FAVS = ['us', 'gb']; // same starting favorites as data/facilities.json

  function favs() {
    try { const v = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null'); return Array.isArray(v) ? v : null; } catch { return null; }
  }
  function saveFavs(list) { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(list)); } catch {} }

  async function main() {
    let data;
    try {
      const r = await fetch(root + 'data/countries.json');
      data = await r.json();
    } catch (e) {
      console.error('location: failed to load countries.json', e);
      return;
    }

    const params = new URLSearchParams(location.search);
    const code = (params.get('code') || (favs() || DEFAULT_FAVS)[0] || 'us').toLowerCase();
    const country = data.countries.find(c => c.code === code);
    if (!country) {
      document.querySelector('[data-loc-name]').textContent = 'Location not found';
      return;
    }

    document.title = `${country.name} · MyUS.com`;
    document.querySelector('[data-loc-name]').textContent = country.name;
    document.querySelector('[data-loc-flag]').style.backgroundImage = `url('${country.flag}')`;

    const favBtn = document.querySelector('[data-loc-fav]');
    const favLabel = document.querySelector('[data-loc-fav-label]');
    const list = () => favs() || DEFAULT_FAVS.slice();
    function paint() {
      const isFav = list().includes(code);
      favBtn.textContent = isFav ? '★' : '☆';
      favBtn.classList.toggle('is-fav', isFav);
      favBtn.setAttribute('aria-pressed', String(isFav));
      favBtn.setAttribute('aria-label', isFav ? 'Remove from favorites' : 'Add to favorites');
      favBtn.title = isFav ? 'Remove from favorites' : 'Add to favorites';
      favLabel.textContent = isFav ? 'In your favorites' : 'Add to favorites';
    }
    paint();

    favBtn.addEventListener('click', () => {
      const cur = list();
      saveFavs(cur.includes(code) ? cur.filter((c) => c !== code) : [...cur, code]);
      paint();
      // The left menu (layout.js) adds or removes this location.
      window.dispatchEvent(new CustomEvent('myus:favs', { detail: { from: 'location' } }));
    });
    window.addEventListener('myus:favs', paint);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', main);
  } else {
    main();
  }
})();
