// Vite plugin of the three websites: writes packages/web/themeInit.js into the page itself, where index.html
// says <!-- theme-first -->. A file of its own would have to be fetched first, and the page would wait for it.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const MARK = '<!-- theme-first -->';
export const themeFirst = () => ({
  name: 'theme-first',
  transformIndexHtml(html) {
    if (!html.includes(MARK)) throw new Error(`index.html needs ${MARK} in its head`);
    return html.replace(MARK, `<script>${readFileSync(fileURLToPath(new URL('../packages/web/themeInit.js', import.meta.url)), 'utf8')}</script>`);
  },
});
