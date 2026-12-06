// Vehicle Logbook service worker.
// Online-first: pages always come from the network, so drivers never see an
// old version. Only versioned build files (/assets/...) are kept for speed.
// Supabase requests (data, logins, photos) are never touched or cached.
const CACHE = "logbook-assets-v1";

self.addEventListener("install", () => self.skipWaiting());

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // Supabase and others: straight to network

  if (url.pathname.startsWith("/assets/")) {
    event.respondWith(
      caches.open(CACHE).then(async (cache) => {
        const hit = await cache.match(req);
        if (hit) return hit;
        const res = await fetch(req);
        if (res.ok) cache.put(req, res.clone());
        return res;
      }),
    );
    return;
  }

  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req).catch(
        () =>
          new Response(
            '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
              '<body style="font-family:sans-serif;padding:24px;text-align:center">' +
              "<h2>No internet / ইন্টারনেট নেই</h2>" +
              "<p>Connect to the internet and try again.<br>ইন্টারনেট চালু করে আবার চেষ্টা করুন।</p>" +
              '<button onclick="location.reload()" style="padding:12px 24px;font-size:16px">Try again / আবার চেষ্টা</button></body>',
            { headers: { "Content-Type": "text/html; charset=utf-8" } },
          ),
      ),
    );
  }
});
