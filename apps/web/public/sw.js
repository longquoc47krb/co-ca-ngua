// Service worker tối giản: tải sẵn vỏ ứng dụng để chơi offline; không bao giờ cache /api hoặc socket.
const CACHE = 'ccn-shell-v3';
// Asset có đường dẫn theo phiên bản + ?v=hash nên không bao giờ đổi nội dung: lấy từ cache trước.
const ASSETS = 'ccn-assets-v1';
const isAsset = (url) => url.pathname.startsWith('/game-assets/') && url.searchParams.has('v');

async function precache() {
  const list = await fetch('/precache.json', { cache: 'no-store' }).then((r) => r.json()).catch(() => ['/', '/icon.svg', '/manifest.webmanifest']);
  const [shell, assets] = await Promise.all([caches.open(CACHE), caches.open(ASSETS)]);
  // một file lỗi không được làm hỏng cả lần cài đặt
  await Promise.all(list.map((u) => (isAsset(new URL(u, location.origin)) ? assets : shell).add(u).catch(() => {})));
}

self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(precache()); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE && k !== ASSETS).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.pathname.startsWith('/api') || url.pathname.startsWith('/socket.io')) return;
  if (isAsset(url)) {
    e.respondWith(caches.open(ASSETS).then(async (c) => (await c.match(e.request, { ignoreVary: true })) || fetch(e.request).then((r) => { if (r.ok) c.put(e.request, r.clone()); return r; })));
    return;
  }
  // điều hướng kèm tham số (vd ?speed=…) vẫn dùng được trang đã lưu
  const fallback = () => caches.match(e.request, { ignoreVary: true })
    .then((m) => m || (e.request.mode === 'navigate' ? caches.match('/', { ignoreVary: true }) : Response.error()));
  e.respondWith(fetch(e.request).then((r) => { const copy = r.clone(); if (r.ok && url.origin === location.origin) caches.open(CACHE).then((c) => c.put(e.request, copy)); return r; }).catch(fallback));
});
