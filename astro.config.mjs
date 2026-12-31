// @ts-check
import { defineConfig } from 'astro/config';
import node from '@astrojs/node';
import preact from '@astrojs/preact';
import sitemap from '@astrojs/sitemap';

/**
 * Наведение только для мышки: телефон при прокрутке пальцем принимает касание за наведение,
 * и кнопки сами меняют цвет. Каждое правило с :hover уходит в @media (hover:hover) and (pointer:fine).
 */
/** @type {import('postcss').Plugin} */
const hoverOnlyForMouse = {
  postcssPlugin: 'hover-only-for-mouse',
  Once(root, { AtRule }) {
    /** @type {import('postcss').Rule[]} */
    const rules = [];
    root.walkRules((r) => { if (r.selector.includes(':hover')) rules.push(r); });
    for (const r of rules) {
      const hover = r.selectors.filter((x) => x.includes(':hover'));
      const rest = r.selectors.filter((x) => !x.includes(':hover'));
      const m = new AtRule({ name: 'media', params: '(hover:hover) and (pointer:fine)' });
      m.append(r.clone({ selectors: hover }));
      r.after(m);
      if (rest.length) r.selectors = rest; else r.remove();
    }
  },
};

export default defineConfig({
  site: 'https://nic-smk.ru',
  trailingSlash: 'never',
  build: { format: 'directory', inlineStylesheets: 'always' },
  // Страницы собираются в статику; /api/* — серверные эндпоинты (Node)
  output: 'static',
  adapter: node({ mode: 'standalone' }),
  integrations: [preact(), sitemap({ filter: (p) => !p.includes('/404') })],
  image: { responsiveStyles: false },
  vite: { css: { postcss: { plugins: [hoverOnlyForMouse] } } },
});
