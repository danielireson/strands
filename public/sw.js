const version = "strands-v1";
const files = [
  "/",
  "/style.css",
  "/game.js",
  "/puzzle.js",
  "/storage.js",
  "/puzzles.json",
  "/strands.svg",
];

async function install() {
  const cache = await caches.open(version);
  await cache.addAll(files.map((url) => new Request(url, { cache: "reload" })));
  await self.skipWaiting();
}

async function activate() {
  const cachesToRemove = (await caches.keys()).filter(
    (name) => name.startsWith("strands-") && name !== version,
  );
  await Promise.all(cachesToRemove.map((name) => caches.delete(name)));
  await self.clients.claim();
}

self.addEventListener("install", (event) => event.waitUntil(install()));

self.addEventListener("activate", (event) => event.waitUntil(activate()));

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  const path = url.pathname === "/index.html" ? "/" : url.pathname;
  if (!files.includes(path)) return;
  event.respondWith(
    caches
      .match(path, { cacheName: version })
      .then((response) => response || fetch(request)),
  );
});
