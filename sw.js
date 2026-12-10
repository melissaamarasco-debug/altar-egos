// Altar Egos offline support. Change VERSION whenever any file changes,
// so every family's app picks up the update the next time it opens.
const VERSION = "ae-2026-12-10b";
const FILES = [
  "./",
  "index.html",
  "manifest.webmanifest",
  "audio/angel.wav",
  "audio/closing.wav",
  "audio/contrition.wav",
  "audio/creed.wav",
  "audio/fatima.wav",
  "audio/glory.wav",
  "audio/grace.wav",
  "audio/hail.wav",
  "audio/memorare.wav",
  "audio/michael.wav",
  "audio/morning.wav",
  "audio/our.wav",
  "audio/queen.wav",
  "audio/sign.wav",
  "fonts/baloo2-latin-ext.woff2",
  "fonts/baloo2-latin.woff2",
  "fonts/fonts.css",
  "fonts/nunito-latin-ext.woff2",
  "fonts/nunito-latin.woff2",
  "icons/apple-touch-icon.png",
  "icons/favicon.png",
  "icons/icon-192.png",
  "icons/icon-512.png"
];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  // The page itself: try the network first so updates show up, fall back to the saved copy offline.
  if (req.mode === "navigate") {
    e.respondWith(fetch(req).then(r => { const copy = r.clone(); caches.open(VERSION).then(c => c.put("./", copy)); return r; })
      .catch(() => caches.match("./")));
    return;
  }
  // Everything else (recordings, fonts, icons): use the saved copy, else fetch.
  // iPhones ask for audio in pieces ("Range" requests), so hand back just the piece asked for.
  const range = req.headers.get("range");
  e.respondWith(caches.match(req.url, {ignoreSearch: true}).then(async hit => {
    if (!hit) return fetch(req);
    if (!range) return hit;
    const buf = await hit.arrayBuffer();
    const m = /bytes=(\d*)-(\d*)/.exec(range) || [];
    const start = m[1] ? +m[1] : 0, end = m[2] ? Math.min(+m[2], buf.byteLength - 1) : buf.byteLength - 1;
    return new Response(buf.slice(start, end + 1), {status: 206, headers: {
      "Content-Type": hit.headers.get("Content-Type") || "audio/wav",
      "Content-Range": `bytes ${start}-${end}/${buf.byteLength}`,
      "Content-Length": String(end - start + 1), "Accept-Ranges": "bytes"}});
  }));
});
