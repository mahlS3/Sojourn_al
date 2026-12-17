/* Sojournal service worker: keeps the app opening with no signal, and receives Android shares. */
const VERSION = "v2";
const SHELL = `sojournal-shell-${VERSION}`;
const STATIC = `sojournal-static-${VERSION}`;
const SHARED = "sojournal-shared";
const DATA = "sojournal-data";

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(SHELL)
      .then((c) => c.addAll(["/app", "/manifest.webmanifest", "/icons/icon-192.png"]))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("sojournal-") && ![SHELL, STATIC, SHARED, DATA].includes(k)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (req.method === "POST" && url.pathname === "/app/share") {
    event.respondWith(receiveShare(req));
    return;
  }
  if (req.method !== "GET") return;

  // The app page: try the network, fall back to the saved copy.
  if (req.mode === "navigate" && url.pathname.startsWith("/app")) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok && url.pathname === "/app") {
            const copy = res.clone();
            caches.open(SHELL).then((c) => c.put("/app", copy));
          }
          return res;
        })
        .catch(() => caches.match("/app", { cacheName: SHELL, ignoreSearch: true })),
    );
    return;
  }

  // Weather and exchange rates: fresh when there's a signal, the last answer when there isn't.
  if (url.pathname === "/api/weather" || url.pathname === "/api/fx") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(DATA).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(async () => (await caches.match(req, { cacheName: DATA })) ?? Response.error()),
    );
    return;
  }

  // Built files never change once published, so serve them from the cache first.
  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/")) {
    event.respondWith(
      caches.open(STATIC).then(async (c) => {
        const hit = await c.match(req);
        if (hit) return hit;
        const res = await fetch(req);
        if (res.ok) c.put(req, res.clone());
        return res;
      }),
    );
  }
});

async function receiveShare(req) {
  try {
    const form = await req.formData();
    const cache = await caches.open(SHARED);
    const stamp = Date.now();
    const text = ["title", "text", "url"].map((k) => form.get(k)).filter((v) => typeof v === "string" && v).join("\n");
    if (text) await cache.put(`/__shared/${stamp}/text`, new Response(text, { headers: { "content-type": "text/plain" } }));
    let i = 0;
    for (const f of form.getAll("media")) {
      if (typeof f === "string") continue;
      await cache.put(
        `/__shared/${stamp}/file-${i++}`,
        new Response(f, { headers: { "content-type": f.type || "image/jpeg", "x-file-name": encodeURIComponent(f.name || "shared.jpg"), "x-last-modified": String(f.lastModified || 0) } }),
      );
    }
  } catch {
    // fall through to the app; it will show an empty share
  }
  return Response.redirect("/app#/share", 303);
}

// "You're near something you saved": tapping the nudge opens that idea in the app.
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || "/app";
  if (typeof url !== "string" || !url.startsWith("/app")) return;
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
      for (const c of list) {
        if ("focus" in c) {
          c.navigate(url);
          return c.focus();
        }
      }
      return self.clients.openWindow(url);
    }),
  );
});
