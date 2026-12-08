import { readFile, writeFile } from 'node:fs/promises';

const read = async name => (await readFile(new URL(name, import.meta.url), 'utf8')).replaceAll('\r\n', '\n');
const scripts = ['model.js', 'data.js', 'gestures.js', 'activities.js', 'app.js'];
const [page, styles, ...sources] = await Promise.all([
  read('page.html'), read('style.css'), ...scripts.map(read)
]);
const script = sources.map(source => `(() => {\n'use strict';\n${source}\n})();`).join('\n');
const html = page.replace('<!-- STYLES -->', () => `<style>\n${styles}</style>`)
  .replace('<!-- APPLICATION -->', () => `<script>\n${script}\n</script>`);
await writeFile(new URL('../atelier-fichiers.html', import.meta.url), html);
