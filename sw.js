// Service worker: lets Learning Chinese open offline after the first visit.
// The page itself is network-first (so updates show up), everything else is cache-first.
const CACHE = 'hanzi-drills-997dc0d7e8';
const CORE = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png',
  'https://cdn.jsdelivr.net/npm/hanzi-writer@3.7.2/dist/hanzi-writer.min.js'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(CORE.map(u => c.add(u).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  // Connection test page (net-test.html): never cache it or what it checks, or results would be wrong.
  if (/net-test\.html|[?&]nettest=/.test(req.url)) return;
  // Sound: leave online audio and partial (Range) requests to the browser. Caching them here broke playback.
  if (req.headers.has('range') || /youdao\.com|translate_tts|\.(mp3|m4a|ogg|wav)(\?|$)/i.test(req.url)) return;
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(r => { const copy = r.clone(); caches.open(CACHE).then(c => c.put('index.html', copy)); return r; })
      .catch(() => caches.match('index.html')));
    return;
  }
  e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => {
    if (r.ok || r.type === 'opaque') { const copy = r.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return r;
  })));
});
