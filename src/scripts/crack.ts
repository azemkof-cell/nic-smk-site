/** Маяк на трещине: кнопка проигрывает ролик, ползунок листает тот же ролик по кадрам */
import { arm } from './film';
const FPS = 24, FRAMES = 71;
// та же кривая движения, что в 3D-сцене: стена ползёт и трижды подаётся рывком
const st = (x: number, a: number, b: number) => { const q = Math.min(1, Math.max(0, (x - a) / (b - a))); return q * q * (3 - 2 * q); };
const move = (p: number) => 0.3 * p + 0.7 * (0.22 * st(p, 0.08, 0.2) + 0.36 * st(p, 0.31, 0.43) + 0.42 * st(p, 0.55, 0.68));

export function initCrack(el: HTMLElement) {
  const q = <T extends Element = HTMLElement>(s: string) => el.querySelector(s) as unknown as T;
  const range = q<HTMLInputElement>('input'), film = q<HTMLVideoElement>('video');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const text = (s: string, t: string) => { const e = q(s); if (e.textContent !== t) e.textContent = t; };
  let raf = 0, want = -1;
  // если сервер не даёт мотать ролик, ползунок показывает ближайший отдельный кадр
  const STILLS = [0, 8, 16, 24, 32, 40, 46, 54, 62, 70], still = q<HTMLImageElement>('.crk__s'), src = (i: number) => el.dataset.still!.replace('%', String(i));
  const canSeek = () => film.seekable.length > 0 && film.seekable.end(film.seekable.length - 1) > 1;
  const cache: HTMLImageElement[] = [];
  new IntersectionObserver((e, o) => { if (e.some((x) => x.isIntersecting)) { o.disconnect(); arm(film); } }, { rootMargin: '900px' }).observe(el);
  const toFrame = (v: number) => (v / 6) * (FRAMES - 1), toMonth = (f: number) => (f / (FRAMES - 1)) * 6;
  const mm = (x: number) => x.toLocaleString('ru-RU', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + ' мм';
  const label = (v: number) => {
    const k = move(v / 6);
    text('[data-w]', (2.5 * k >= 0.05 ? '+' : '') + mm(2.5 * k)); text('[data-h]', mm(k));
    text('[data-m]', v < 0.5 ? 'Старт' : Math.round(v) + ' мес.');
    text('[data-state]', k < 0.03 ? 'Маяк установлен, перекрестие на нуле.' : v < 4.2 ? 'Перекрестие ушло с нуля: стена движется, трещина живая.' : 'Трещина растёт. В отчёте будут причина, расчёт и способ усиления.');
    text('[data-go]', v >= 6 ? 'Вернуться к началу' : 'Прошло полгода');
    el.classList.toggle('end', v >= 6); el.classList.toggle('mid', v > 0 && v < 6);
  };
  const seek = () => { if (want < 0 || film.seeking || film.readyState < 1) return; const t = want; want = -1; film.currentTime = t; };
  film.addEventListener('seeked', seek); film.addEventListener('loadeddata', seek);
  const show = (v: number) => {
    label(v);
    if (canSeek()) { el.classList.remove('step'); want = (toFrame(v) + 0.5) / FPS; seek(); return; }
    if (!cache.length) STILLS.forEach((_, i) => { cache[i] = new Image(); cache[i].src = src(i); });
    const f = toFrame(v); let n = 0; STILLS.forEach((x, i) => { if (Math.abs(x - f) < Math.abs(STILLS[n] - f)) n = i; });
    const go = () => { still.src = cache[n].src; el.classList.add('step'); };
    if (cache[n].complete) go(); else cache[n].onload = go;
  };
  const stop = () => { cancelAnimationFrame(raf); film.pause(); };
  const finish = () => { cancelAnimationFrame(raf); range.value = '6'; label(6); };
  film.addEventListener('ended', finish);
  range.addEventListener('input', () => { stop(); show(+range.value); });
  q('[data-go]').addEventListener('click', () => {
    stop(); want = -1; el.classList.remove('step');
    if (+range.value >= 6) { range.value = '0'; show(0); return; }
    if (calm) { finish(); return; }
    const tick = () => { if (!el.isConnected) return; const v = Math.max(0.02, Math.min(5.98, toMonth(film.currentTime * FPS))); range.value = String(v); label(v); if (!film.paused && !film.ended) raf = requestAnimationFrame(tick); };
    if (film.readyState) film.currentTime = (toFrame(+range.value) + 0.5) / FPS;
    film.play().then(() => { raf = requestAnimationFrame(tick); }).catch(finish);
  });
}
