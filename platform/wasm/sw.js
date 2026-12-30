/* Service worker for the published launcher.

   GitHub Pages cannot send the COOP and COEP headers that WebAssembly threads
   need, so this worker adds them to the page and to the engine's workers. It
   also keeps the launcher and the engine, so the app starts offline once the
   game files are in the browser's storage (OPFS, not this cache).

   tools/build.py fills in the engine's build id (as in index.html's URLs) and
   CACHE, a hash of every file kept here, so each build gets its own cache. A
   new build waits until the launcher, not a running game, lets it take over. */

const PREFIX = 'space-rangers-web:' + self.registration.scope + ':';
const CACHE = PREFIX + '@CACHE_ID@';
const FILES = [
  './',
  'srhd-fpc.js?v=@BUILD_ID@',
  'srhd-fpc.wasm?v=@BUILD_ID@',
  'manifest.webmanifest',
  'icons/icon.svg',
  'icons/icon-180.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
];
const URLS = FILES.map((path) => new URL(path, self.registration.scope).href);

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) =>
    cache.addAll(URLS.map((url) => new Request(url, { cache: 'reload' })))));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys
      .filter((key) => key.startsWith(PREFIX) && key !== CACHE)
      .map((key) => caches.delete(key))))
    .then(() => self.clients.claim()));
});

self.addEventListener('message', (event) => {
  if (event.data === 'skipWaiting') self.skipWaiting();
});

function isolate(response) {
  if (!response.ok || response.redirected) return response;
  const headers = new Headers(response.headers);
  headers.set('Cross-Origin-Opener-Policy', 'same-origin');
  headers.set('Cross-Origin-Embedder-Policy', 'require-corp');
  headers.set('Cross-Origin-Resource-Policy', 'same-origin');
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET' || request.headers.has('Range')) return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  url.hash = '';
  let key = url.href;
  // The launcher, with or without index.html and a query string.
  if (request.mode === 'navigate') {
    url.search = '';
    if (url.href === URLS[0] + 'index.html') url.href = URLS[0];
    key = url.href;
  }
  const kept = URLS.includes(key);
  const document = request.mode === 'navigate' || request.destination === 'worker';
  if (!kept && !document) return;
  event.respondWith((async () => {
    const cached = kept ? await (await caches.open(CACHE)).match(key) : null;
    let response = cached;
    if (!response) response = await fetch(request);
    return document ? isolate(response) : response;
  })());
});
