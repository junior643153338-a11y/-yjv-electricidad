const key = "dencar-shell-1";
const shell = [
  "panel.html",
  "style.css",
  "panel.css",
  "font.woff2",
  "media/192.png",
  "media/512.png",
  "media/180.png",
  "app.webmanifest",
  "panel.js",
  "mode.js",
  "data.js",
  "operations.js",
];
self.addEventListener("install", (e) =>
  e.waitUntil(caches.open(key).then((cache) => cache.addAll(shell))),
);
self.addEventListener("activate", (e) =>
  e.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith("dencar-shell-") && k !== key)
            .map((k) => caches.delete(k)),
        ),
      ),
  ),
);
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (
    e.request.method !== "GET" ||
    !shell.some(
      (name) =>
        new URL(name, self.registration.scope).href ===
        url.origin + url.pathname,
    )
  )
    return;
  e.respondWith(
    fetch(e.request).catch(() =>
      caches.open(key).then((c) => c.match(url.origin + url.pathname)),
    ),
  );
});
