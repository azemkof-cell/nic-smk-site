/** Ток бежит по проводам, утечка бьёт разрядом в стержень заземления, УЗО отключает линию. Координаты по снимку 1088×816 */
type P = [number, number];
const BROWN: P[] = [[234, 250], [248, 180], [300, 118], [390, 104], [470, 135], [535, 190], [568, 235], [605, 290], [640, 380], [660, 480], [690, 570], [735, 625], [790, 650]];
const BLUE: P[] = [[312, 245], [330, 185], [385, 120], [470, 84], [560, 110], [630, 180], [670, 270], [682, 380], [685, 480], [715, 570], [760, 615], [795, 635]];
const FROM: P = [566, 246], TO: P = [546, 440], TRIP = 23;

/** плавная кривая через точки, шаг по длине */
function curve(p: P[]): P[] {
  const raw: P[] = [];
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)];
    for (let k = 0; k < 24; k++) { const t = k / 24, f = (j: 0 | 1) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3); raw.push([f(0), f(1)]); }
  }
  const out: P[] = [raw[0]]; let need = 3;
  for (let i = 1; i < raw.length; i++) { let [x, y] = raw[i - 1]; const [X, Y] = raw[i]; let l = Math.hypot(X - x, Y - y); while (l >= need) { const t = need / l; x += (X - x) * t; y += (Y - y) * t; out.push([x, y]); l -= need; need = 3; } need -= l; }
  return out;
}

export function initRcd(el: HTMLElement) {
  const q = <T extends Element = HTMLElement>(s: string) => el.querySelector(s) as unknown as T;
  const range = q<HTMLInputElement>('input'), btn = q('[data-go]'), cv = q<HTMLCanvasElement>('canvas'), cx = cv.getContext('2d')!, view = q('.rcd__v');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, A = curve(BROWN), B = curve(BLUE).reverse();
  let mA = 0, off = false, auto = 0, seen = false, run = 0, last = 0, t = 0, bolts: { p: P[]; w: number }[] = [], next = 0;
  let sparks: { x: number; y: number; vx: number; vy: number; l: number; m: number }[] = [];

  const bolt = (a: P, b: P, amp: number): P[] => {
    let p: P[] = [a, b];
    for (let d = 0; d < 6; d++) { const n: P[] = []; for (let i = 0; i < p.length - 1; i++) { const u = p[i], v = p[i + 1], l = Math.hypot(v[0] - u[0], v[1] - u[1]), k = (Math.random() - 0.5) * amp * l; n.push(u, [(u[0] + v[0]) / 2 - ((v[1] - u[1]) / l) * k, (u[1] + v[1]) / 2 + ((v[0] - u[0]) / l) * k]); } n.push(b); p = n; }
    return p;
  };
  const line = (p: P[], w: number, c: string) => { cx.lineWidth = w; cx.strokeStyle = c; cx.beginPath(); p.forEach(([x, y], i) => (i ? cx.lineTo(x, y) : cx.moveTo(x, y))); cx.stroke(); };
  const glow = (x: number, y: number, r: number, c: string, a: number) => { const g = cx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, c); g.addColorStop(1, 'rgba(0,0,0,0)'); cx.globalAlpha = a; cx.fillStyle = g; cx.fillRect(x - r, y - r, r * 2, r * 2); cx.globalAlpha = 1; };
  const flow = (p: P[], c: string, a: number) => {
    const gap = 26, head = (t * 62) % gap;
    for (let i = head; i < p.length; i += gap) {
      for (let k = 0; k < 9; k++) { const s = p[Math.floor(i) - k]; if (!s) continue; cx.globalAlpha = a * (1 - k / 9) ** 2; cx.fillStyle = c; cx.beginPath(); cx.arc(s[0], s[1], 5.2 - k * 0.4, 0, 7); cx.fill(); }
    }
    cx.globalAlpha = 1;
  };
  const draw = (now: number) => {
    run = 0;
    if (!el.isConnected) return;
    const dt = Math.min(0.04, (now - last) / 1000); last = now; t += dt;
    cx.clearRect(0, 0, 1088, 816); cx.globalCompositeOperation = 'lighter'; cx.lineCap = cx.lineJoin = 'round';
    if (!off) {
      flow(A, '#FFB43C', 0.85); flow(B, '#7CC4FF', 0.6);
      const k = Math.min(1, mA / TRIP);
      if (k > 0.03) {
        if (now > next) {
          next = now + 40 + Math.random() * (150 - 90 * k); bolts = [];
          const n = 1 + Math.floor(k * 2.6 + Math.random() * 0.8);
          for (let i = 0; i < n; i++) {
            const a: P = [FROM[0] + (Math.random() - 0.5) * 34, FROM[1] + (Math.random() - 0.5) * 22], b: P = [TO[0] + (Math.random() - 0.5) * 34, TO[1] + Math.random() * 6], m = bolt(a, b, 0.36 + k * 0.2);
            bolts.push({ p: m, w: i ? 0.5 : 1 });
            if (Math.random() < k) { const s = m[(m.length * (0.25 + Math.random() * 0.5)) | 0]; bolts.push({ p: bolt(s, [s[0] + (Math.random() - 0.5) * 170, s[1] + 30 + Math.random() * 80], 0.5), w: 0.3 }); }
          }
          if (Math.random() < k) for (let i = 0; i < 1 + k * 4; i++) sparks.push({ x: TO[0], y: TO[1], vx: (Math.random() - 0.5) * 330, vy: -90 - Math.random() * 260, l: 0, m: 0.35 + Math.random() * 0.5 });
        }
        glow(TO[0], TO[1], 70 + 130 * k, 'rgba(120,170,255,.9)', 0.25 + 0.55 * k); glow(FROM[0], FROM[1], 60 + 110 * k, 'rgba(255,170,90,.9)', 0.25 + 0.5 * k);
        for (const b of bolts) { const w = b.w * (0.45 + k); line(b.p, 15 * w, 'rgba(70,120,255,.16)'); line(b.p, 6 * w, 'rgba(130,180,255,.5)'); line(b.p, 2.3 * w, '#fff'); }
      }
    }
    sparks = sparks.filter((s) => (s.l += dt) < s.m);
    for (const s of sparks) { s.vy += 760 * dt; const x = s.x, y = s.y; s.x += s.vx * dt; s.y += s.vy * dt; if (s.y > 770) { s.y = 770; s.vy *= -0.35; s.vx *= 0.6; } cx.globalAlpha = 1 - s.l / s.m; line([[x - s.vx * 0.012, y - s.vy * 0.012], [s.x, s.y]], 2.6, '#FFC46B'); cx.globalAlpha = 1; }
    cx.globalCompositeOperation = 'source-over';
    if (seen && !calm && (!off || sparks.length)) ask();
  };
  const ask = () => { if (!run) run = requestAnimationFrame(draw); };
  const text = (s: string, v: string) => { const e = q(s); if (e.textContent !== v) e.textContent = v; };
  const set = (v: number) => {
    const was = off; off = v >= TRIP; mA = v;
    text('[data-m]', Math.round(Math.min(v, TRIP)) + ' мА'); text('[data-t]', off ? 'Отключено' : 'Включено'); text('[data-go]', off ? 'Включить снова' : 'Проверить УЗО');
    text('[data-s]', off ? 'УЗО отключило линию при 23 мА. Аппарат исправен, результат идёт в протокол.' : v >= 15 ? 'Порог близко, защита вот-вот сработает.' : v > 0.5 ? 'Ток уходит в землю, но порог ещё не достигнут.' : 'Утечки нет, свет горит.');
    el.classList.toggle('off', off);
    if (off && !was && !calm) { for (let i = 0; i < 90; i++) { const a = Math.random() * 6.283, s = 120 + Math.random() * 620, o = i % 3 ? FROM : TO; sparks.push({ x: o[0], y: o[1], vx: Math.cos(a) * s, vy: Math.sin(a) * s - 160, l: 0, m: 0.5 + Math.random() * 0.9 }); } }
    ask();
  };
  const stop = () => { cancelAnimationFrame(auto); auto = 0; };
  range.addEventListener('input', () => { stop(); set(+range.value); });
  btn.addEventListener('click', () => {
    stop();
    if (off) { range.value = '0'; set(0); return; }
    const from = +range.value, t0 = performance.now(), D = calm ? 1 : 3200 * (1 - from / TRIP) + 200;
    const go = (n: number) => { if (!el.isConnected) return; const k = Math.min(1, Math.max(0, (n - t0) / D)), v = from + (TRIP - from) * k; range.value = String(v); set(k >= 1 ? TRIP : v); auto = k < 1 ? requestAnimationFrame(go) : 0; };
    auto = requestAnimationFrame(go);
  });
  new IntersectionObserver((e) => { seen = e[0].isIntersecting; if (seen) { last = performance.now(); ask(); } }).observe(view);
}
