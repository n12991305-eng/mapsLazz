// Офлайн-режим для «Автобусы Балаково».
// Страница, расписание и иконки: сначала сеть, при её отсутствии кэш (так обновления приходят сразу).
// Библиотека карты (Leaflet с unpkg): из кэша, если уже загружалась.
// Плитки карты и маршруты по дорогам в кэш не кладём.

const CACHE = 'bus-balakovo-v1';
const CORE = ['./', 'index.html', 'data.json', 'manifest.json', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', event => {
    event.waitUntil(
        caches.open(CACHE)
            // каждый файл отдельно: если одного нет в репозитории, остальные всё равно сохранятся
            .then(cache => Promise.all(CORE.map(url => cache.add(url).catch(() => {}))))
            .then(() => self.skipWaiting())
    );
});

self.addEventListener('activate', event => {
    event.waitUntil(
        caches.keys()
            .then(keys => Promise.all(keys.filter(k => k.startsWith('bus-balakovo-') && k !== CACHE).map(k => caches.delete(k))))
            .then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', event => {
    const req = event.request;
    if (req.method !== 'GET') return;
    const url = new URL(req.url);

    if (url.origin === self.location.origin) {
        event.respondWith(
            fetch(req, { cache: 'no-cache' })
                .then(res => {
                    if (res.ok) {
                        const copy = res.clone();
                        caches.open(CACHE).then(c => c.put(req, copy));
                    }
                    return res;
                })
                .catch(() =>
                    caches.match(req, { ignoreSearch: true }).then(hit =>
                        hit || (req.mode === 'navigate' ? caches.match('index.html') : Response.error())
                    )
                )
        );
        return;
    }

    if (url.hostname === 'unpkg.com') {
        event.respondWith(
            caches.match(req).then(hit => hit || fetch(req).then(res => {
                if (res.ok || res.type === 'opaque') {
                    const copy = res.clone();
                    caches.open(CACHE).then(c => c.put(req, copy));
                }
                return res;
            }))
        );
    }
});
