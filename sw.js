// Gondviselés Gyógyszertár – service worker
// ---------------------------------------------------------------------------------------------
// ÚJ KIADÁSKOR: írd át a VERSION értékét ITT és a version.json „version” mezőjében is (ugyanarra).
// Ettől a telepített alkalmazásokban megjelenik az „Új verzió érhető el – Frissítés” sáv.
// ---------------------------------------------------------------------------------------------
const VERSION = '1.0.62';
const CACHE_NAME = 'gondviseles-app-v' + VERSION;                 // verziózott gyorsítótár: az activate törli a régieket
const ASSET_CACHE_NAME = 'gondviseles-gyogyszertar-assets-v2';     // külső ikon/betűtípus fájlok (változatlanok), verzióváltáskor is megmaradnak
const NAV_TIMEOUT_MS = 2500;                                       // ennyi ideig várunk a hálózatra, utána a gyorsítótár segít (lassú net)

// Külső, verziózott ikon/betűtípus erőforrások: cache-first, hogy offline is működjenek.
const OFFLINE_ASSET_HOSTS = ['cdnjs.cloudflare.com', 'fonts.googleapis.com', 'fonts.gstatic.com'];

// Az alkalmazás váza: telepítéskor letöltődik, offline is elérhető.
const APP_SHELL = [
  './', 'index.html', 'web-gyogyszeresz.html', 'receptek.html', 'tunetek-kereso.html', 'gyogyszer-labirintus.html',
  'dokumentumtar.html', 'szinezok.html', 'jatekok.html', 'blog-tortenelem.html', 'tortenelmunk-galeria.html',
  'impresszum.html', 'adatkezeles.html', 'porgetes.html', 'husegpontok.html', 'manifest.json', 'icon-192.png', 'icon-512.png', 'icon-512-maskable.png',
  'stats.js', 'gy-content.js', 'receptek-core.js', 'news-panel.js', 'pwa-shell.js', 'huseg-lejarat.js', 'pwa-update.js', 'huseg-notif.js',
  'qrjatek.html', 'qrjatek.js', 'qrjatek.css', 'qr-gen.min.js', 'qr/index.js', 'content/site.js',
  // az oldalak megjelenése és működése offline is (ezek nélkül a régi felület látszott)
  'design.css', 'design.js', 'site-common.js', 'pwa-extras.js', 'ai-chat.js', 'huseg-push.js', 'install-guide.js', 'linkek.js', 'host.js'
];

// Admin által közzétett / gyakran változó tartalom: mindig előbb a hálózat (a gyorsítótár csak offline tartalék).
function isLiveContent(p) {
  return p.indexOf('/hirdetesek/') !== -1 || /\/(AD\d+\.(jpg|jpeg|png|webp)|linkek\.js)$/.test(p) ||
         /\/content\/site\.js$/.test(p) || /\/qr\//.test(p) || /\/manifest\.json$/.test(p);
}

self.addEventListener('install', function (event) {
  // Az új verzió magától átveszi a helyét, így a telepített alkalmazás nem ragadhat a „Frissítés” képernyőn.
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return Promise.all(APP_SHELL.map(function (url) {
        // cache: 'reload' – a böngésző HTTP-gyorsítótárát megkerülve a legfrissebb fájlt tároljuk el
        return fetch(new Request(url, { cache: 'reload' })).then(function (r) { if (r && r.ok) return clean(r).then(function (c) { return cache.put(url, c); }); }).catch(function () {});
      }));
    })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    Promise.all([
      caches.keys().then(function (keys) {
        return Promise.all(keys.filter(function (k) { return k !== CACHE_NAME && k !== ASSET_CACHE_NAME && k !== 'gy-badge'; }).map(function (k) { return caches.delete(k); }));
      }),
      // navigációs előtöltés: a hálózati kérés már az SW indulásával párhuzamosan elindul (gyorsabb oldalbetöltés)
      (self.registration.navigationPreload ? self.registration.navigationPreload.enable().catch(function () {}) : Promise.resolve())
    ]).then(function () { return self.clients.claim(); })
  );
});

// Üzenetek az oldalaktól (pwa-update.js)
self.addEventListener('message', function (event) {
  const d = event.data || {};
  if (d.type === 'SKIP_WAITING') { self.skipWaiting(); return; }
  if (d.type === 'GY_FAST' && d.path) { fastNav[d.path] = Date.now(); }
  if (d.type === 'GET_VERSION' && event.ports && event.ports[0]) { event.ports[0].postMessage({ version: VERSION }); }
});

function isHTMLRequest(req) {
  return req.mode === 'navigate' || (req.headers.get('accept') || '').indexOf('text/html') !== -1;
}
// Az átirányított választ (pl. Cloudflare: /oldal.html → /oldal) „tisztán” tároljuk, különben offline nem adható vissza.
function clean(r) {
  return r.redirected ? r.blob().then(function (b) { return new Response(b, { status: r.status, statusText: r.statusText, headers: r.headers }); }) : Promise.resolve(r);
}
function putCopy(req, response) {
  if (response && response.status === 200 && response.type === 'basic') {
    const copy = response.clone();
    Promise.all([caches.open(CACHE_NAME), clean(copy)]).then(function (x) { return x[0].put(req, x[1]); }).catch(function () {});
  }
}
// Tiszta URL-ek (pl. /receptek) offline tartaléka: az oldal „.html” néven van eltárolva.
function offlineFallback(reqUrl) {
  return caches.match(reqUrl.pathname).then(function (hit) {
    if (hit) return hit;
    const f = reqUrl.pathname.replace(/^.*\//, '');
    const alt = /^\/receptek\//.test(reqUrl.pathname) ? 'receptek.html' : (f === '' ? 'index.html' : (/\.[A-Za-z0-9]+$/.test(f) ? '' : f + '.html'));
    return (alt ? caches.match(alt) : Promise.resolve(null)).then(function (c2) { return c2 || caches.match('index.html'); });
  });
}

/* Az app alsó sávjáról indított lapváltás: a tárolt oldal azonnal megy, a friss változat a háttérben töltődik le. */
const fastNav = {};
function storedPage(path) {
  return caches.open(CACHE_NAME).then(function (c) {
    const names = path === '/' ? ['/', 'index.html'] : [path, path.replace(/^\//, '') + '.html'];
    return c.match(names[0]).then(function (hit) { return hit || c.match(names[1]); });
  });
}

self.addEventListener('fetch', function (event) {
  const req = event.request;
  if (req.method !== 'GET' || req.headers.has('range')) return;
  const url = new URL(req.url);

  // A Digital Asset Links ellenőrzés (TWA / Play Áruház) SOHA ne menjen gyorsítótáron át: a böngésző közvetlenül a hálózatot kapja.
  if (url.origin === self.location.origin && url.pathname.indexOf('/.well-known/') === 0) return;
  // Az admin felületet a service worker nem érinti.
  if (url.pathname.indexOf('/admin/') !== -1) return;

  // Külső ikon/betűtípus fájlok: cache-first
  if (url.origin !== self.location.origin) {
    if (OFFLINE_ASSET_HOSTS.indexOf(url.hostname) === -1 && !(url.hostname === 'www.gstatic.com' && url.pathname.indexOf('/firebasejs/') === 0)) return;
    event.respondWith(caches.open(ASSET_CACHE_NAME).then(function (cache) {
      return cache.match(req).then(function (cached) {
        if (cached) return cached;
        return fetch(req, { mode: 'cors' }).then(function (r) {
          if (r && (r.status === 200 || r.type === 'opaque')) cache.put(req, r.clone());
          return r;
        }).catch(function () { return new Response('', { status: 504, statusText: 'Offline és nincs gyorsítótárazva' }); });
      });
    }));
    return;
  }

  // version.json: mindig a hálózatról, gyorsítótár nélkül (ebből látszik, hogy van-e új kiadás).
  if (url.pathname === '/version.json' || /\/version\.json$/.test(url.pathname)) {
    event.respondWith(fetch(new Request(req, { cache: 'no-store' })));
    return;
  }

  // HTML / navigáció: NETWORK-FIRST. A hálózat válasza (akár 404/500 is) változtatás nélkül megy tovább,
  // a gyorsítótár csak akkor segít, ha nincs hálózat (hiba) vagy túl lassú (időtúllépés).
  if (isHTMLRequest(req)) {
    event.respondWith((async function () {
      const net = (async function () {
        const pre = event.preloadResponse ? await event.preloadResponse : null;
        const r = pre || await fetch(req);
        putCopy(req, r);
        return r;
      })();
      if (Date.now() - (fastNav[url.pathname] || 0) < 5000) {
        delete fastNav[url.pathname];
        const stored = await storedPage(url.pathname);
        if (stored && !stored.redirected) { net.catch(function () {}); return stored; }
      }
      const timeout = new Promise(function (res) { setTimeout(function () { res(null); }, NAV_TIMEOUT_MS); });
      try {
        const first = await Promise.race([net.then(function (r) { return { r: r }; }), timeout.then(function () { return { r: null }; })]);
        if (first.r) return first.r;
        // lassú hálózat: ha van gyorsítótárazott oldal, azt adjuk, a hálózati válasz közben eltárolódik a következő alkalomra
        const cached = await offlineFallback(url);
        if (cached) { net.catch(function () {}); return cached; }
        return await net;
      } catch (e) {
        const cached = await offlineFallback(url);
        if (cached) return cached;
        throw e;                                                  // se hálózat, se gyorsítótár: a böngésző saját hibaoldala jelenik meg
      }
    })());
    return;
  }

  // Admin által közzétett tartalom: network-first
  if (isLiveContent(url.pathname)) {
    event.respondWith(fetch(req).then(function (r) { putCopy(req, r); return r; })
      .catch(function () { return caches.match(req).then(function (c) { return c || caches.match(req, { ignoreSearch: true }); }).then(function (c) { return c || new Response('', { status: 404 }); }); }));
    return;
  }

  // Statikus fájlok (JS/CSS/képek…): STALE-WHILE-REVALIDATE a verziózott gyorsítótárból.
  // Verzióváltáskor új gyorsítótár-név → a régi tartalom törlődik, az új verzió friss fájlokat tölt le.
  event.respondWith(caches.match(req).then(function (cached) {
    // offline: a „?v=…” nélkül eltárolt fájl is jó (a verziózott gyorsítótárban az a legfrissebb)
    const network = fetch(req).then(function (r) { putCopy(req, r); return r; }).catch(function () { return cached || caches.match(req, { ignoreSearch: true }).then(function (c) { return c || Response.error(); }); });
    return cached || network;
  }));
});

/* ---------- Web Push (FCM) ---------- */
/* Ikonjelvény: iPhone-on az alkalmazásnak kell beállítania a számot (Androidon a rendszer magától jelzi). */
function bumpBadge() {
  if (!self.navigator.setAppBadge) return Promise.resolve();
  return caches.open('gy-badge').then(function (c) {
    return c.match('/_badge').then(function (r) { return r ? r.text() : '0'; }).then(function (t) {
      const n = (Number(t) || 0) + 1;
      return c.put('/_badge', new Response(String(n))).then(function () { return self.navigator.setAppBadge(n); });
    });
  }).catch(function () {});
}
self.addEventListener('push', event => {
  let p = {};
  try { p = event.data.json(); } catch (e) {}
  const d = p.data || p.notification || {};
  event.waitUntil(Promise.all([self.registration.showNotification(d.title || 'Gondviselés Gyógyszertár', {
    body: d.body || 'Új értesítése érkezett.', icon: '/icon-192.png', badge: '/icon-192.png',
    data: { url: d.url || '/husegpontok' }
  }), bumpBadge()]));
});
self.addEventListener('notificationclick', event => {
  event.notification.close();
  if (event.notification.data && event.notification.data.url === '/porgetes') { event.waitUntil(self.clients.openWindow('/porgetes')); return; }
  // egyébként a főoldal lenyitott értesítési paneljéhez visz
  event.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    if (list.length) return list[0].focus().then(c => c.postMessage({ type: 'GY_OPEN_NOTIFS' }));
    return self.clients.openWindow('/?ertesitesek=1');
  }));
});
