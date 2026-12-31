/** Переключатель объектов контроля: вкладки, сцены и (если есть) описания */
const root = document.querySelector<HTMLElement>('[data-objects]');
if (root) {
  const all = (s: string) => [...root.querySelectorAll<HTMLElement>(s)];
  const tabs = all('[data-tab]'), scenes = all('[data-scene]'), panels = all('[data-panel]');
  let cur = 0;
  const bar = tabs[0]?.parentElement;
  // подсветка идёт по этапам в порядке работ; нажатый в списке этап показываем сразу
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let st = -1, tick = 0;
  const step = (k: number) => { st = k; [scenes[cur], panels[cur]].forEach((b) => b?.querySelectorAll('[data-n]').forEach((x) => x.classList.toggle('on', x.getAttribute('data-n') === String(k)))); };
  const count = () => panels[cur]?.querySelectorAll('li').length || scenes[cur].querySelectorAll('.cl span').length;
  const run = (wait: number) => { clearInterval(tick); clearTimeout(tick); step(still ? 0 : -1); if (still) return; tick = window.setTimeout(() => { step(0); tick = window.setInterval(() => { if (!root.isConnected) return clearInterval(tick); const r = scenes[cur].getBoundingClientRect(); if (!document.hidden && r.bottom > 0 && r.top < innerHeight) step((st + 1) % count()); }, 1500); }, wait); };
  panels.forEach((p) => p.querySelectorAll<HTMLElement>('li').forEach((l) => l.addEventListener('click', () => { clearInterval(tick); clearTimeout(tick); step(+l.dataset.n!); })));
  const pick = (n: number) => {
    cur = n;
    // выбранная вкладка всегда видна целиком (двигаем только полосу вкладок, не страницу)
    if (bar && bar.scrollWidth > bar.clientWidth) { const b = bar.getBoundingClientRect(), t = tabs[n].getBoundingClientRect(); bar.scrollTo({ left: bar.scrollLeft + t.left - b.left - (b.width - t.width) / 2, behavior: 'smooth' }); }
    tabs.forEach((t, i) => {
      t.setAttribute('aria-selected', String(i === n));
      t.tabIndex = i === n ? 0 : -1;
      scenes[i].hidden = i !== n;
      if (panels[i]) panels[i].hidden = i !== n;
    });
    run(3000);
  };
  // картинки скрытых сцен грузим заранее, чтобы анимация не шла по пустому месту
  const warm = () => root.querySelectorAll('img').forEach((i) => { i.loading = 'eager'; new Image().src = i.src; });
  setTimeout(warm, 1200);
  let timer = 0;
  const stop = () => { clearInterval(timer); root.classList.remove('auto'); };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => { stop(); pick(i); });
    t.addEventListener('keydown', (e) => {
      const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!d) return;
      stop();
      const k = (i + d + tabs.length) % tabs.length;
      pick(k); tabs[k].focus();
    });
  });
  pick(0);
  if (root.hasAttribute('data-auto') && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    root.classList.add('auto');
    timer = window.setInterval(() => {
      if (!root.isConnected) return clearInterval(timer);
      const r = root.getBoundingClientRect();
      if (!document.hidden && r.bottom > 200 && r.top < innerHeight - 200) pick((cur + 1) % tabs.length);
    }, 14000);
  }
}
