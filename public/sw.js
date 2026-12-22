const CORE_CACHE_NAME = "spark-present-pwa-v2";
const STATIC_CACHE_NAME = "spark-present-static-v2";
const OFFLINE_URL = "/offline";
const PRECACHE_ASSETS = [
  OFFLINE_URL,
  "/icons/icon-192x192.png",
  "/icons/icon-512x512.png",
  "/icons/apple-touch-icon.png",
  "/logo.webp",
  "/pig.webp",
  "/coin.webp",
];

const STATIC_MEDIA_PREFIXES = [
  "/icons/",
  "/navigation/",
  "/wheel/",
  "/leaderboard/",
  "/rewards/",
  "/book/",
  "/avatar-chibi/",
];

const STATIC_ROOT_FILES = new Set([
  "/logo.webp",
  "/pig.webp",
  "/coin.webp",
  "/avatar.jpg",
]);

const ACTIVE_CACHES = new Set([CORE_CACHE_NAME, STATIC_CACHE_NAME]);

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CORE_CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_ASSETS))
      .then(() => self.skipWaiting())
      .catch(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => !ACTIVE_CACHES.has(key))
            .map((oldKey) => caches.delete(oldKey))
        )
      )
      .then(() => self.clients.claim())
  );
});

function isStaticMediaRequest(pathname) {
  if (STATIC_ROOT_FILES.has(pathname)) return true;
  return STATIC_MEDIA_PREFIXES.some((prefix) => pathname.startsWith(prefix));
}

self.addEventListener("fetch", (event) => {
  const { request } = event;

  // Chỉ xử lý request GET cùng nguồn; tuyệt đối không cache API hay dữ liệu riêng tư
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/")) return;

  // Điều hướng trang (Navigation): Network-First, chỉ rơi về /offline khi mất mạng
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(async () => {
        const cachedOffline = await caches.match(OFFLINE_URL);
        return (
          cachedOffline ||
          new Response(
            "Không có kết nối mạng. Vui lòng kiểm tra Wi-Fi hoặc 4G và thử lại.",
            {
              status: 503,
              headers: { "Content-Type": "text/plain; charset=utf-8" },
            }
          )
        );
      })
    );
    return;
  }

  // Asset tĩnh bất biến của Next.js (JS/CSS/font có hash): Cache-First
  if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith(
      caches.open(STATIC_CACHE_NAME).then((cache) =>
        cache.match(request).then((cached) => {
          if (cached) return cached;
          return fetch(request).then((response) => {
            if (response.ok) {
              cache.put(request, response.clone());
            }
            return response;
          });
        })
      )
    );
    return;
  }

  // Ảnh UI tĩnh (icons, navigation, wheel, book, leaderboard, rewards, avatar-chibi): Stale-While-Revalidate
  if (isStaticMediaRequest(url.pathname)) {
    event.respondWith(
      caches.open(STATIC_CACHE_NAME).then((cache) =>
        cache.match(request).then((cached) => {
          const networkPromise = fetch(request)
            .then((response) => {
              if (response.ok) {
                cache.put(request, response.clone());
              }
              return response;
            })
            .catch(() => cached);

          return cached || networkPromise;
        })
      )
    );
  }
});
