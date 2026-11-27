// Claude artifact stran ovije v lasten <!doctype><head><body> skelet, zato iz dist/index.html
// odstranimo skelet ter JS in CSS vstavimo neposredno (ena samostojna datoteka v dist/).
import { readFileSync, rmSync, writeFileSync } from 'node:fs';

const dist = new URL('../dist/', import.meta.url);
const file = new URL('index.html', dist);
let html = readFileSync(file, 'utf8');

html = html.replace(/<script type="module"[^>]*src="\.\/([^"]+)"[^>]*><\/script>/, (_, src) => {
  const js = readFileSync(new URL(src, dist), 'utf8').replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--');
  rmSync(new URL(src, dist));
  return `<script type="module">${js}</script>`;
});
html = html.replace(/<link rel="stylesheet"[^>]*href="\.\/([^"]+)"[^>]*>/, (_, href) => {
  const css = readFileSync(new URL(href, dist), 'utf8');
  rmSync(new URL(href, dist));
  return `<style>${css}</style>`;
});

const head = (html.match(/<head>([\s\S]*?)<\/head>/i) || [, ''])[1]
  .replace(/<meta charset[^>]*>/i, '')
  .replace(/<meta name="viewport"[^>]*>/i, '');
const body = (html.match(/<body>([\s\S]*?)<\/body>/i) || [, ''])[1];
// <title> naj bo na vrhu (artifact ga išče v prvih 8 KB); skripto in slog premaknemo za #root
const blocks = [];
const headRest = head
  .replace(/<script type="module">[\s\S]*?<\/script>|<style>[\s\S]*?<\/style>/g, (m) => (blocks.push(m), ''))
  .split('\n')
  .map((l) => l.trim())
  .filter(Boolean);
const out = [...headRest, ...blocks.filter((b) => b.startsWith('<style')), body.trim(), ...blocks.filter((b) => b.startsWith('<script'))].join('\n');
writeFileSync(file, out + '\n');
try { rmSync(new URL('assets', dist), { recursive: true }); } catch {}
console.log(`dist/index.html pripravljen za objavo (${Math.round(out.length / 1024)} KB)`);
