/* sw.js - Offline cache for PWA */

const CACHE_VERSION = "v1.0.0";
const CACHE_NAME = `shogu-cache-${CACHE_VERSION}`;

// ここに“最低限オフラインで必要なもの”を入れる
const ASSETS = [
  "./index.html",
  "./styles.css",
  "./manifest.webmanifest",
  "./icons/icon-192.png",
  "./icons/icon-512.png"
];

// インストール時に静的ファイルをキャッシュ
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
  );
  self.skipWaiting();
});

// 古いキャッシュを削除
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((k) => k.startsWith("shogu-cache-") && k !== CACHE_NAME)
          .map((k) => caches.delete(k))
      )
    )
  );
  self.clients.claim();
});

// 取得戦略：基本は Cache First（オフライン強い）
// ※ HTML もキャッシュ優先にしているので、更新したらCACHE_VERSIONを上げるのが確実
self.addEventListener("fetch", (event) => {
  const req = event.request;

  // GETだけ扱う（POSTなどはスルー）
  if (req.method !== "GET") return;

  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;

      return fetch(req)
        .then((res) => {
          // 同一オリジンの静的ファイルはキャッシュに追加
          const url = new URL(req.url);
          if (url.origin === self.location.origin) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
          }
          return res;
        })
        .catch(() => {
          // ネットもキャッシュも無理なら index を返す（最低限表示）
          return caches.match("./index.html");
        });
    })
  );
});
