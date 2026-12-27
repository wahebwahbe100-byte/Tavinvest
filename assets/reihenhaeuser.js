'use strict';
(() => {
  const panel = document.getElementById('plan-view');
  if (!panel || !panel.showModal) return;
  const items = [...document.querySelectorAll('#reihenhaeuser [data-drawing]')];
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
  items.forEach((item, i) => {
    item.setAttribute('aria-haspopup','dialog');
    item.setAttribute('aria-controls',panel.id);
    item.addEventListener('click', event => {
      if (event.ctrlKey || event.shiftKey || event.metaKey || event.altKey || event.button) return;
      event.preventDefault();
      display(i);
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
  const project = document.getElementById('reihenhaeuser');
  if (!dock || !project) return;
  const protectedAreas = [...project.querySelectorAll('.townhouse-image, .townhouse-copy p, h2, .plan-strip, .btn')];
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
