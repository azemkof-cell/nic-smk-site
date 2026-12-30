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
