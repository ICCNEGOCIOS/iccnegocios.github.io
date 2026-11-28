/* ============================================================
   HOME.JS — secciones dinámicas del inicio
   Categorías y flyers toman las fotos de tus productos (Google Sheets);
   "Destacados" muestra productos reales con precio.
   ============================================================ */
(function () {
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const CAT_COLOR = { aceites: '#f5b400', caja: '#159de0', industrial: '#8b7cf6', grasas: '#ff7a2f', refrigerantes: '#2ed3a0', urea: '#3fa7ff', aditivos: '#ff5d73' };
  const imgTag = src => `<img src="${esc(src)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">`;

  // Hasta n fotos distintas (de productos distintos y, si se puede, de marcas distintas)
  function pickImages(fn, n = 3) {
    const out = [], imgs = new Set(), groups = new Set(), brands = new Set();
    const list = PRODUCTS.filter(p => p.image && fn(p));
    for (const pass of [0, 1]) for (const p of list) {
      if (out.length >= n) break;
      if (imgs.has(p.image) || groups.has(p.group) || (pass === 0 && brands.has(p.brand))) continue;
      out.push(p.image); imgs.add(p.image); groups.add(p.group); brands.add(p.brand);
    }
    return out;
  }

  function renderTiles() {
    const box = $('cat-tiles'); if (!box) return;
    box.innerHTML = CATEGORIES.filter(c => PRODUCTS.some(p => p.cat === c.id)).map(c => {
      const imgs = pickImages(p => p.cat === c.id, 3);
      const order = imgs.length === 3 ? [imgs[1], imgs[0], imgs[2]] : imgs;   // el mejor, al centro
      return `<a class="ct" href="tienda.html?cat=${encodeURIComponent(c.id)}" style="--a:${CAT_COLOR[c.id] || '#f5b400'}">
        <h3>${esc(c.name)}${c.desc ? `<small>${esc(c.desc)}</small>` : ''}</h3>
        <div class="ct-art"><span class="ct-icon">${svgIcon(c.icon, 46)}</span>${order.map(imgTag).join('')}</div>
        <span class="ct-foot">Encuéntralos aquí</span></a>`;
    }).join('');
  }

  function renderFlyers() {
    const box = $('fly-grid'); if (!box || typeof HOME_FLYERS === 'undefined') return;
    box.innerHTML = HOME_FLYERS.map((f, i) => {
      const href = `tienda.html?brand=${encodeURIComponent(f.brand)}`;
      if (f.image) return `<a class="fl fl-img" href="${href}" aria-label="${esc(f.brand)}"><img src="${esc(f.image)}" alt="${esc(f.brand)}" loading="lazy"></a>`;
      const imgs = pickImages(p => p.brand === f.brand, i === 0 ? 3 : 2);
      const order = imgs.length === 3 ? [imgs[1], imgs[0], imgs[2]] : imgs;
      return `<a class="fl" href="${href}" style="--c1:${f.c1};--c2:${f.c2}">
        <span class="fl-tag">${esc((BRANDS.find(b => b.id === f.brand) || { name: f.brand }).name)}</span>
        <span class="fl-k">${esc(f.kicker)}</span><span class="fl-t">${esc(f.title)}</span>
        <span class="fl-s">${esc(f.sub)}</span>
        <span class="fl-cta"><span>Ver productos →</span></span>
        <span class="fl-ico">${svgIcon('drop', 84)}</span>
        <span class="fl-art">${order.map(imgTag).join('')}</span></a>`;
    }).join('');
  }

  /* ---- Destacados ---- */
  function featGroups(cat) {
    const map = new Map();
    PRODUCTS.filter(p => p.price != null && (cat === 'all' || p.cat === cat)).forEach(p => { if (!map.has(p.group)) map.set(p.group, []); map.get(p.group).push(p); });
    const groups = [...map.values()].map(v => v.sort((a, b) => a.liters - b.liters));
    groups.sort((a, b) => (!!b[0].image - !!a[0].image));                 // primero los que tienen foto
    return groups.slice(0, 8);
  }
  function renderFeat(cat) {
    const grid = $('feat-grid'); if (!grid) return;
    const groups = featGroups(cat);
    grid.innerHTML = groups.length ? groups.map(g => {
      const p = g[0], brand = (BRANDS.find(b => b.id === p.brand) || { name: p.brand }).name;
      return `<article class="card" data-go="${esc(p.id)}">
        <div class="card-media"><div class="prod-image-slot">${svgIcon(p.icon, 60)}${p.image ? imgTag(p.image) : ''}</div><div class="view-hint">Ver ficha técnica</div></div>
        <div class="card-body"><div class="card-brand">${esc(brand)}</div>
          <h3 class="card-title"><a href="producto.html?id=${encodeURIComponent(p.id)}">${esc(p.name)}</a></h3>
          <div class="card-meta">${g.length > 1 ? g.length + ' presentaciones' : esc(p.unit)}</div>
          <div class="card-price"><span class="price-now mono">${g.length > 1 ? 'Desde ' : ''}S/ ${p.price.toFixed(2)}</span></div>
          <div class="card-actions"><button class="add-btn" data-add="${esc(p.id)}">🛒 Agregar</button></div></div></article>`;
    }).join('') : '<p class="ck-hint">Pronto verás aquí nuestros productos.</p>';
  }
  function renderFeatTabs() {
    const tabs = $('feat-tabs'); if (!tabs) return;
    const cats = CATEGORIES.filter(c => PRODUCTS.some(p => p.cat === c.id && p.price != null)).slice(0, 5);
    tabs.innerHTML = `<button class="on" data-c="all">Todos</button>` + cats.map(c => `<button data-c="${c.id}">${esc(c.name)}</button>`).join('');
    tabs.onclick = e => { const b = e.target.closest('button'); if (!b) return; tabs.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); renderFeat(b.dataset.c); };
    $('feat-grid').onclick = e => {
      const add = e.target.closest('[data-add]'); if (add) { addToCart(add.dataset.add); return; }
      if (e.target.closest('a')) return;
      const c = e.target.closest('[data-go]'); if (c) location.href = 'producto.html?id=' + encodeURIComponent(c.dataset.go);
    };
  }

  function reveal() {
    const els = document.querySelectorAll('.rv:not(.in)');
    if (!('IntersectionObserver' in window)) { els.forEach(e => e.classList.add('in')); return; }
    const io = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } }), { threshold: .08, rootMargin: '0px 0px -40px 0px' });
    els.forEach(e => io.observe(e));
  }

  document.addEventListener('DOMContentLoaded', async () => {
    reveal();
    if ($('steps-pay') && typeof payLogos === 'function') $('steps-pay').innerHTML = payLogos(['yape', 'bcp', 'bbva', 'visa'], 'xs');
    try { await window.productsReady; } catch (e) {}
    renderTiles(); renderFlyers(); renderFeatTabs(); renderFeat('all'); reveal();
    if (typeof updateCartUI === 'function') updateCartUI();
  });
})();
