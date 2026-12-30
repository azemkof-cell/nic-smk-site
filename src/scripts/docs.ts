/** Просмотр документов на странице: листы с водяным знаком, PDF остаётся запасным путём */
const N: Record<string, [string, number]> = {
  'attestat-akkreditacii': ['Аттестат аккредитации лаборатории', 2], 'oblast-akkreditacii': ['Область аккредитации', 14], 'svidetelstvo-elektrolaboratorii': ['Свидетельство электролаборатории', 2],
  'vypiska-sro-izyskaniya': ['СРО, инженерные изыскания', 2], 'vypiska-sro-proektirovanie': ['СРО, проектирование', 2], 'vypiska-sro-stroitelstvo': ['СРО, строительство', 2],
};
let box: HTMLDialogElement | null = null;
function open(id: string, href: string) {
  if (!box) {
    box = document.createElement('dialog'); box.className = 'dv'; box.setAttribute('aria-labelledby', 'dv-h');
    box.addEventListener('click', (e) => { const t = e.target as HTMLElement; if (t === box || t.closest('[data-x]')) box!.close(); });
    box.addEventListener('close', () => { document.documentElement.style.overflow = ''; });
    document.body.append(box);
  }
  const [name, n] = N[id];
  box.innerHTML = `<div class="dv__t"><h2 id="dv-h">${name}</h2><a href="${href}" download>Скачать PDF</a><button type="button" data-x>Закрыть</button></div><div class="dv__p" tabindex="0">${Array.from({ length: n }, (_, i) => `<img src="${'/docs/p/' + id}-${i + 1}.webp" alt="${name}, лист ${i + 1} из ${n}" ${i > 1 ? 'loading="lazy"' : ''} decoding="async">`).join('')}</div>`;
  document.documentElement.style.overflow = 'hidden'; box.showModal(); box.querySelector('.dv__p')!.scrollTop = 0;
}
document.addEventListener('click', (e) => {
  if (e.ctrlKey || e.metaKey || e.shiftKey) return;
  const a = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[href*="docs/"]:not([download])'), id = a && /docs\/([\w-]+)\.pdf/.exec(a.getAttribute('href')!)?.[1];
  if (id && N[id]) { e.preventDefault(); open(id, a!.getAttribute('href')!); }
});
