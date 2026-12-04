// Bump VERSION on every release so old caches are dropped; assets are also refreshed in the background.
const VERSION = "cyropass-v2.0.1";
const ASSETS = [
  "./", "index.html", "style.min.css", "script.min.js", "theme-init.js", "manifest.json",
  "assets/wordlist.js", "assets/fonts/Windows.woff2", "assets/fonts/Windows.woff",
  "assets/images/Day.webp", "assets/images/Night.webp", "assets/images/github.webp",
  "assets/images/lock-icon.png", "assets/images/icon-180.png", "assets/images/icon-192.png",
  "assets/images/icon-512.png", "assets/sound/click.mp3",
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Stale-while-revalidate for same-origin GETs: instant and offline-capable, updated on next load.
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  e.respondWith(caches.open(VERSION).then(async (cache) => {
    const cached = await cache.match(req, { ignoreSearch: true });
    const fresh = fetch(req).then((res) => {
      if (res.status === 200 && res.type === "basic") cache.put(req, res.clone());
      return res;
    });
    if (cached) { e.waitUntil(fresh.catch(() => {})); return cached; }
    return fresh;
  }));
});
