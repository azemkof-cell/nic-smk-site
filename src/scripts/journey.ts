/** Четыре этапа проигрываются один раз за 3,5 секунды, когда блок виден. Прокрутку не держим. Этап можно нажать */
const AT = [0.2, 0.43, 0.745, 1];
export function initJourney(el: HTMLElement) {
  const steps = [...el.querySelectorAll<HTMLElement>('[data-step]')], still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let raf = 0, cur = 0, on = -1;
  const paint = (p: number) => {
    cur = p;
    [[0, 0.2], [0.24, 0.42], [0.46, 0.74], [0.76, 0.94]].forEach(([a, b], i) => el.style.setProperty('--s' + (i + 1), Math.min(1, Math.max(0, (p - a) / (b - a))).toFixed(3)));
    const n = p < 0.23 ? 0 : p < 0.45 ? 1 : p < 0.75 ? 2 : 3;
    if (n !== on) { on = n; steps.forEach((s, i) => { s.parentElement!.classList.toggle('on', i === n); s.parentElement!.classList.toggle('was', i < n); if (i === n) s.setAttribute('aria-current', 'step'); else s.removeAttribute('aria-current'); }); }
  };
  const play = (to: number, ms: number) => {
    cancelAnimationFrame(raf);
    const from = cur, t0 = performance.now();
    const go = (now: number) => { if (!el.isConnected) return; const t = still ? 1 : Math.min(1, Math.max(0, (now - t0) / ms)); paint(from + (to - from) * t); if (t < 1) raf = requestAnimationFrame(go); };
    raf = requestAnimationFrame(go);
  };
  paint(still ? 1 : 0);
  if (!still) { const io = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { io.disconnect(); play(1, 3500); } }, { threshold: 0.4 }); io.observe(el.querySelector('.jr__v')!); }
  steps.forEach((s, i) => s.addEventListener('click', () => play(AT[i], 700)));
}
