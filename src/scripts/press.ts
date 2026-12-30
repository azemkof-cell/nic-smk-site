/** Пресс: под нагрузкой меняются кадры с трещинами, при 340 кН включается ролик разрушения, затем кадр с остатком образца */
import { arm, phone } from './film';
const FAIL = 340, AT = [0, 0.4, 0.55, 0.7, 0.85, 1];

export function initPress(el: HTMLElement) {
  const q = <T extends Element = HTMLElement>(s: string) => el.querySelector(s) as unknown as T;
  const range = q<HTMLInputElement>('input'), btn = q<HTMLButtonElement>('[data-go]'), cv = q<HTMLCanvasElement>('canvas'), cx = cv.getContext('2d')!, film = q<HTMLVideoElement>('video');
  if (phone()) { cv.width = 1280; cv.height = 720; }
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, W = cv.width, H = cv.height;
  const shots = el.dataset.shots!.split(' ').map(() => new Image()), end = new Image();
  let load = 0, failed = false, auto = 0;
  // тяжёлые кадры и ролик грузятся, когда блок уже близко
  new IntersectionObserver((e, o) => {
    if (!e.some((x) => x.isIntersecting)) return;
    o.disconnect(); arm(film);
    el.dataset.shots!.split(' ').forEach((s, i) => { shots[i].onload = paint; shots[i].src = s; }); end.onload = paint; end.src = el.dataset.end!;
  }, { rootMargin: '900px' }).observe(el);

  function paint() {
    cx.globalAlpha = 1;
    if (failed) { if (end.naturalWidth) cx.drawImage(end, 0, 0, W, H); return; }
    let i = 0; while (i < AT.length - 2 && load > AT[i + 1]) i++;
    const a = shots[i], b = shots[i + 1]; if (!a.naturalWidth) return;
    const k = Math.max(0, Math.min(1, (load - AT[i]) / (AT[i + 1] - AT[i])));
    cx.drawImage(a, 0, 0, W, H);
    if (b.naturalWidth && k > 0) { cx.globalAlpha = i ? k : Math.max(0, k * 3 - 2); cx.drawImage(b, 0, 0, W, H); }
  }
  const text = (s: string, t: string) => { const e = q(s); if (e.textContent !== t) e.textContent = t; };
  const over = () => el.classList.remove('film');
  film.addEventListener('ended', over);
  const set = (kn: number) => {
    const was = failed; load = Math.min(1, kn / FAIL); failed = kn >= FAIL;
    const v = Math.min(kn, FAIL);
    text('[data-kn]', Math.round(v) + ' кН'); text('[data-mpa]', (v * 0.095).toLocaleString('ru-RU', { maximumFractionDigits: 1 }) + ' МПа');
    text('[data-state]', failed ? 'Разрушение при 340 кН. Прочность 32,3 МПа, примерно как у бетона класса В25.' : load > 0.8 ? 'Ещё немного, образец на пределе.' : load > 0.4 ? 'Пошли трещины.' : kn ? 'Кубик держит.' : 'Нажмите кнопку или тяните ползунок.');
    text('[data-go]', failed ? 'Новый образец' : 'Сжать до разрушения');
    el.classList.toggle('strain', load > 0.62 && !failed); el.style.setProperty('--k', String(load));
    if (failed && was) return;
    if (failed && !calm) {
      // на айфоне ролик оживает только после касания, поэтому просто запускаем и ждём первого кадра
      let on = false; const late = setTimeout(() => { if (!on) { film.pause(); paint(); } }, 2500);
      if (film.readyState) film.currentTime = 0;
      film.play().then(() => { on = true; clearTimeout(late); if (!failed) return film.pause(); el.classList.add('film'); paint(); }).catch(() => { clearTimeout(late); over(); paint(); });
    }
    else { if (was) { film.pause(); over(); } paint(); }
    el.classList.toggle('fail', failed);
  };
  const stop = () => { cancelAnimationFrame(auto); auto = 0; };
  range.addEventListener('input', () => { stop(); set(+range.value); });
  btn.addEventListener('click', () => {
    stop();
    if (failed) { range.value = '0'; set(0); return; }
    const from = +range.value, t0 = performance.now(), D = calm ? 1 : 2600 * (1 - from / FAIL) + 300;
    const go = (n: number) => { if (!el.isConnected) return; const k = Math.min(1, Math.max(0, (n - t0) / D)), kn = from + (FAIL - from) * k; range.value = String(kn); set(k >= 1 ? FAIL : kn); auto = k < 1 ? requestAnimationFrame(go) : 0; };
    auto = requestAnimationFrame(go);
  });
}
