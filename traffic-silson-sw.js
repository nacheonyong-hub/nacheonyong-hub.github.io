/* 교통사고 과실·실손 계산기 — PWA 서비스 워커
   Chrome 설치 조건(등록 + fetch 핸들러) 충족용 최소 캐싱.
   동일 출처의 계산기 페이지와 정적 자원만 캐싱하고, 애드센스·GA·CDN 등 외부 요청은 건드리지 않는다. */
var CACHE = 'traffic-silson-v1';
var CALC = '/traffic-accident-silson-calculator.html';
var MANIFEST = '/traffic-silson-manifest.webmanifest';
var PRECACHE = [
  CALC,
  MANIFEST,
  '/assets/style.css',
  '/assets/icons/traffic-silson-192.png',
  '/assets/icons/traffic-silson-512.png'
];

function cacheable(url) {
  if (url.origin !== self.location.origin) return false;
  var p = url.pathname;
  if (p === CALC || p === MANIFEST) return true;
  if (p === '/assets/style.css') return true;
  if (p.indexOf('/assets/icons/') === 0) return true;
  if (p.indexOf('/assets/images/') === 0 && /\.(png|jpe?g|webp|svg|gif|ico)$/i.test(p)) return true;
  return false;
}

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      // 파일 하나가 없어도 설치가 깨지지 않도록 개별 처리
      return Promise.all(PRECACHE.map(function (url) {
        return cache.add(new Request(url, { cache: 'reload' })).catch(function () {});
      }));
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) {
        return k !== CACHE && k.indexOf('traffic-silson-') === 0;
      }).map(function (k) {
        return caches.delete(k);
      }));
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;

  var url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;
  if (url.origin !== self.location.origin) return;
  if (url.pathname === '/traffic-silson-sw.js') return;

  // 계산기 페이지 이동: 네트워크 우선, 오프라인이면 캐시된 사본
  if (req.mode === 'navigate') {
    if (url.pathname !== CALC) return;
    event.respondWith(
      fetch(req).then(function (res) {
        if (res && res.ok) {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put(CALC, copy); }).catch(function () {});
        }
        return res;
      }).catch(function () {
        return caches.match(CALC).then(function (hit) {
          return hit || caches.match(req).then(function (h2) { return h2 || Response.error(); });
        });
      })
    );
    return;
  }

  // 정적 자원: 캐시 즉시 응답 + 뒤에서 갱신
  if (!cacheable(url)) return;
  event.respondWith(
    caches.match(req, { ignoreSearch: false }).then(function (hit) {
      var network = fetch(req).then(function (res) {
        if (res && res.ok && res.type === 'basic') {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put(req, copy); }).catch(function () {});
        }
        return res;
      });
      if (hit) {
        network.catch(function () {});
        return hit;
      }
      return network.catch(function () { return Response.error(); });
    })
  );
});
