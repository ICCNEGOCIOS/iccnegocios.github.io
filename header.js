/* ============================================================
   HEADER.JS — buscador del encabezado con sugerencias de productos
   Escribe 2+ letras → aparecen coincidencias; Enter va a la tienda.
   ============================================================ */
(function () {
  const form = document.getElementById('hdr-search'), input = document.getElementById('hdr-q'), box = document.getElementById('hdr-suggest');
  if (!form || !input || !box) return;
  const flat = t => String(t).toLowerCase().replace(/[-.]/g, '');
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let active = -1, timer;

  const q0 = new URLSearchParams(location.search).get('q'); if (q0 && /tienda/.test(location.pathname)) input.value = q0;

  async function show() {
    const words = input.value.trim().split(/\s+/).filter(Boolean).map(flat);
    if (input.value.trim().length < 2) { box.hidden = true; return; }
    try { await window.productsReady; } catch (e) {}
    const seen = new Set(), hits = [];
    for (const p of PRODUCTS) {
      if (seen.has(p.group)) continue;
      const hay = flat(`${p.name} ${p.brand} ${p.code} ${p.grade || ''} ${p.api || ''}`);
      if (words.every(w => hay.includes(w))) { seen.add(p.group); hits.push(p); if (hits.length === 6) break; }
    }
    active = -1;
    box.innerHTML = hits.length
      ? hits.map(p => {
          const from = Math.min(...PRODUCTS.filter(x => x.group === p.group && x.price != null).map(x => x.price));
          return `<a href="producto.html?id=${encodeURIComponent(p.id)}"><span class="sg-img">${svgIcon(p.icon, 22)}${p.image ? `<img src="${esc(p.image)}" alt="" referrerpolicy="no-referrer" onerror="this.remove()">` : ''}</span><span class="sg-t"><b>${esc(p.name)}</b><small>${esc(p.brand)}</small></span><span class="sg-p">${isFinite(from) ? 'desde S/ ' + from.toFixed(2) : 'Cotizar'}</span></a>`;
        }).join('') + `<a class="sg-all" href="tienda.html?q=${encodeURIComponent(input.value.trim())}">Ver todos los resultados →</a>`
      : `<div class="sg-empty">No encontramos “${esc(input.value.trim())}”. <a href="cotizar.html">Pide tu cotización</a></div>`;
    box.hidden = false;
  }
  input.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(show, 160); });
  input.addEventListener('focus', () => { if (input.value.trim().length >= 2) show(); });
  input.addEventListener('keydown', e => {
    const items = [...box.querySelectorAll('a')];
    if (e.key === 'Escape') box.hidden = true;
    if (!items.length || box.hidden) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault(); active = (active + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
      items.forEach((a, i) => a.classList.toggle('on', i === active));
    }
    if (e.key === 'Enter' && active >= 0) { e.preventDefault(); location.href = items[active].href; }
  });
  document.addEventListener('click', e => { if (!form.contains(e.target)) box.hidden = true; });
})();
