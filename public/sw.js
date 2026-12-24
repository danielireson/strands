const version = "wildwords-11";
const files = ["/","/style.css","/game.js","/puzzles.json","/strands.svg"];

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(version);
    await cache.addAll(files.map(url => new Request(url, {cache:"reload"})));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const old = (await caches.keys()).filter(k => k.startsWith("wildwords-") && k !== version);
    await self.clients.claim();
    await Promise.all(old.map(k => caches.delete(k)));
    // Versions 1–4 have no update listener. Refresh those pages once.
    if (old.some(k => /^wildwords-[1-4]$/.test(k))) {
      const tabs = await self.clients.matchAll({type:"window"});
      // Navigation fetches wait for activation to finish, so don't await them here.
      for (const tab of tabs) {
        if (new URL(tab.url).pathname === "/") tab.navigate(tab.url).catch(() => {});
      }
    }
  })());
});

self.addEventListener("fetch", event => {
  const url = new URL(event.request.url);
  if (event.request.method !== "GET" || url.origin !== self.location.origin) return;
  if (!files.includes(url.pathname)) return;
  event.respondWith((async () => {
    const cache = await caches.open(version);
    return (await cache.match(url.pathname)) || fetch(event.request);
  })());
});
