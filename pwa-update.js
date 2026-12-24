/* pwa-update.js – kötelező frissítés a telepített alkalmazásban: ha az új service worker letöltődött és várakozik,
   teljes képernyős zár jelenik meg; a gomb aktiválja és újratölti az oldalt. */
(function () {
  'use strict';
  if (!('serviceWorker' in navigator) || window.__gyUpd) return;
  window.__gyUpd = 1;
  var W = window, D = document, MIN_GAP = 60 * 1000, lastCheck = 0, userAsked = false, shown = false, reg = null, barEl = null;

  /* ---------- kötelező frissítés: teljes képernyős zár, nem zárható be ---------- */
  var css = '#gy-upd{position:fixed;inset:0;z-index:2147483647;display:flex;align-items:center;justify-content:center;padding:24px;background:rgba(9,28,18,.96);font:16px/1.45 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;touch-action:none}' +
    '#gy-upd div{width:100%;max-width:340px;box-sizing:border-box;padding:28px 22px;border-radius:26px;background:#fff;color:#14281c;text-align:center}' +
    '#gy-upd img{width:72px;height:72px;border-radius:18px}#gy-upd h2{margin:14px 0 6px;font-size:22px;color:#14281c}#gy-upd p{margin:0 0 20px;color:#4d5c52}' +
    '#gy-upd button{width:100%;border:0;border-radius:999px;padding:15px;background:#1b6b2a;color:#fff;font:700 17px system-ui,sans-serif;cursor:pointer}#gy-upd button:disabled{opacity:.6}';
  function showBar() {
    if (shown || W.top !== W.self) return; shown = true;
    var st = D.createElement('style'); st.textContent = css; D.head.appendChild(st);
    barEl = D.createElement('div'); barEl.id = 'gy-upd'; barEl.setAttribute('role', 'alertdialog'); barEl.setAttribute('aria-modal', 'true'); barEl.setAttribute('aria-label', 'Kötelező frissítés');
    barEl.innerHTML = '<div><img src="/icon-192.png" alt=""><h2>Frissítés szükséges</h2><p>Az alkalmazás új verziója elkészült. A folytatáshoz frissítse.</p><button type="button" class="ok">Frissítés most</button></div>';
    Array.prototype.forEach.call(D.querySelectorAll('dialog[open]'), function (d) { d.close(); });
    Array.prototype.forEach.call(D.body.children, function (e) { e.inert = true; });
    D.body.appendChild(barEl);
    new MutationObserver(function () { if (!barEl) return; Array.prototype.forEach.call(D.body.children, function (e) { if (e !== barEl) { e.inert = true; if (e.open && e.close) e.close(); } }); }).observe(D.body, { childList: true });
    var b = barEl.querySelector('.ok'); b.addEventListener('click', apply); b.focus();
  }

  /* ---------- frissítés alkalmazása ---------- */
  function reloadOnce() {
    try { if (W.sessionStorage.getItem('gy_upd_reloaded') === '1') return; W.sessionStorage.setItem('gy_upd_reloaded', '1'); } catch (e) {}
    W.location.reload();
  }
  function apply() {
    userAsked = true;
    // Biztonsági kijárat: ha a frissítés 8 mp alatt nem tölti újra az oldalt, a zár eltűnik, az alkalmazás használható marad.
    setTimeout(function () {
      if (!barEl) return; barEl.remove(); barEl = null;
      Array.prototype.forEach.call(D.body.children, function (e) { e.inert = false; });
    }, 8000);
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
  function check(force) {
    var now = Date.now(); if (!reg || (!force && now - lastCheck < MIN_GAP)) return; lastCheck = now;
    if (reg.waiting && navigator.serviceWorker.controller) showBar();
    reg.update().catch(function () {});
  }

  navigator.serviceWorker.getRegistration().then(function (r) { watch(r); check(true); }).catch(function () {});
  D.addEventListener('visibilitychange', function () { if (D.visibilityState === 'visible') check(false); });
  W.addEventListener('focus', function () { check(false); });
  W.addEventListener('pageshow', function (e) { if (e.persisted) check(false); });
})();
