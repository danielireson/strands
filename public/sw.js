const version = "wildwords-1";
self.addEventListener("install", e => e.waitUntil(
  caches.open(version).then(cache=>cache.addAll(["/","/style.css","/game.js","/puzzles.json","/valley.svg","/icon.svg"]))
));
self.addEventListener("activate", e => e.waitUntil(
  caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith("wildwords-") && k!==version).map(k=>caches.delete(k))))
));
self.addEventListener("fetch", e => {
  if(e.request.method==="GET") e.respondWith(caches.match(e.request).then(hit=>hit||fetch(e.request)));
});
