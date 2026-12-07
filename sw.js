const CACHE_NAME = "mokoko-wiki-v26";
const CORE_ASSETS = [
  "/",
  "/getting-started/joining", "/getting-started/rules",
  "/gameplay/survival", "/gameplay/economy", "/gameplay/claims",
  "/gameplay/enchantments", "/gameplay/limits", "/gameplay/tv",
  "/fishing", "/fishing/selling", "/fishing/augments", "/fishing/baits",
  "/tycoon/restaurant-tycoon",
  "/community/ranks", "/community/events", "/community/faq",
  "/assets/style.css", "/assets/shell.js", "/assets/app.js", "/assets/logo.png", "/assets/manifest.json", "/assets/holiday-bg.svg", "/assets/brand-mark.svg",
  "/assets/icon-180.png", "/assets/icon-192.png", "/assets/icon-512.png", "/assets/icon-maskable-512.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(CORE_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Cloudflare Pages redirects ".html" URLs to their clean equivalent. When a
// redirected response is cached and later returned to a navigation request the
// browser rejects it with net::ERR_FAILED, so strip the redirect flag first.
function cleanResponse(response){
  if(!response || !response.redirected) return response;
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers: response.headers
  });
}

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  event.respondWith(
    caches.match(event.request).then((cached) => {
      const networkFetch = fetch(event.request)
        .then((response) => {
          if (event.request.mode === "navigate" && response.redirected &&
              new URL(response.url).origin === self.location.origin) {
            return Response.redirect(response.url, 301);
          }
          const clean = cleanResponse(response);
          if (clean && clean.status === 200) {
            const copy = clean.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          }
          return clean;
        })
        .catch(() => cached ? cleanResponse(cached) : Response.error());
      return cached ? cleanResponse(cached) : networkFetch;
    })
  );
});
