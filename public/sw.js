// Service worker: enables installation and offline use.
// Strategy: network-first for pages (so content stays fresh), cache-first for
// static assets (fonts, icons, built JS/CSS), with a cached fallback when the
// network is unavailable. Progress lives in localStorage, so practice keeps
// working offline once the app shell is cached.

const CACHE_NAME = "arabic-amar-v1";
const PRECACHE_URLS = ["/", "/practice", "/vocabulary", "/vocabulary/words.json", "/topics", "/read", "/grammar", "/offline"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
      )
      .then(() => self.clients.claim())
  );
});

const isStaticAsset = (url) =>
  url.pathname.startsWith("/_next/static/") ||
  url.pathname.startsWith("/fonts/") ||
  url.pathname.startsWith("/audio/") ||
  /\.(png|svg|ico|ttf|woff2?|mp3|ogg)$/.test(url.pathname);

// A practice link is the saved practice page plus a choice of deck, which the
// page reads from its own address. Anything else unsaved says so.
const offlinePage = (url) => caches.match(url.pathname === "/practice" ? "/practice" : "/offline");

// Media players ask for recordings in parts, and Safari won't play one that is
// answered with the whole file. Keep the whole file, and hand out the part.
async function partOfFile(request) {
  let whole = await caches.match(request.url);
  if (!whole) {
    whole = await fetch(request.url);
    if (whole.status !== 200) return whole;
    const cache = await caches.open(CACHE_NAME);
    await cache.put(request.url, whole.clone());
  }
  const range = /^bytes=(\d+)-(\d*)$/.exec(request.headers.get("range"));
  if (!range) return whole;
  const body = await whole.arrayBuffer();
  const start = Number(range[1]);
  const end = Math.min(range[2] ? Number(range[2]) : Infinity, body.byteLength - 1);
  if (start > end) {
    return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${body.byteLength}` } });
  }
  return new Response(body.slice(start, end + 1), {
    status: 206,
    headers: {
      "Content-Type": whole.headers.get("Content-Type") || "audio/mpeg",
      "Content-Range": `bytes ${start}-${end}/${body.byteLength}`,
      "Content-Length": String(end - start + 1),
      "Accept-Ranges": "bytes",
    },
  });
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.headers.has("range") && isStaticAsset(url)) {
    event.respondWith(partOfFile(request));
    return;
  }

  if (isStaticAsset(url)) {
    // Cache-first: hashed/static assets never change under the same URL.
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ||
          fetch(request).then((response) => {
            if (response.ok) {
              const copy = response.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
            }
            return response;
          })
      )
    );
    return;
  }

  if (request.mode === "navigate" || request.destination === "document" || url.pathname === "/vocabulary/words.json") {
    // Network-first: prefer fresh pages (and the vocabulary page's words), fall back to cache when offline.
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() =>
          caches
            .match(request)
            .then((cached) => cached || (request.mode === "navigate" ? offlinePage(url) : Response.error()))
        )
    );
  }
});
