// เก็บไฟล์เกมไว้ในเครื่อง: เปิดครั้งต่อไปเร็วขึ้น และเล่นคนเดียวได้แม้เน็ตหลุด
const V = 'dr-__BUILD__', CORE = ['./', 'game.js', 'style.css', 'poster.webp', 'icon.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(CORE)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('dr-') && n !== V).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const q = e.request, u = new URL(q.url);
  if (q.method !== 'GET' || u.origin !== location.origin || u.pathname.endsWith('/ws') || u.pathname.endsWith('/healthz')) return;
  // โมเดลและฟอนต์เปลี่ยนเฉพาะตอนออกรุ่นใหม่ (ชื่อที่เก็บเปลี่ยนตามรุ่น) จึงใช้ของในเครื่องก่อนได้
  const still = /\/(models|fonts)\//.test(u.pathname), key = q.mode === 'navigate' ? './' : q;
  const net = () => fetch(q).then(r => { if (r.ok && r.status === 200) { const c = r.clone(); caches.open(V).then(k => k.put(key, c)); } return r; });
  e.respondWith(still ? caches.match(q).then(r => r ?? net()) : net().catch(() => caches.match(key).then(r => r ?? Response.error())));
});
