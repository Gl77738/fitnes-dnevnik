// Po buildu samostojne verzije ustvari service worker, ki shrani vse datoteke za delovanje brez povezave.
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const root = new URL('../dist-standalone/', import.meta.url).pathname;
const files = [];
(function walk(dir) {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) walk(p);
    else if (f !== 'sw.js') files.push(relative(root, p).split('\\').join('/'));
  }
})(root);
files.sort();

const hash = createHash('sha256');
for (const f of files) hash.update(f).update(readFileSync(join(root, f)));
const version = hash.digest('hex').slice(0, 12);

const sw = `// Samodejno ustvarjeno (scripts/pwa.mjs). Verzija: ${version}
const CACHE = 'fitnes-${version}';
const FONTS = 'fitnes-fonts';
const PRECACHE = ${JSON.stringify(['./', ...files.map((f) => './' + f)])};

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE && k !== FONTS).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Pisave Google: shrani ob prvi uporabi, nato iz predpomnilnika
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    e.respondWith(
      caches.open(FONTS).then(async (c) => {
        const hit = await c.match(req);
        if (hit) return hit;
        const res = await fetch(req);
        if (res.ok || res.type === 'opaque') c.put(req, res.clone());
        return res;
      }),
    );
    return;
  }
  if (url.origin !== self.location.origin) return;
  // Lastne datoteke: najprej predpomnilnik (deluje brez povezave)
  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then(
      (hit) => hit || fetch(req).catch(() => (req.mode === 'navigate' ? caches.match('./index.html') : Response.error())),
    ),
  );
});
`;
writeFileSync(join(root, 'sw.js'), sw);
const size = files.reduce((n, f) => n + statSync(join(root, f)).size, 0);
console.log(`sw.js: ${files.length} datotek (${(size / 1048576).toFixed(1)} MB), verzija ${version}`);
