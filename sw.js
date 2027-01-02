/* Selera Lemuni Cafe service worker.
   Bump CACHE_VERSION together with the ?v= query on CSS/JS in the HTML pages. */
const CACHE_VERSION = "112";
const CACHE_NAME = "slc-v" + CACHE_VERSION;

const PRECACHE = [
  "./index.html",
  "./track.html",
  "./rider.html",
  "./owner.html",
  "./offline.html",
  "./styles.css?v=112",
  "./config.js?v=112",
  "./data.js?v=112",
  "./ui.js?v=112",
  "./calendar.js?v=112",
  "./proofs.js?v=112",
  "./delivery.js?v=112",
  "./address.js?v=112",
  "./menu-cat.js?v=112",
  "./receipt.js?v=112",
  "./expenses.js?v=112",
  "./stock.js?v=112",
  "./bg-poster.webp",
  "./bg-poster.jpg",
  "./logo.png",
  "./manifest.webmanifest",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-192.png",
  "./icons/icon-maskable-512.png",
  "./icons/apple-touch-icon.png",
  "./duitnow-qr.png",
  "./duitnow-card.png"
];

const BYPASS_HOSTS = [
  "supabase.co",
  "supabase.in",
  "whatsapp.com",
  "whatsapp.net",
  "wa.me"
];

function shouldBypass(url) {
  if (url.protocol !== "http:" && url.protocol !== "https:") return true;
  const host = url.hostname.toLowerCase();
  if (BYPASS_HOSTS.some((h) => host === h || host.endsWith("." + h))) return true;
  const path = url.pathname.toLowerCase();
  if (path.includes("/rest/v1") || path.includes("/storage/v1") ||
      path.includes("/auth/v1") || path.includes("/functions/v1") ||
      path.includes("/realtime/v1")) return true;
  return false;
}

function isHtmlRequest(request, url) {
  if (request.mode === "navigate") return true;
  if (request.destination === "document") return true;
  if (url.origin !== self.location.origin) return false;
  const path = url.pathname;
  if (path.endsWith(".html")) return true;
  if (path.endsWith("/") || path === "" || /\/selera-lemuni-cafe\/?$/.test(path)) return true;
  return false;
}

function canCache(response) {
  if (!response || !response.ok) return false;
  if (response.type !== "basic" && response.type !== "cors") return false;
  if (response.status !== 200) return false;
  return true;
}

async function precache() {
  const cache = await caches.open(CACHE_NAME);
  for (const url of PRECACHE) {
    try {
      const res = await fetch(url, { cache: "reload" });
      if (res.ok) await cache.put(url, res);
    } catch (err) {
      /* skip a missing optional asset so install still succeeds */
    }
  }
}

async function networkFirst(request, fetchInit) {
  const cache = await caches.open(CACHE_NAME);
  try {
    const fresh = await fetch(request, fetchInit || { cache: "reload" });
    if (canCache(fresh)) cache.put(request, fresh.clone());
    return fresh;
  } catch (err) {
    const cached = await cache.match(request) ||
      await cache.match("./index.html") ||
      await cache.match("./offline.html");
    if (cached) return cached;
    throw err;
  }
}

async function staleWhileRevalidate(request) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(request);
  const network = fetch(request).then((res) => {
    if (canCache(res)) cache.put(request, res.clone());
    return res;
  }).catch(() => cached);
  return cached || network;
}

self.addEventListener("install", (event) => {
  event.waitUntil(precache().then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (shouldBypass(url)) return;
  /* Never intercept sw.js — the browser must see a fresh worker file. */
  if (url.pathname.endsWith("/sw.js") || url.pathname === "/sw.js") return;
  if (isHtmlRequest(request, url)) {
    event.respondWith(networkFirst(request, { cache: "reload" }));
    return;
  }
  event.respondWith(staleWhileRevalidate(request));
});
