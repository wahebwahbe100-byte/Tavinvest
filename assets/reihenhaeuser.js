'use strict';
(() => {
  const root = document.querySelector('[data-projekte]');
  const catalogue = window.TavInvestProjekte;
  if (!root || !Array.isArray(catalogue)) return;
  const rentals = root.dataset.projekte === 'miete';
  const euro = new Intl.NumberFormat('de-DE',{style:'currency',currency:'EUR',minimumFractionDigits:0,maximumFractionDigits:2});
  const escape = value => String(value).replace(/[&<>"']/g, ch =>
    ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[ch]);
  const icon = path => '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="'+path+'"/></svg>';
  const expand = icon('M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6');
  const area = icon('M4 3h16v18H4zM4 13h6m4 0h6M10 3v5M10 13v8');
  const calendar = icon('M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM7 3v4m10-4v4M3 10h18m-14 5h3m4 0h3');
  function prices(miete) {
    if (!miete) return '';
    const {kalt, nebenkosten} = miete;
    if (![kalt,nebenkosten].every(Number.isFinite)) return '<p class="project-on-request">Miete auf Anfrage</p>';
    return `<div class="project-prices"><h3>Monatliche Miete pro Haus</h3>
      <dl>
        <div><dt>Kaltmiete</dt><dd>${euro.format(kalt)}</dd></div>
        <div><dt>Nebenkosten</dt><dd>${euro.format(nebenkosten)}</dd></div>
        <div><dt>Gesamtmiete</dt><dd>${euro.format(kalt+nebenkosten)}</dd></div>
      </dl></div>`;
  }
  function card(p,position) {
    const id = escape(p.id);
    const [main,...plans] = p.bilder;
    function picture([label,filename,w,h,alt],isPlan) {
      const src = 'assets/'+encodeURIComponent(p.id)+'/'+encodeURIComponent(filename);
      const img = `<img src="${src}" width="${Number(w)}" height="${Number(h)}" alt="${escape(alt)}" decoding="async" ${position?'loading="lazy"':''}>`;
      return `<a class="${isPlan?'plan-link':'townhouse-image'}" href="${src}" data-drawing="${escape(label)}" aria-label="${isPlan?'Grundriss ':''}${escape(label)} vergrößern">
        ${isPlan?`<span class="plan-paper">${img}</span><span class="plan-label">${escape(label)}${expand}</span>`:
          img+'<span class="project-render">Visualisierung</span><span class="townhouse-expand">'+expand+'</span>'}
      </a>`;
    }
    const date = p.erstbezug ? escape(p.erstbezug.split('-').reverse().join('.')) : '';
    return `<section class="shell townhouse showcase" id="${id}" aria-labelledby="titel-${id}">
      <div class="townhouse-visual">
        ${picture(main,false)}
        ${plans.length?`<div class="project-plans"><h3 id="plaene-${id}">Grundrisse</h3>
          <div class="plan-strip" role="group" aria-labelledby="plaene-${id}">${plans.map(plan=>picture(plan,true)).join('')}</div>
        </div>`:''}
      </div>
      <div class="townhouse-copy">
        <p class="eyebrow">${escape(p.ort)}</p>
        <h2 id="titel-${id}">${escape(p.titel)}${p.miete?' zur Miete':''}</h2>
        <dl class="project-facts">
          <div><dt>${area}Wohnfläche je Haus</dt><dd>${escape(p.flaeche)}</dd></div>
          ${date?`<div><dt>${calendar}Erstbezug geplant</dt><dd><time datetime="${escape(p.erstbezug)}">${date}</time></dd></div>`:''}
        </dl>
        <p class="project-description">${escape(p.text)}</p>
        ${prices(p.miete)}
        <a class="btn" href="kontakt.html?thema=neubau&amp;projekt=${encodeURIComponent(p.id)}#anfrage">${escape(p.anfrage || 'Projekt anfragen')}${icon('M4 12h16m-6-6 6 6-6 6')}</a>
      </div>
    </section>`;
  }
  const projects = catalogue.filter(p => !rentals || p.miete);
  root.innerHTML = projects.map(card).join('');
})();

(() => {
  const panel = document.getElementById('plan-view');
  if (!panel || !panel.showModal) return;
  let items = [];
  const get = selector => panel.querySelector(selector);
  const canvas = get('.plan-canvas'), space = get('.plan-space'), image = get('img');
  const fit = get('#plan-fit'), minus = get('#plan-less'), plus = get('#plan-more');
  const levels = [1, 1.5, 2, 2.5, 3, 4, 5];
  let index = 0, level = 0, drag = null, start = null;
  function sizeImage(nextLevel, point) {
    if (!panel.open) return;
    const rect = image.getBoundingClientRect();
    const cx = point ? point.x : canvas.getBoundingClientRect().left + canvas.clientWidth / 2;
    const cy = point ? point.y : canvas.getBoundingClientRect().top + canvas.clientHeight / 2;
    const x = rect.width ? Math.max(0, Math.min(1, (cx - rect.left) / rect.width)) : .5;
    const y = rect.height ? Math.max(0, Math.min(1, (cy - rect.top) / rect.height)) : .5;
    level = Math.max(0, Math.min(levels.length - 1, nextLevel));
    const scale = levels[level];
    const original = items[index].querySelector('img');
    const ratio = Number(original.getAttribute('width')) / Number(original.getAttribute('height'));
    const w = Math.floor(Math.min(canvas.offsetWidth, canvas.offsetHeight * ratio) * scale);
    const h = Math.floor(w / ratio);
    image.style.width = space.style.width = w + 'px';
    image.style.height = space.style.height = h + 'px';
    canvas.scrollLeft = level ? x * w - canvas.clientWidth / 2 : 0;
    canvas.scrollTop = level ? y * h - canvas.clientHeight / 2 : 0;
    canvas.classList.toggle('zoomed',level > 0);
    fit.textContent = Math.round(scale * 100) + ' %';
    plus.disabled = level === levels.length - 1;
    minus.disabled = level === 0;
  }
  function display(next) {
    index = (next + items.length) % items.length;
    const entry = items[index], title = entry.dataset.drawing;
    get('#plan-name').textContent = title;
    get('#plan-save').href = entry.href;
    get('#plan-save').download = 'TavInvest-' + title + '.webp';
    image.src = entry.href;
    image.alt = entry.querySelector('img').alt;
    canvas.toggleAttribute('data-photo',index === 0);
    if (!panel.open) panel.showModal();
    sizeImage(0);
  }
  document.querySelectorAll('[data-projekte] .townhouse').forEach(project => {
   const group = [...project.querySelectorAll('[data-drawing]')];
   group.forEach((item, i) => {
    item.setAttribute('aria-haspopup','dialog');
    item.setAttribute('aria-controls',panel.id);
    item.addEventListener('click', event => {
      if (event.ctrlKey || event.shiftKey || event.metaKey || event.altKey || event.button) return;
      event.preventDefault();
      items = group;
      get('#plan-back').hidden = get('#plan-next').hidden = items.length < 2;
      display(i);
    });
   });
  });
  get('#plan-close').onclick = () => panel.close();
  get('#plan-back').onclick = () => display(index - 1);
  get('#plan-next').onclick = () => display(index + 1);
  plus.onclick = () => sizeImage(level + 1);
  minus.onclick = () => sizeImage(level - 1);
  fit.onclick = () => sizeImage(0);
  panel.addEventListener('click', event => {
    if (event.target === panel) {
      const r = panel.getBoundingClientRect();
      if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) panel.close();
    }
  });
  panel.addEventListener('keydown', event => {
    if (event.ctrlKey || event.altKey || event.metaKey) return;
    if (event.key === '+' || event.key === '=') sizeImage(level + 1);
    else if (event.key === '-') sizeImage(level - 1);
    else if (event.key === '0') sizeImage(0);
    else if (level && event.target === canvas) return;
    else if (event.key === 'ArrowLeft') display(index - 1);
    else if (event.key === 'ArrowRight') display(index + 1);
    else return;
    event.preventDefault();
  });
  canvas.addEventListener('pointerdown', e => {
    if (e.pointerType === 'touch' || e.button !== 0 || e.target !== space) return;
    drag = {x:e.clientX, y:e.clientY, left:canvas.scrollLeft, top:canvas.scrollTop};
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', e => {
    if (!drag || !level) return;
    canvas.classList.add('dragging');
    canvas.scrollLeft = drag.left + drag.x - e.clientX;
    canvas.scrollTop = drag.top + drag.y - e.clientY;
  });
  canvas.addEventListener('pointerup', e => {
    if (drag && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6) sizeImage(level ? 0 : 2,{x:e.clientX,y:e.clientY});
    drag = null;
  });
  canvas.addEventListener('lostpointercapture', () => {drag = null; canvas.classList.remove('dragging')});
  canvas.addEventListener('touchstart', e => {
    start = e.touches.length === 1 ? e.touches[0] : null;
  },{passive:true});
  canvas.addEventListener('touchcancel', () => {start = null},{passive:true});
  canvas.addEventListener('touchend', e => {
    if (!start) return;
    const point = e.changedTouches[0], dx = point.clientX - start.clientX, dy = point.clientY - start.clientY;
    if (!level && Math.abs(dx) > 46 && Math.abs(dx) > 1.5 * Math.abs(dy)) display(index + (dx > 0 ? -1 : 1));
    else if (Math.hypot(dx,dy) < 7) sizeImage(level ? 0 : 2,{x:point.clientX,y:point.clientY});
    start = null;
  },{passive:true});
  if ('ResizeObserver' in window) new ResizeObserver(() => sizeImage(level)).observe(canvas);
  else window.addEventListener('resize', () => sizeImage(level));
})();

// Keep the existing chat launcher clear of the drawings while scrolling.
(() => {
  const dock = document.getElementById('assistent-launch');
  const project = document.querySelector('[data-projekte]');
  if (!dock || !project) return;
  const protectedAreas = [...project.querySelectorAll('.townhouse-image, .townhouse-copy, .project-plans')];
  let pending = false;
  function refresh() {
    pending = false;
    const rects = protectedAreas.map(el => el.getBoundingClientRect());
    const overlaps = r => r && r.width && rects.some(b =>
      r.left < b.right + 4 && r.right > b.left - 4 && r.top < b.bottom + 5 && r.bottom > b.top - 5);
    const hideButton = overlaps(dock.getBoundingClientRect());
    const hideInvite = overlaps(dock.querySelector('.mi-invite')?.getBoundingClientRect());
    dock.classList.toggle('plan-overlap', Boolean(hideButton));
    dock.classList.toggle('plan-invite-overlap', Boolean(hideInvite));
  }
  function schedule() {
    if (!pending) {pending = true; requestAnimationFrame(refresh)}
  }
  window.addEventListener('scroll', schedule, {passive:true});
  window.addEventListener('resize', schedule);
  window.addEventListener('pageshow', schedule);
  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(schedule);
    observer.observe(project);
    observer.observe(dock);
    const invite = dock.querySelector('.mi-invite');
    if (invite) observer.observe(invite);
  }
  schedule();
})();
