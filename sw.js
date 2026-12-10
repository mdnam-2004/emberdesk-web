const cacheName = "emberdesk-v1.1.0";
const files = [
  "./",
  "index.html",
  "app.js",
  "audio.js",
  "engine.js",
  "i18n.js",
  "routines.js",
  "landscape.js",
  "style.css",
  "widget.css",
  "icon.svg",
  "icon-192.png",
  "icon-512.png",
  "app.webmanifest",
];
self.addEventListener("install", (e) =>
  e.waitUntil(caches.open(cacheName).then((c) => c.addAll(files))),
);
self.addEventListener("activate", (e) =>
  e.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith("emberdesk-") && k !== cacheName)
            .map((k) => caches.delete(k)),
        ),
      ),
  ),
);
self.addEventListener("fetch", (e) => {
  if (
    e.request.method === "GET" &&
    new URL(e.request.url).origin === location.origin
  )
    e.respondWith(
      caches
        .open(cacheName)
        .then(async (c) => (await c.match(e.request)) || fetch(e.request)),
    );
});
