/** Монолит: схема вертикальных конструкций и плиты, как в комплекте КР. Прибор закрашивает конструкции по прочности */
type R = [number, number, number, number];
interface El { n: string; k: string; r: R[]; ax: string; pts: [number, number][]; hit: number; v: number }
const H = 1140, T = 22, C = 34, BR = 108, LIM = 28;
const AX = [190, 460, 730, 1000, 1270, 1540], AY = [130, 400, 670, 940], NX = '123456', NY = 'ГВБА'; // шаг осей 4 500 мм, 60 точек на метр
const g = (x: number, y: number, a: number, b: number, r: number, s: number) => Math.exp(-(((x - a) / r) ** 2 + ((y - b) / s) ** 2));
const field = (x: number, y: number) => 37.2 + 1.4 * Math.sin(x / 190 + y / 260) + 1 * Math.cos(y / 130 - x / 310)
  - 14 * g(x, y, 1266, 806, 200, 250) - 5.5 * g(x, y, 1000, 560, 150, 130) - 4 * g(x, y, 330, 330, 210, 150);
const stops: [number, number[]][] = [[22, [150, 28, 22]], [27.4, [222, 68, 44]], [28.6, [240, 128, 48]], [32, [242, 188, 52]], [36, [236, 224, 176]], [40, [246, 246, 241]]];
const color = (v: number) => {
  if (v <= stops[0][0]) return stops[0][1];
  for (let i = 1; i < stops.length; i++) if (v <= stops[i][0]) {
    const [a, A] = stops[i - 1], [b, B] = stops[i], k = (v - a) / (b - a);
    return A.map((c, j) => c + (B[j] - c) * k);
  }
  return stops[5][1];
};
function build(): El[] {
  const L: El[] = [], c: Record<string, number> = {};
  const add = (k: string, m: string, ax: string, ...r: R[]) => {
    c[m] = (c[m] || 0) + 1; const pts: [number, number][] = [];
    r.forEach(([x, y, w, h]) => { const n = Math.max(2, Math.round(Math.max(w, h) / 26)); for (let i = 0; i < n; i++) pts.push([x + (w > h ? (w * (i + 0.5)) / n : w / 2), y + (w > h ? h / 2 : (h * (i + 0.5)) / n)]); });
    L.push({ n: k + ' ' + m + '-' + c[m], k, r, ax, pts, hit: 0, v: pts.reduce((s, p) => s + field(p[0], p[1]), 0) / pts.length });
  };
  const t = T / 2, m = (x: number, y: number, w: number, h: number): R => [x - t, y - t, w, h];
  const col = (i: number, j: number) => add('Колонна', 'Км', NX[i] + '/' + NY[j], [AX[i] - C / 2, AY[j] - C / 2, C, C]);
  const pil = (i: number, j: number, up: boolean) => add('Пилон', 'Пл', NX[i] + '/' + NY[j], up ? [AX[i] - t, AY[j] - 54, T, 108] : [AX[i] - 54, AY[j] - t, 108, T]);
  add('Стена', 'См', '1/Г', m(190, 130, 180, T), m(190, 130, T, 180));
  [1, 2, 3, 4].forEach((i) => pil(i, 0, false)); col(5, 0);
  pil(0, 1, true); pil(0, 2, true); pil(5, 1, true); pil(5, 2, true);
  col(1, 1); col(1, 2); col(4, 1); col(4, 2);
  add('Стена', 'См', '3/Б–В', m(730, 400, T, 270 + T)); add('Стена', 'См', '4/Б–В', m(1000, 400, T, 270 + T));
  add('Стена', 'См', 'В/3–4', [730 + t, 400 - t, 78, T], [900, 400 - t, 100 - t, T]); add('Стена', 'См', 'Б/3–4', [730 + t, 670 - t, 270 - T, T]); add('Стена', 'См', '3–4', [865 - t, 480, T, 190 - t]);
  col(0, 3); [1, 2, 3, 4].forEach((i) => pil(i, 3, false));
  add('Стена', 'См', '6/А', [1540 + t - 180, 940 - t, 180, T], [1540 - t, 940 + t - 180, T, 180]);
  return L;
}

export function initScan(el: HTMLElement) {
  const q = <T extends Element = HTMLElement>(s: string) => el.querySelector(s) as unknown as T;
  const cv = q<HTMLCanvasElement>('[data-cv]'), cx = cv.getContext('2d')!, btn = q<HTMLButtonElement>('[data-all]'), E = build();
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mk = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = Math.max(1, w); c.height = Math.max(1, h); return c; };
  // на телефоне показываем часть плана крупнее, чтобы подписи читались
  let small = false, VX = 0, VW = 1680, S = 1, base = mk(1, 1), hot = base, mask = base, tmp = base, brush = base;
  let px = 1130, py = 270, live = false, queued = false, sweep = -1, done = false, near: El | null = null;
  const shown = () => E.filter((e) => e.pts[0][0] > VX + 100);

  function plan(c: CanvasRenderingContext2D, heat: HTMLCanvasElement | null) {
    const fs = small ? 35 : 28, ink = '#14171A'; c.textBaseline = 'middle';
    if (!heat) { c.fillStyle = ink; c.fillRect(0, 0, c.canvas.width, c.canvas.height); }
    c.setTransform(S, 0, 0, S, -VX * S, 0);
    const t = T / 2, slab = () => { c.beginPath(); const l = small ? VX + 86 : 130; c.rect(l, 76, 1600 - l, 924); c.rect(730 + t, 400 + t, 135 - T, 270 - T); c.rect(865 + t, 400 + t, 135 - T, 270 - T); };
    const L = VX + (small ? 40 : 52), rad = small ? 34 : 29, bot = H - rad - 3, dy = bot - rad - 12, vis = (x: number) => x > VX + 90;
    slab();
    if (heat) { c.save(); c.clip('evenodd'); c.drawImage(heat, 0, 0, 1680, H); } else { c.fillStyle = '#20262A'; c.fill('evenodd'); }
    c.strokeStyle = heat ? 'rgba(20,23,26,.3)' : 'rgba(255,255,255,.34)'; c.lineWidth = 2; c.setLineDash([34, 8, 6, 8]); c.beginPath();
    AX.forEach((x) => { if (vis(x)) { c.moveTo(x, 34); c.lineTo(x, bot - rad); } }); AY.forEach((y) => { c.moveTo(L + rad, y); c.lineTo(1650, y); }); c.stroke(); c.setLineDash([]);
    if (heat) c.restore();
    else {
      c.textAlign = 'center';
      const bub = (x: number, y: number, n: string) => { c.beginPath(); c.arc(x, y, rad, 0, 7); c.fillStyle = ink; c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.stroke(); c.fillStyle = '#fff'; c.font = `600 ${fs + 3}px Golos, sans-serif`; c.fillText(n, x, y + 2); };
      AX.forEach((x, i) => { if (vis(x)) bub(x, bot, NX[i]); }); AY.forEach((y, i) => bub(L, y, NY[i]));
      c.font = `500 ${fs - 4}px Golos, sans-serif`; c.strokeStyle = 'rgba(255,255,255,.6)'; c.fillStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 2;
      for (let i = 1; i < 6; i++) if (vis(AX[i - 1])) { const a = AX[i - 1], b = AX[i]; c.beginPath(); c.moveTo(a, dy); c.lineTo(b, dy); [a, b].forEach((x) => { c.moveTo(x - 8, dy + 8); c.lineTo(x + 8, dy - 8); }); c.stroke(); c.fillText('4500', (a + b) / 2, dy - fs * 0.56); }
      slab(); c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 3; c.stroke();
      // лифт и лестница
      const x0 = 730 + t, x1 = 865 - t, x2 = 865 + t, x3 = 1000 - t, y0 = 400 + t, y1 = 670 - t;
      c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 2; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.moveTo(x1, y0); c.lineTo(x0, y1); for (let y = 470; y < 645; y += 21) { c.moveTo(x2, y); c.lineTo(x3, y); } c.stroke();
    }
    // конструкции: до проверки серые со штриховкой, после — одним цветом своей прочности
    for (const e of E) {
      if (e.r[0][0] + e.r[0][2] < VX) continue;
      const bad = e.v < LIM, k = color(bad ? e.v - 2.5 : e.v);
      c.save(); c.beginPath(); e.r.forEach((r) => c.rect(...r)); c.clip();
      c.fillStyle = heat ? `rgb(${k.map(Math.round).join()})` : '#A3A9AC'; c.fillRect(VX, 0, VW, H);
      if (!heat) { const [x, y] = e.r[0]; c.strokeStyle = 'rgba(20,23,26,.6)'; c.lineWidth = 2.5; c.beginPath(); for (let q = -520; q < 520; q += 12) { c.moveTo(x + q, y + 320); c.lineTo(x + q + 640, y - 320); } c.stroke(); }
      c.restore(); c.strokeStyle = heat ? ink : '#fff'; c.lineWidth = heat ? 5 : 3; c.beginPath();
      if (e.r.length > 1 && e.r[1][3] > 100) { const [a, b] = e.r, dn = b[1] >= a[1]; (dn ? [[a[0], a[1]], [a[0] + a[2], a[1]], [a[0] + a[2], a[1] + T], [b[0] + T, a[1] + T], [b[0] + T, b[1] + b[3]], [b[0], b[1] + b[3]]] : [[a[0], a[1]], [b[0], a[1]], [b[0], b[1]], [b[0] + T, b[1]], [b[0] + T, a[1] + T], [a[0], a[1] + T]]).forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); }
      else e.r.forEach((r) => c.rect(...r));
      c.stroke();
    }
    // марки
    c.textAlign = 'left'; c.font = `500 ${fs}px Golos, sans-serif`; c.fillStyle = heat ? ink : 'rgba(255,255,255,.88)';
    for (const e of E) {
      const [x, y, w, h] = e.r[0], n = e.n.split(' ')[1], tw = c.measureText(n).width; if (x < VX + 100 || (e.k === 'Стена' && !(e.r.length > 1 && e.r[1][3] > 100))) continue;
      if (w > h) c.fillText(n, x + (n === 'См-1' ? T + 14 : 2), y > 900 ? y - fs * 0.75 : y + h + fs * 0.8); else c.fillText(n, x + w + 12 + tw > 1595 ? x - tw - 12 : x + w + 12, y - fs * 0.2);
    }
    if (!small) { c.fillText('Плита Пм-1', 492, 520); c.fillText('t = 200', 492, 520 + fs * 1.25); }
    c.setTransform(1, 0, 0, 1, 0, 0);
  }
  function setup() {
    const cw = cv.clientWidth || 800; small = innerWidth < 700; VX = small ? 566 : 0; VW = 1680 - VX;
    S = Math.min(1, (cw * Math.min(devicePixelRatio || 1, 2)) / VW); const w = Math.round(VW * S), h = Math.round(H * S);
    cv.style.aspectRatio = VW + '/' + H; if (cv.width === w && base.width === w) return; cv.width = w; cv.height = h;
    base = mk(w, h); hot = mk(w, h); tmp = mk(w, h); const old = mask; mask = mk(w >> 1, h >> 1); if (old.width > 1) mask.getContext('2d')!.drawImage(old, 0, 0, mask.width, mask.height);
    plan(base.getContext('2d')!, null);
    // карту прочности считаем отдельной задачей, чтобы прокрутка не замирала
    const to = hot; setTimeout(() => {
    const q4 = small ? 6 : 4, fw = 1680 / q4, fh = Math.ceil(H / q4), f = mk(fw, fh), fc = f.getContext('2d')!, im = fc.createImageData(fw, fh), d = im.data, V = new Float32Array((fw + 1) * (fh + 1));
    for (let y = 0; y <= fh; y++) for (let x = 0; x <= fw; x++) V[y * (fw + 1) + x] = field(x * q4, y * q4);
    for (let y = 0, i = 0; y < fh; y++) for (let x = 0; x < fw; x++, i += 4) {
      const v = V[y * (fw + 1) + x], c = color(v), k = Math.floor(v / 2) !== Math.floor(V[(y + 1) * (fw + 1) + x + 1] / 2) ? 0.7 : 1;
      d[i] = c[0] * k; d[i + 1] = c[1] * k; d[i + 2] = c[2] * k; d[i + 3] = 255;
    }
    fc.putImageData(im, 0, 0);
    plan(to.getContext('2d')!, f); ask();
    }, 80);
    const b = Math.ceil(BR * S); brush = mk(b, b); const bc = brush.getContext('2d')!, gr = bc.createRadialGradient(b / 2, b / 2, b * 0.26, b / 2, b / 2, b / 2);
    gr.addColorStop(0, '#000'); gr.addColorStop(1, 'rgba(0,0,0,0)'); bc.fillStyle = gr; bc.fillRect(0, 0, b, b);
  }
  const mark = (t: (x: number, y: number) => boolean) => E.forEach((e) => e.pts.forEach((p, i) => { if (!(e.hit & (1 << i)) && t(p[0], p[1])) e.hit |= 1 << i; }));
  const ok = (e: El) => e.hit === (1 << e.pts.length) - 1;
  const stamp = (x: number, y: number, k = 1) => { const r = BR * k; mask.getContext('2d')!.drawImage(brush, ((x - VX - r) * S) / 2, ((y - r) * S) / 2, r * S, r * S); mark((a, b) => Math.hypot(a - x, b - y) < r * 0.86); };
  const f1 = (n: number) => n.toLocaleString('ru-RU', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const text = (s: string, t: string) => { const e = q(s); if (e.textContent !== t) e.textContent = t; };
  const find = (x: number, y: number) => { let b: El | null = null, m = 46; for (const e of E) for (const [X, Y, w, h] of e.r) { const d = Math.hypot(Math.max(X - x, 0, x - X - w), Math.max(Y - y, 0, y - Y - h)); if (d < m) { m = d; b = e; } } return b; };
  const draw = () => {
    queued = false; const now = performance.now();
    if (sweep >= 0) {
      const k = calm ? 1 : Math.min(1, (now - sweep) / 1500), x = VX + VW * k; const m = mask.getContext('2d')!; m.fillStyle = '#000'; m.fillRect(0, 0, (mask.width * k), mask.height); mark((a) => a < x); px = Math.min(1660, x); py = 560;
      if (k >= 1) { sweep = -1; done = true; px = 1270; py = 670; near = find(px, py); btn.textContent = 'Начать заново'; }
    }
    const w = cv.width, h = cv.height, t = tmp.getContext('2d')!;
    t.globalCompositeOperation = 'copy'; t.drawImage(mask, 0, 0, w, h); t.globalCompositeOperation = 'source-in'; t.drawImage(hot, 0, 0);
    cx.setTransform(1, 0, 0, 1, 0, 0); cx.drawImage(base, 0, 0); cx.drawImage(tmp, 0, 0); cx.setTransform(S, 0, 0, S, -VX * S, 0);
    if (sweep >= 0) { cx.fillStyle = '#F2BC34'; cx.fillRect(px - 4, 60, 8, 956); }
    else {
      const v = near ? near.v : field(px, py), bad = v < LIM, on = live || E.some((e) => e.hit), u = small ? 1.4 : 1;
      cx.strokeStyle = '#14171A'; cx.lineWidth = 14; cx.beginPath(); cx.arc(px, py, 40 * u, 0, 7); cx.stroke(); cx.strokeStyle = bad && on ? '#FF6A4D' : '#F2BC34'; cx.lineWidth = 7; cx.stroke();
      if (on) {
        const a = f1(v) + ' МПа', b = near ? near.n : 'Плита Пм-1', W = 236 * u, HH = 92 * u, lx = px + 60 * u + W > 1670 ? px - 60 * u - W : px + 60 * u, ly = Math.max(10, Math.min(H - HH - 10, py - HH / 2));
        cx.fillStyle = '#14171A'; cx.fillRect(lx, ly, W, HH); cx.strokeStyle = bad ? '#FF6A4D' : '#F2BC34'; cx.lineWidth = 3; cx.strokeRect(lx, ly, W, HH);
        cx.textAlign = 'left'; cx.textBaseline = 'alphabetic'; cx.fillStyle = '#fff'; cx.font = `500 ${24 * u}px Golos, sans-serif`; cx.fillText(b, lx + 16 * u, ly + 34 * u); cx.fillStyle = bad ? '#FF6A4D' : '#F2BC34'; cx.font = `700 ${36 * u}px Golos, sans-serif`; cx.fillText(a, lx + 16 * u, ly + 74 * u);
      }
      text('[data-v]', on ? f1(v) + ' МПа' : '0 МПа'); text('[data-o]', on ? (near ? near.n + ', оси ' + near.ax : 'плита Пм-1') : 'в конструкции под прибором');
    }
    const L = shown(), n = L.filter(ok), weak = n.filter((e) => e.v < LIM);
    text('[data-c]', n.length + ' из ' + L.length);
    text('[data-s]', weak.length ? (n.length === L.length ? 'Готово. ' : '') + 'Не набрали прочность: ' + weak.map((e) => e.n[0].toLowerCase() + e.n.slice(1)).join(', ') + '. Дальше решают: усиливать или наблюдать.' : n.length ? 'Эти конструкции в порядке. Ведите дальше.' : 'Найдите конструкции, где бетон не набрал прочность.');
    if (sweep >= 0) ask();
  };
  const ask = () => { if (!queued) { queued = true; requestAnimationFrame(draw); } };
  const pos = (e: PointerEvent) => { const r = cv.getBoundingClientRect(); return [VX + ((e.clientX - r.left) * VW) / r.width, ((e.clientY - r.top) * H) / r.height]; };
  const move = (x: number, y: number) => {
    const n = live ? Math.min(24, Math.ceil(Math.hypot(x - px, y - py) / 48)) : 1, a = px, b = py;
    for (let i = 1; i <= n; i++) stamp(live ? a + ((x - a) * i) / n : x, live ? b + ((y - b) * i) / n : y);
    px = x; py = y; near = find(x, y); live = true; ask();
  };
  // телефон: пока прибор не взяли, палец листает страницу; взяли — страница стоит, палец ведёт прибор
  const touch = (e: PointerEvent) => e.pointerType !== 'mouse', wrap = cv.parentElement!, tk = q<HTMLButtonElement>('[data-take]');
  let held = false;
  const hold = (v: boolean) => { if (held === v) return; held = v; wrap.classList.toggle('on', v); tk.textContent = v ? 'Закончить и листать дальше' : 'Проверить пальцем'; tk.setAttribute('aria-pressed', String(v)); if (!v) live = false; };
  tk.addEventListener('click', () => hold(!held));
  cv.addEventListener('click', (e) => { if (!held && sweep < 0 && touch(e as PointerEvent) && matchMedia('(pointer:coarse)').matches) { const [x, y] = pos(e as PointerEvent); live = false; stamp(x, y, 1.35); move(x, y); hold(true); } });
  cv.addEventListener('touchmove', (e) => { if (held && e.cancelable) e.preventDefault(); }, { passive: false });
  const free = () => { live = false; if (held && shown().every(ok)) hold(false); };
  cv.addEventListener('pointerup', (e) => { if (touch(e)) free(); }); cv.addEventListener('pointercancel', () => { live = false; });
  new IntersectionObserver((e) => { if (!e[e.length - 1].isIntersecting) hold(false); }, { threshold: 0.35 }).observe(cv);
  cv.addEventListener('pointermove', (e) => { if (sweep < 0 && (held || !touch(e))) { const [x, y] = pos(e); move(x, y); } });
  cv.addEventListener('pointerleave', () => { live = false; });
  cv.addEventListener('pointerdown', (e) => { if (sweep < 0 && (held || !touch(e))) { const [x, y] = pos(e); live = false; stamp(x, y, 1.35); move(x, y); } });
  btn.addEventListener('click', () => {
    if (sweep >= 0) return;
    hold(false);
    if (done) { mask.getContext('2d')!.clearRect(0, 0, mask.width, mask.height); E.forEach((e) => (e.hit = 0)); done = live = false; near = null; px = 1130; py = 270; btn.textContent = 'Проверить весь этаж'; }
    else sweep = performance.now();
    ask();
  });
  // чертёж строится, только когда блок уже рядом
  const go = () => { setup(); draw(); };
  new IntersectionObserver((e, o) => { if (e.some((x) => x.isIntersecting)) { o.disconnect(); (document.fonts?.ready || Promise.resolve()).then(go); addEventListener('resize', () => { if (el.isConnected) { setup(); ask(); } }); } }, { rootMargin: '700px' }).observe(el);
}
