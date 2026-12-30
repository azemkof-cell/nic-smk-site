/** Ролик целиком скачивается до показа: на телефоне он не заедает и мотается даже там, где сервер не отдаёт файл частями */
export const phone = () => matchMedia('(max-width: 700px)').matches;
export function arm(film: HTMLVideoElement) {
  const s = film.querySelector('source')!, url = phone() && s.dataset.phone ? new URL(s.dataset.phone, document.baseURI).href : s.src;
  const plain = () => { film.onerror = null; film.src = url; film.preload = 'auto'; film.load(); };
  fetch(url).then((r) => (r.ok ? r.blob() : Promise.reject())).then((b) => { film.onerror = plain; film.src = URL.createObjectURL(b); film.preload = 'auto'; film.load(); }).catch(plain);
}
