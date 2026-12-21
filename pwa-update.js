/* pwa-update.js – kiszámítható frissítés a telepített alkalmazásban (iOS, Android, TWA). Framework-mentes.
   Működés:
   1) Ha az új service worker már letöltődött és várakozik („waiting”), vagy a version.json új verziót mutat,
      az alján egy diszkrét sáv jelenik meg: „Új verzió érhető el – Frissítés”.
   2) A Frissítés gomb SKIP_WAITING üzenetet küld a várakozó workernek; a controllerchange után az oldal EGYSZER újratölt
      (sessionStorage védi a végtelen újratöltést).
   3) Visszatéréskor az appba (visibilitychange / focus / pageshow) időnként rákérdez: registration.update() + version.json.
   Nem használ window.open-t, nem lép ki a scope-ból, nem nyúl az assetlinks.json-hoz. */
(function () {
  'use strict';
  if (!('serviceWorker' in navigator) || window.__gyUpd) return;
  window.__gyUpd = 1;
  var W = window, D = document, MIN_GAP = 5 * 60 * 1000, lastCheck = 0, userAsked = false, shown = false, reg = null, barEl = null, lastV = '';
  function ack() { try { if (lastV) W.localStorage.setItem('gy_upd_ack', lastV); } catch (e) {} }

  /* ---------- értesítő sáv (minimális HTML + CSS, JS-ből) ---------- */
  var css = '#gy-upd{position:fixed;left:12px;right:12px;bottom:calc(88px + env(safe-area-inset-bottom,0px));z-index:98700;display:flex;align-items:center;gap:10px;box-sizing:border-box;padding:10px 10px 10px 16px;border-radius:999px;background:rgba(28,34,30,.94);color:#fff;font:600 14px/1.25 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;box-shadow:0 10px 28px rgba(0,0,0,.35);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);animation:gyUpdIn .3s cubic-bezier(.2,.9,.3,1.1)}' +
    '@keyframes gyUpdIn{from{transform:translateY(16px);opacity:0}to{transform:none;opacity:1}}' +
    '#gy-upd span{flex:1;min-width:0}#gy-upd button{border:0;border-radius:999px;font:700 14px system-ui,sans-serif;cursor:pointer;-webkit-tap-highlight-color:transparent}' +
    '#gy-upd .ok{background:#4CAF50;color:#fff;padding:9px 16px}#gy-upd .x{background:transparent;color:#cfd8d2;padding:6px 10px;font-size:18px;line-height:1}';
  function showBar() {
    if (shown) return; shown = true;
    var st = D.createElement('style'); st.textContent = css; D.head.appendChild(st);
    barEl = D.createElement('div'); barEl.id = 'gy-upd'; barEl.setAttribute('role', 'status');
    barEl.innerHTML = '<span>Új verzió érhető el</span><button type="button" class="ok">Frissítés</button><button type="button" class="x" aria-label="Később">&times;</button>';
    D.body.appendChild(barEl);
    barEl.querySelector('.ok').addEventListener('click', apply);
    barEl.querySelector('.x').addEventListener('click', function () { if (barEl && barEl.parentNode) barEl.parentNode.removeChild(barEl); barEl = null; shown = false; ack(); });
  }

  /* ---------- frissítés alkalmazása ---------- */
  function reloadOnce() {
    try { if (W.sessionStorage.getItem('gy_upd_reloaded') === '1') return; W.sessionStorage.setItem('gy_upd_reloaded', '1'); } catch (e) {}
    W.location.reload();
  }
  function apply() {
    userAsked = true; ack();
    var btn = barEl && barEl.querySelector('.ok'); if (btn) { btn.disabled = true; btn.textContent = 'Frissítés…'; }
    try { W.sessionStorage.removeItem('gy_upd_reloaded'); } catch (e) {}
    if (reg && reg.waiting) { reg.waiting.postMessage({ type: 'SKIP_WAITING' }); setTimeout(reloadOnce, 4000); }   // tartalék, ha a controllerchange elmarad
    else if (reg) { reg.update().then(function () { if (reg.waiting) reg.waiting.postMessage({ type: 'SKIP_WAITING' }); else reloadOnce(); }).catch(reloadOnce); setTimeout(reloadOnce, 6000); }
    else reloadOnce();
  }
  navigator.serviceWorker.addEventListener('controllerchange', function () { if (userAsked) reloadOnce(); });   // csak a felhasználó kérésére töltünk újra

  /* ---------- észlelés ---------- */
  function watch(r) {
    reg = r; if (!r) return;
    if (r.waiting && navigator.serviceWorker.controller) showBar();
    r.addEventListener('updatefound', function () {
      var nw = r.installing; if (!nw) return;
      nw.addEventListener('statechange', function () { if (nw.state === 'installed' && navigator.serviceWorker.controller) showBar(); });
    });
  }
  function askSwVersion(cb) {                                    // a most futó worker verziója
    var c = navigator.serviceWorker.controller, done = false;
    function fin(v) { if (!done) { done = true; cb(v); } }
    if (!c) return fin(null);
    try { var ch = new MessageChannel(); ch.port1.onmessage = function (e) { fin(e.data && e.data.version); }; c.postMessage({ type: 'GET_VERSION' }, [ch.port2]); } catch (e) { return fin(null); }
    setTimeout(function () { fin(null); }, 1500);
  }
  function check(force) {
    var now = Date.now(); if (!force && now - lastCheck < MIN_GAP) return; lastCheck = now;
    if (reg) reg.update().catch(function () {});
    W.fetch('/version.json?t=' + now, { cache: 'no-store', credentials: 'same-origin' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (v) {
      if (!v || !v.version) return;
      try { if (W.localStorage.getItem('gy_upd_ack') === v.version) return; } catch (e) {}
      lastV = v.version;
      askSwVersion(function (cur) {
        if (cur && cur !== v.version) {
          if (reg) reg.update().catch(function () {});
          setTimeout(showBar, reg && reg.installing ? 2500 : 600);    // ha a worker még töltődik, a statechange is jelezni fog; a sáv így is megjelenik
        }
      });
    }).catch(function () {});
  }

  navigator.serviceWorker.getRegistration().then(function (r) { watch(r); setTimeout(function () { check(true); }, 3000); }).catch(function () {});
  D.addEventListener('visibilitychange', function () { if (D.visibilityState === 'visible') check(false); });
  W.addEventListener('focus', function () { check(false); });
  W.addEventListener('pageshow', function (e) { if (e.persisted) check(false); });
})();
