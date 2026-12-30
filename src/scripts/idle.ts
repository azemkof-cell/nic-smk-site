/** Всё, что ушло за экран, не тратит силы телефона: анимации и фоновое видео ждут, пока к ним вернутся */
const io = new IntersectionObserver((es) => es.forEach((e) => {
  e.target.classList.toggle('off', !e.isIntersecting);
  e.target.querySelectorAll<HTMLVideoElement>('video[loop]').forEach((v) => { if (!e.isIntersecting) { if (!v.paused) { v.dataset.wait = '1'; v.pause(); } } else if (v.dataset.wait) { delete v.dataset.wait; v.play().catch(() => {}); } });
}), { rootMargin: '80px' });
const seen = new WeakSet<Element>();
const scan = () => document.querySelectorAll('main section').forEach((s) => { if (!seen.has(s)) { seen.add(s); io.observe(s); } });
scan();
const m = document.querySelector('main');
if (m) new MutationObserver(scan).observe(m, { childList: true });

/** Фото страницы загружаются заранее, по порядку сверху вниз, а не когда до них долистали */
const net = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
const slow = !!net?.saveData || /2g/.test(net?.effectiveType || '');
const got = new WeakSet<HTMLImageElement>();
let busy = false, again = false;
const one = (i: HTMLImageElement) => new Promise<void>((r) => {
  got.add(i); i.decoding = 'sync'; i.loading = 'eager';
  if (i.complete) return r();
  const end = () => r(); i.addEventListener('load', end, { once: true }); i.addEventListener('error', end, { once: true }); setTimeout(end, 8000);
});
async function warm() {
  if (busy) { again = true; return; }
  busy = true;
  do {
    again = false;
    const q = [...document.querySelectorAll<HTMLImageElement>('img[loading="lazy"]')].filter((i) => !got.has(i));
    await Promise.all([0, 1, 2, 3].map(async () => { for (let i = q.shift(); i; i = q.shift()) if (i.isConnected) await one(i); }));
  } while (again);
  busy = false;
}
if (!slow) {
  const go = () => setTimeout(warm, 150);
  if (document.readyState === 'complete') go(); else addEventListener('load', go, { once: true });
  if (m) new MutationObserver(go).observe(m, { childList: true });
}
