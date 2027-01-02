/* pwa-shell.js – az alkalmazás („PWA” / Google Play TWA) saját felülete.
   Csak telepített alkalmazásban fut (display-mode: standalone), vagy ha a címhez ?gyapp=1 kerül (próbához, admin-előnézethez).
   A böngészős weboldalt nem változtatja meg.
   Tartalma: (1) alsó, ikonos „üveg” navigációs sáv (Főoldal, Web gyógyszerész, Játékok, Hűségpontok),
             (2) egyképernyős főoldal: akciós iframe + admin által beállított fiókok + hirdetés-panel a beállított helyen,
             (3) fiók-nyitás animáció és „fiókban lévő” aloldal,
             (4) admin által időzíthető rendszerüzenetek (felugró ablak).
   Az adatok az admin „Alkalmazás” fülén állíthatók (content/site.js → app). Külső szolgáltatást nem használ, minden helyi. */
(function () {
  'use strict';
  var W = window, D = document, H = D.documentElement;
  function qs(k) { try { return new RegExp('[?&]' + k + '=1(&|$)').test(W.location.search); } catch (e) { return false; } }
  var standalone = false;
  try { standalone = W.matchMedia('(display-mode: standalone)').matches || W.navigator.standalone === true; } catch (e) {}
  var forced = qs('gyapp');
  try { if (forced) W.sessionStorage.setItem('gyapp', '1'); else if (W.sessionStorage.getItem('gyapp') === '1') forced = true; } catch (e) {}
  var tabframe = false;                                        // állandóan nyitva tartott fül (keretben)
  try { tabframe = W.name === 'gy-tab' && W.parent !== W && !!W.parent.gyTabGo; } catch (e) {}
  if (!standalone && !forced && !tabframe) return;
  if (H.classList.contains('gy-app')) return;                  // már betöltődött

  /* aloldal egy fiók belsejében (iframe): nincs saját fejléc és sáv, csak a tartalom */
  var embedded = false;
  try { embedded = !tabframe && W.top !== W.self && !qs('gyapp') && W.parent.document.documentElement.classList.contains('gy-app'); } catch (e) {}
  H.classList.add('gy-app');
  if (embedded) H.classList.add('gy-embedded');
  /* betöltés közben: a fejléc helye és az alsó sáv már a végleges, a félkész tartalom nem látszik */
  if (!embedded) {
    H.classList.add('gy-boot');
    var hh = /porgetes/i.test(W.location.pathname) ? 72 : 108, boot = D.createElement('style');
    boot.textContent = 'html.gy-boot{background:linear-gradient(#17523d calc(' + hh + 'px + env(safe-area-inset-top,0px)),#f4f7f4 0) fixed!important;min-height:100%}html.gy-boot body{visibility:hidden}html.gy-boot #gy-tabbar{visibility:visible}';
    D.head.appendChild(boot);
    W.setTimeout(function () { H.classList.remove('gy-boot'); }, 900);   // biztonsági határidő
  }

  var reduce = false; try { reduce = W.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  var iOS = /iPhone|iPad|iPod/.test(W.navigator.userAgent) || (W.navigator.platform === 'MacIntel' && W.navigator.maxTouchPoints > 1);

  /* ---------- stílus ---------- */
  var CSS = [
    ':root{--gy-top:68px;--gy-bot:92px}',
    'html.gy-app .pwa-pill-nav{display:none!important}',
    'html.gy-embedded nav,html.gy-embedded #gy-tabbar,html.gy-embedded .quick-phone,html.gy-embedded #pwa-install-banner,html.gy-embedded .pwa-dl-btn,html.gy-embedded #gy-sheet,html.gy-embedded .pw-wrap{display:none!important}',
    'html.gy-embedded body{padding-top:0!important;padding-bottom:0!important}',
    'html.gy-embedded .hero{min-height:0!important}',
    'html.gy-app .quick-phone{bottom:calc(88px + env(safe-area-inset-bottom,0px))!important}',

    /* alsó sáv */
    '#gy-tabbar{position:fixed;left:12px;right:12px;bottom:calc(10px + env(safe-area-inset-bottom,0px));height:68px;z-index:98500;display:flex;align-items:stretch;box-sizing:border-box;padding:5px;border-radius:999px;background:rgba(255,255,255,.58);-webkit-backdrop-filter:blur(26px) saturate(190%);backdrop-filter:blur(26px) saturate(190%);border:1px solid rgba(255,255,255,.75);box-shadow:0 10px 30px -8px rgba(0,0,0,.22),inset 0 1px 1px rgba(255,255,255,.95),inset 0 -1px 1px rgba(0,0,0,.06);touch-action:manipulation}',
    '#gy-tabbar .gy-lens{position:absolute;top:5px;bottom:5px;left:0;width:0;border-radius:999px;background:rgba(60,70,64,.13);box-shadow:inset 0 1px 1px rgba(255,255,255,.7),inset 0 -1px 1px rgba(0,0,0,.05);opacity:0;pointer-events:none;transition:transform .38s cubic-bezier(.22,.9,.3,1.12),width .38s cubic-bezier(.22,.9,.3,1.12),opacity .2s}',
    '#gy-tabbar .gy-lens.on{opacity:1}',
    '#gy-tabbar{touch-action:none;-webkit-user-select:none;user-select:none}',
    '#gy-tabbar .gy-lens{transform-origin:50% 50%;will-change:transform}',
    '#gy-tabbar .gy-lens.grab{background:rgba(255,255,255,.55);-webkit-backdrop-filter:blur(8px) saturate(200%);backdrop-filter:blur(8px) saturate(200%);border:1px solid rgba(255,255,255,.9);box-shadow:0 10px 26px -6px rgba(0,0,0,.35),inset 0 1px 2px rgba(255,255,255,1),inset 0 -2px 4px rgba(0,0,0,.08);transition:transform .16s cubic-bezier(.2,.8,.3,1),width .2s,opacity .2s}',
    '#gy-tabbar a.gy-tab.pv{color:#1b6b2a}',
    /* lapváltás: a sáv egy helyben marad, a tartalom gyorsan átúszik */
    /* lapváltás: nincs átúszás és belépő animáció, a kész oldal egyszerre jelenik meg */
    'html.gy-app .card,html.gy-app .gy-dr,html.gy-app #gy-cabinet{animation:none!important}',
    'html.gy-app .rv{opacity:1!important;transform:none!important;transition:none!important}',
    /* receptek: a kategória-gombok <nav> elemben vannak, arra az oldal fejléc-stílusa nem vonatkozhat */
    'html nav.recipe-filters{position:static!important;top:auto!important;left:auto!important;width:auto!important;height:auto!important;max-width:560px;margin:18px auto 0!important;padding:0!important;background:transparent!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important;border:0!important;box-shadow:none!important;z-index:auto!important;display:flex!important;flex-wrap:wrap;justify-content:center;gap:8px}',
    'html nav.recipe-filters::after{display:none!important}',
    '#gy-tabbar a.gy-tab{position:relative;z-index:1;flex:1 1 0;min-width:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;padding:0 1px;border-radius:999px;color:#1d2420;text-decoration:none;font:600 10px/1.1 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;text-align:center;letter-spacing:-.1px;-webkit-tap-highlight-color:transparent;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;transition:color .25s,transform .25s}',
    '#gy-tabbar a.gy-tab:active{transform:scale(.94)}',
    '#gy-tabbar a.gy-tab.on{color:#1b6b2a}',
    '#gy-tabbar a.gy-tab svg{width:22px;height:22px;flex:none;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}',
    '#gy-tabbar a.gy-tab span{display:block;max-width:100%;overflow:hidden}',

    /* főoldal: egy képernyő, nincs görgetés */
    'html.gy-home #view-index{position:fixed;left:0;right:0;top:var(--gy-top);bottom:0;box-sizing:border-box;display:flex!important;flex-direction:column;gap:8px;padding:6px 10px var(--gy-bot);background:#f4f7f4;overflow:hidden}',
    'html.gy-home #view-index>:not(#akciok-szekcio):not(.gy-keep){display:none!important}',
    'html.gy-home #akciok-szekcio{order:20;flex:1 1 auto;min-height:150px;display:flex!important;flex-direction:column;padding:0!important;margin:0!important;max-width:none!important;width:100%!important;background:transparent!important;border:0!important;text-align:left}',
    'html.gy-home #akciok-szekcio>h2.section-title,html.gy-home #akciok-szekcio .dg-next-wrap,html.gy-home .szimp-nav-btn{display:none!important}',
    'html.gy-home #akciok-szekcio .szimp-stage{flex:1 1 auto;min-height:0;max-width:none!important;width:100%;margin:0!important;padding:0!important}',
    'html.gy-home #akciok-szekcio .szimpatika-frame-wrap{height:100%!important;min-height:0!important;max-width:none!important;margin:0!important}',
    'html.gy-home #akciok-szekcio .szimpatika-frame-wrap .ext-placeholder{height:100%!important;min-height:0!important;overflow:auto}',
    'html.gy-home #akciok-szekcio .szimpatika-frame-wrap::before,html.gy-home #akciok-szekcio .szimpatika-frame-wrap::after{display:none!important}',
    '@media screen and (max-width:700px){html.gy-home #akciok-szekcio .szimpatika-frame-wrap iframe{height:calc(var(--szimp-h,420px) + var(--szimp-offset))!important}}',
    'html.gy-home #akciok-szekcio>p{margin:3px 4px 0!important;font-size:.66rem!important;line-height:1.25!important;color:#6b756e!important;text-align:center}',
    'html.gy-home #akciok-szekcio>p a{font-size:.66rem!important;font-weight:600!important}',
    /* hirdetés-panel a főoldalon (a hely a sorrendből jön: order) */
    'html.gy-home #view-index>.gy-ad-panel{display:block;flex:0 0 auto;order:var(--gy-ad-order,10);width:var(--gy-ad-w,100%)!important;max-width:none!important;margin:0 var(--gy-ad-ml,auto) 0 var(--gy-ad-mr,auto)!important;box-shadow:0 6px 16px rgba(0,0,0,.18)!important}',
    'html.gy-home #view-index>.gy-ad-panel[hidden]{display:none!important}',

    /* fiókos szekrény */
    '#gy-cabinet{order:40;flex:0 0 auto;box-sizing:border-box;padding:8px 8px 4px;border-radius:16px;background:linear-gradient(180deg,#1f3d2c,#12281c);box-shadow:inset 0 2px 6px rgba(0,0,0,.5),0 6px 16px rgba(0,0,0,.16)}',
    '#gy-cabinet .gy-cab-row{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(74px,1fr);gap:7px;overflow-x:auto;overflow-y:hidden;scrollbar-width:none;padding:2px 1px 12px;-webkit-overflow-scrolling:touch;touch-action:pan-x}',
    '#gy-cabinet .gy-cab-row::-webkit-scrollbar{display:none}',
    '.gy-dr{position:relative;height:80px;border:0;padding:0;margin:0;background:none;font:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}',
    '.gy-dr-in{position:absolute;left:0;right:0;top:0;bottom:0;border-radius:9px;background:linear-gradient(180deg,#000,#0a1a12);box-shadow:inset 0 4px 8px #000}',
    '.gy-dr-front{position:absolute;left:0;right:0;top:0;bottom:0;border-radius:9px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;background:linear-gradient(180deg,#fbf7ed 0%,#ece4cf 100%);box-shadow:0 2px 0 #b3a782,0 4px 9px rgba(0,0,0,.45),inset 0 1px 0 #fff;transition:transform .26s cubic-bezier(.3,1.35,.5,1),box-shadow .26s;transform-origin:50% 100%}',
    '.gy-dr:active .gy-dr-front{transform:translateY(2px)}',
    '.gy-dr.out .gy-dr-front{transform:translateY(13px) scale(1.06);box-shadow:0 12px 20px rgba(0,0,0,.6),inset 0 1px 0 #fff}',
    '.gy-dr-knob{width:17px;height:17px;border-radius:50%;flex:none;background:radial-gradient(circle at 35% 30%,#fff3b8,#d4a93a 55%,#8c6a14);box-shadow:0 2px 3px rgba(0,0,0,.45)}',
    '.gy-dr-label{max-width:90%;box-sizing:border-box;padding:3px 7px;border-radius:4px;background:#fff;border:1px solid #cfc4a6;color:#26302a;font:700 10.5px/1.15 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;text-align:center;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;word-break:break-word;text-shadow:none}',

    /* aloldal a fiókban */
    '#gy-sheet{position:fixed;left:8px;right:8px;top:var(--gy-top);bottom:var(--gy-bot);z-index:90000;display:flex;flex-direction:column;border-radius:18px;overflow:hidden;background:#f6f1e4;box-shadow:0 0 0 2px #1f3d2c,0 18px 40px rgba(0,0,0,.45)}',
    '#gy-sheet .gy-sh-head{flex:none;display:flex;align-items:center;gap:10px;padding:8px 10px;background:linear-gradient(180deg,#1f3d2c,#17301f);color:#fff}',
    '#gy-sheet .gy-sh-knob{width:14px;height:14px;border-radius:50%;flex:none;background:radial-gradient(circle at 35% 30%,#fff3b8,#d4a93a 55%,#8c6a14);box-shadow:0 1px 2px rgba(0,0,0,.5)}',
    '#gy-sheet .gy-sh-title{flex:1;min-width:0;font:700 .95rem/1.2 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-shadow:none}',
    '#gy-sheet .gy-sh-btn{flex:none;width:36px;height:36px;border:0;border-radius:50%;background:rgba(255,255,255,.14);color:#fff;font-size:1.3rem;line-height:1;display:inline-flex;align-items:center;justify-content:center;text-decoration:none;cursor:pointer;-webkit-tap-highlight-color:transparent}',
    '#gy-sheet .gy-sh-btn svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}',
    '#gy-sheet .gy-sh-body{position:relative;flex:1 1 auto;min-height:0;overflow:auto;-webkit-overflow-scrolling:touch;background:#fff}',
    '#gy-sheet .gy-sh-body iframe{position:absolute;left:0;top:0;width:100%;height:100%;border:0;background:#fff}',
    '#gy-sheet .gy-sh-body>section{max-width:none!important;padding:26px 5% 40px!important;margin:0!important;text-align:center}',
    '#gy-sheet .gy-sh-load{position:absolute;left:0;right:0;top:0;bottom:0;display:flex;align-items:center;justify-content:center;background:#fff;color:#5b6a60;font:600 .9rem system-ui,sans-serif;pointer-events:none;transition:opacity .25s}',
    '#gy-sheet .gy-sh-load.off{opacity:0}',

    /* Hűségpontok – helyőrző, amíg a hűségrendszer el nem készül */
    '#gy-soon{position:fixed;left:0;right:0;top:var(--gy-top);bottom:0;z-index:89000;box-sizing:border-box;padding:24px 24px var(--gy-bot);display:none;flex-direction:column;align-items:center;justify-content:center;text-align:center;background:#f4f7f4;color:#26302a;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}',
    '#gy-soon.on{display:flex}',
    '#gy-soon .gy-soon-ic{width:84px;height:84px;border-radius:26px;display:flex;align-items:center;justify-content:center;background:linear-gradient(135deg,#2E7D32,#4CAF50);color:#fff;box-shadow:0 12px 26px rgba(46,125,50,.35)}',
    '#gy-soon .gy-soon-ic svg{width:44px;height:44px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}',
    '#gy-soon h2{margin:18px 0 6px;font-size:1.35rem}#gy-soon p{margin:0;max-width:300px;line-height:1.5;color:#5b6a60;font-size:.95rem}',

    /* rendszerüzenet */
    '#gy-msg{position:fixed;left:0;right:0;top:0;bottom:0;z-index:99000;display:flex;align-items:flex-start;justify-content:center;box-sizing:border-box;padding:calc(76px + env(safe-area-inset-top,0px)) 16px calc(96px + env(safe-area-inset-bottom,0px));background:rgba(10,25,20,.6);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);overflow:auto;animation:gyMsgIn .25s ease}',
    '@keyframes gyMsgIn{from{opacity:0}to{opacity:1}}',
    '#gy-msg .gy-msg-card{margin:auto;width:100%;max-width:380px;box-sizing:border-box;background:#fff;border-radius:22px;padding:22px 20px 18px;text-align:center;color:#26302a;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;box-shadow:0 18px 50px rgba(0,0,0,.4);animation:gyMsgUp .3s cubic-bezier(.2,.9,.3,1.1)}',
    '@keyframes gyMsgUp{from{transform:translateY(18px) scale(.97);opacity:0}to{transform:none;opacity:1}}',
    '#gy-msg .gy-msg-ic{width:46px;height:46px;margin:0 auto 10px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:#E8F5E9;color:#2E7D32}',
    '#gy-msg .gy-msg-ic svg{width:24px;height:24px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}',
    '#gy-msg h3{margin:0 0 8px;font-size:1.15rem;line-height:1.25;color:#1b5e20}',
    '#gy-msg .gy-msg-txt{margin:0 0 16px;font-size:.95rem;line-height:1.5;white-space:pre-line;text-align:left;color:#3a463e}',
    '#gy-msg .gy-msg-row{display:flex;flex-direction:column;gap:8px}',
    '#gy-msg .gy-msg-btn{display:block;box-sizing:border-box;width:100%;padding:12px 14px;border:0;border-radius:999px;font:700 .95rem system-ui,sans-serif;text-decoration:none;text-align:center;cursor:pointer;-webkit-tap-highlight-color:transparent}',
    '#gy-msg .gy-msg-main{background:#2E7D32;color:#fff}',
    '#gy-msg .gy-msg-close{background:#eef2ee;color:#3a463e}',

    '@media (prefers-reduced-motion:reduce){#gy-tabbar .gy-lens,.gy-dr-front,#gy-msg,#gy-msg .gy-msg-card{transition:none!important;animation:none!important}}'
  ].join('\n');
  var st = D.createElement('style'); st.id = 'gy-shell-css'; st.textContent = CSS; D.head.appendChild(st);
  if (embedded) return;
  /* iOS telepített app: a nézetablak a státuszsáv magasságával rövidebb lehet (alsó fehér sáv) */
  if (iOS && W.navigator.standalone === true) {
    var fix = D.createElement('style');
    fix.textContent = 'html.gy-app{min-height:calc(100% + env(safe-area-inset-top,0px));background:#f4f7f4}.dz-splash{bottom:auto!important;height:100vh!important;height:100lvh!important}';
    D.head.appendChild(fix);
  }
  /* a főoldal elrendezése azonnal érvényes (még a tartalom betöltése előtt), így nincs „régi nézet” villanás */
  (function () {
    var p = W.location.pathname.toLowerCase().replace(/\/+$/, ''), h = (W.location.hash || '').slice(1);
    var idx = p === '' || /\/index(\.html)?$/.test(p);
    if (idx && (h === '' || h === 'akciok-szekcio' || /^(szolgaltatasok|nyitvatartas|terkep-szekcio|kapcsolat|hirlevel)$/.test(h))) H.classList.add('gy-home');
  })();

  /* ---------- segédek ---------- */
  function $(s, r) { return (r || D).querySelector(s); }
  function el(tag, cls, html) { var e = D.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function LS(k, v) { try { if (v === undefined) return W.localStorage.getItem(k); if (v === null) W.localStorage.removeItem(k); else W.localStorage.setItem(k, v); } catch (e) {} return null; }
  function SS(k, v) { try { if (v === undefined) return W.sessionStorage.getItem(k); W.sessionStorage.setItem(k, v); } catch (e) {} return null; }
  function okHref(u) { u = String(u || '').trim(); return !!u && u.length < 400 && !/^\s*(javascript|data|vbscript):/i.test(u) && /^(https?:\/\/|tel:|mailto:|\/(?!\/)|#|[A-Za-z0-9_\-]+(\.html)?([?#].*)?$)/i.test(u); }
  function normHref(u) {                                      // „valami.html” → „/valami”
    u = String(u || '').trim();
    var m = /^(?:\.\/|\/)?([A-Za-z0-9_-]+)\.html([?#].*)?$/.exec(u);
    if (m) return (m[1].toLowerCase() === 'index' ? '/' : '/' + m[1]) + (m[2] || '');
    if (/^[A-Za-z0-9_-]+([?#].*)?$/.test(u)) return '/' + u;
    return u;
  }
  function sameOrigin(u) { try { return new URL(u, W.location.href).origin === W.location.origin; } catch (e) { return false; } }
  function today() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function conf() { var C = (W.GY && W.GY.content) || {}; return (C.app && typeof C.app === 'object') ? C.app : {}; }
  var NS = 'http://www.w3.org/2000/svg';
  function onBody(fn) {                                       // amint a <body> megnyílik (még a tartalom feldolgozása előtt)
    if (D.body) return fn();
    var mo = new MutationObserver(function () { if (D.body) { mo.disconnect(); fn(); } });
    mo.observe(H, { childList: true });
  }
  function onReady(fn) { if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', fn); else fn(); }
  var baseUrl = (function () { try { var c = D.currentScript; if (c && c.src) return c.src.replace(/pwa-shell\.js.*$/, ''); } catch (e) {} return '/'; })();

  /* ---------- 1. alsó sáv ---------- */
  var IC = {
    home: '<path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v9.5h13V10"/><path d="M10 19.5v-5h4v5"/>',
    web: '<path transform="translate(0 2.4) scale(.0375)" fill="currentColor" stroke="none" d="M64 96c0-35.3 28.7-64 64-64h384c35.3 0 64 28.7 64 64v240h-64V96H128v240H64zM0 403.2C0 392.6 8.6 384 19.2 384h601.6c10.6 0 19.2 8.6 19.2 19.2 0 42.4-34.4 76.8-76.8 76.8H76.8C34.4 480 0 445.6 0 403.2M288 160c0-8.8 7.2-16 16-16h32c8.8 0 16 7.2 16 16v40h40c8.8 0 16 7.2 16 16v32c0 8.8-7.2 16-16 16h-40v40c0 8.8-7.2 16-16 16h-32c-8.8 0-16-7.2-16-16v-40h-40c-8.8 0-16-7.2-16-16v-32c0-8.8 7.2-16 16-16h40z"/>',
    games: '<path d="M7.5 5h9A5.5 5.5 0 0 1 22 10.5V16a3.2 3.2 0 0 1-5.7 2l-1.5-1.8H9.2L7.7 18A3.2 3.2 0 0 1 2 16v-5.500A5.5 5.5 0 0 1 7.5 5z"/><path d="M8 8.800v4M6 10.800h4M15.500 9.600h.01M18 12h.01"/>',
    loyal: '<rect x="3" y="3" width="18" height="18" rx="5"/><path d="M12 7l1.5 3.100 3.4.5-2.5 2.400.6 3.400-3-1.600-3 1.600.6-3.400-2.5-2.400 3.4-.5z"/>'
  };
  var TABS = [
    { k: 'home', href: '/', l: 'Főoldal', i: IC.home },
    { k: 'web', href: '/web-gyogyszeresz', l: 'Web gyógyszerész', i: IC.web },
    { k: 'games', href: '/jatekok', l: 'Játékok', i: IC.games },
    { k: 'loyal', href: '/husegpontok', l: 'Hűségpontok', i: IC.loyal }
  ];
  var GROUP = { husegpontok: 'loyal', porgetes: 'loyal', '': 'home', index: 'home', 'web-gyogyszeresz': 'web', receptek: 'web', 'tunetek-kereso': 'web', dokumentumtar: 'web', 'blog-tortenelem': 'web', 'tortenelmunk-galeria': 'web', jatekok: 'games', 'gyogyszer-labirintus': 'games', qrjatek: 'games', szinezok: 'games' };
  var bar = el('div', '', ''); bar.id = 'gy-tabbar'; bar.setAttribute('role', 'navigation'); bar.setAttribute('aria-label', 'Fő navigáció');   // nem <nav>: az oldal saját nav-stílusai ne érintsék
  var lens = el('span', 'gy-lens'); lens.setAttribute('aria-hidden', 'true'); bar.appendChild(lens);
  TABS.forEach(function (t) {
    var a = el('a', 'gy-tab', '<svg viewBox="0 0 24 24" aria-hidden="true">' + t.i + '</svg><span>' + t.l + '</span>');
    a.href = t.href; a.setAttribute('data-k', t.k); a.setAttribute('aria-label', t.l); bar.appendChild(a);
  });
  var curKey = null, soonOn = false;
  function routeKey() {
    var p = W.location.pathname.toLowerCase().replace(/\/+$/, '').replace(/\.html$/, ''), seg = p.split('/').filter(Boolean)[0] || '';
    var k = Object.prototype.hasOwnProperty.call(GROUP, seg) ? GROUP[seg] : null;
    if (k === 'home') { var v = $('#view-index'); if (v && !v.classList.contains('active')) k = 'games'; }   // a főoldalon belüli játék-nézetek (kvíz, napi kihívás…)
    return k;
  }
  function moveLens(k, instant) {
    var items = bar.querySelectorAll('a.gy-tab'), cur = null, i;
    for (i = 0; i < items.length; i++) { var on = items[i].getAttribute('data-k') === k; items[i].classList.toggle('on', on); if (on) cur = items[i]; }
    if (!cur) { lens.classList.remove('on'); return; }
    if (instant) lens.style.transition = 'none';
    lens.style.width = cur.offsetWidth + 'px'; lens.style.transform = 'translateX(' + cur.offsetLeft + 'px)'; lens.classList.add('on');
    if (instant) { void lens.offsetWidth; lens.style.transition = ''; }
  }
  function syncTabs(instant) { curKey = soonOn ? 'loyal' : (shown ? tabOf[shown] || (shown === 'draw' ? 'loyal' : shown) : routeKey()); moveLens(curKey, instant); }

  /* Hűségpontok: helyőrző oldal (a hűségrendszer külön munkafolyamatban készül) */
  var soon = el('div', '', '<div class="gy-soon-ic"><svg viewBox="0 0 24 24" aria-hidden="true">' + IC.loyal + '</svg></div><h2>Hűségpontok</h2><p>A hűségkártya hamarosan érkezik: pontgyűjtés, kuponok és kedvezmények egy helyen.</p>');
  soon.id = 'gy-soon';
  onBody(function () { D.body.appendChild(bar); D.body.appendChild(soon); syncTabs(true); layout(); });
  function setSoon(on) { soonOn = !!on; soon.classList.toggle('on', soonOn); syncTabs(); }
  /* Fülváltás: koppintásra a jelölés átcsúszik a fülre, és csak utána vált oldalt; nyomva tartva a jelölés „nagyítóként” húzható a fülek között */
  var drag = null, navTimer = 0;
  function tabAt(x) {
    var items = bar.querySelectorAll('a.gy-tab'), best = null, bd = 1e9, i, r, d;
    for (i = 0; i < items.length; i++) { r = items[i].getBoundingClientRect(); d = x < r.left ? r.left - x : (x > r.right ? x - r.right : 0); if (d < bd) { bd = d; best = items[i]; } }
    return best;
  }
  function lensFollow(x) {
    var br = bar.getBoundingClientRect(), a = tabAt(x), w = a ? a.offsetWidth : 70;
    var left = Math.max(5, Math.min(br.width - 5 - w, x - br.left - w / 2));
    lens.style.width = w + 'px'; lens.style.transform = 'translateX(' + left + 'px) scale(' + (reduce ? 1 : 1.16) + ')'; lens.classList.add('on');
    Array.prototype.forEach.call(bar.querySelectorAll('a.gy-tab'), function (t) { t.classList.toggle('pv', t === a); });
  }
  function commit(a) {
    if (!a) { syncTabs(); return; }
    var k = a.getAttribute('data-k');
    Array.prototype.forEach.call(bar.querySelectorAll('a.gy-tab'), function (t) { t.classList.remove('pv'); });
    if (sheet) closeSheet(true);
    
    if (soonOn) setSoon(false);
    if (shown && k === curKey) { tabGo(k, a.href, true); moveLens(k); return; }   // aktív fülre újra koppintva: a fül kezdőlapja
    if (!shown && k === 'loyal' && /\/porgetes/.test(W.location.pathname)) { tabGo(k, a.href); moveLens(k); return; }
    var onHome = k === 'home' && routeKey() === 'home';
    if (k === curKey && !soonOn || onHome && ($('#view-index') || { classList: { contains: function () { return false; } } }).classList.contains('active')) {
      moveLens(k); var ck = $('#check'); if (ck) ck.checked = false; return;
    }
    moveLens(k);                                              // a jelölés átcsúszik a kiválasztott fülre,
    clearTimeout(navTimer);
    try { W.navigator.serviceWorker.controller.postMessage({ type: 'GY_FAST', path: new URL(a.href).pathname }); } catch (e) {}   // fülváltás: azonnal a gyorsítótárból
    navTimer = setTimeout(function () { tabGo(k, a.href); }, reduce ? 0 : 120);   // és csak utána jelenik meg a fül
  }
  bar.addEventListener('pointerdown', function (e) {
    if (e.button > 0) return;
    drag = { id: e.pointerId, x: e.clientX, moved: false };
    try { bar.setPointerCapture(e.pointerId); } catch (x) {}
    lens.classList.add('grab'); lensFollow(e.clientX);
  });
  bar.addEventListener('pointermove', function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    if (Math.abs(e.clientX - drag.x) > 6) drag.moved = true;
    lensFollow(e.clientX);
  });
  function endDrag(e, cancel) {
    if (!drag || e.pointerId !== drag.id) return;
    var d = drag; drag = null; lens.classList.remove('grab');
    try { bar.releasePointerCapture(e.pointerId); } catch (x) {}
    if (cancel) { syncTabs(); return; }
    commit(tabAt(e.clientX));
  }
  bar.addEventListener('pointerup', function (e) { endDrag(e, false); });
  bar.addEventListener('pointercancel', function (e) { endDrag(e, true); });
  bar.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a.gy-tab'); if (!a) return;
    e.preventDefault();
    if (e.detail === 0) commit(a);                            // billentyűzet / képernyőolvasó
  });
  bar.addEventListener('contextmenu', function (e) { e.preventDefault(); });

  /* ---------- fülek oldalbetöltés nélkül (csak az appban) ----------
     Az elsőként betöltött oldal marad alul, a többi fül egy-egy keretben nyílik meg egyszer, és nyitva marad.
     A címsor követi a látható fület, ezért újratöltéskor ugyanott nyílik meg az app. */
  var frames = {}, shown = null, own = null, ownUrl = '';
  /* iPhone/iPad: a böngésző visszalépése szétcsúsztatja a keretes nézetet, ezért ott NEM keletkezik előzmény: a visszalépést az app kezeli */
  var ios = /iPhone|iPad|iPod/.test(W.navigator.userAgent) || /Macintosh/.test(W.navigator.userAgent) && W.navigator.maxTouchPoints > 1;
  function path(u) { var x = new URL(u, W.location.href); return x.pathname + x.search + x.hash; }
  function setUrl(u) { try { W.history.replaceState(W.history.state, '', u); } catch (e) {} }
  var stack = [], tabOf = {}, pageNo = 0;                      // iPhone: saját visszalépési lista
  function urlOf(k) { try { if (k === own) return ownUrl; if (frames[k]) return frames[k].contentWindow.location.href; } catch (e) {} var t = TABS.filter(function (x) { return x.k === k; })[0]; return t ? t.href : '/porgetes'; }
  function openPage(href) {                                   // aloldal: új keret az előző fölé, az előző megmarad
    var u = new URL(href, W.location.href), t = TABS.filter(function (x) { return x.href === u.pathname; })[0];
    if (t && !u.search && !u.hash) return tabGo(t.k, u.href);
    if (u.pathname === '/porgetes') return tabGo('draw', u.href);
    var k = 'p' + (++pageNo), seg = u.pathname.split('/')[1].replace(/\.html$/, '');
    tabOf[k] = GROUP[seg] || curKey || 'home'; tabGo(k, u.href);
  }
  function goBack() {
    var l = stack.pop(); if (!l) return;
    if (l.close) { l.close(); return; }
    var left = shown; tabGo(l.k, new URL(l.href, W.location.href).href, false, true);
    if (left && tabOf[left] && frames[left]) { frames[left].remove(); delete frames[left]; }
  }
  if (ios && !tabframe && !embedded) W.gyNav = { back: goBack, open: openPage,
    add: function (l) { stack.push(l); },
    del: function (k) { for (var i = stack.length - 1; i >= 0; i--) if (stack[i].k === k && stack[i].close) { stack.splice(i, 1); return; } } };
  function nav() { try { return tabframe ? W.parent.gyNav : W.gyNav; } catch (e) { return null; } }
  function goPage(href) { var n = ios && nav(); if (n) n.open(href); else W.location.href = href; }
  if (ios && !embedded) {
    var rs = W.history.replaceState;
    W.history.pushState = function (a, b, u) { rs.call(W.history, a, b, u); };
    W.history.back = function () { var n = nav(); if (n) n.back(); };
    W.gyOpen = goPage;
    W.addEventListener('click', function (e) {                 // belső linkek: előzmény nélkül nyílnak
      var a = e.target.closest && e.target.closest('a[href]');
      if (!a || e.defaultPrevented || !nav() || a.closest('#gy-tabbar') || a.hasAttribute('download') || a.target === '_blank' || !/^https?:/.test(a.href) || !sameOrigin(a.href) || /\.(pdf|jpe?g|png|webp|zip|docx?)([?#]|$)/i.test(a.href)) return;
      e.preventDefault();
      var u = new URL(a.href);
      if (u.hash && u.pathname === W.location.pathname) W.location.replace(a.href); else goPage(a.href);
    });
    var sx = null, sy = 0;                                     // visszalegyintés a bal szélről
    D.addEventListener('touchstart', function (e) { var t = e.touches[0]; sx = e.touches.length === 1 && t.clientX < 30 ? t.clientX : null; sy = t.clientY; }, { capture: true, passive: true });
    D.addEventListener('touchend', function (e) { var t = e.changedTouches[0]; if (sx !== null && t.clientX - sx > 60 && Math.abs(t.clientY - sy) < 70) { var n = nav(); if (n) n.back(); } sx = null; }, { capture: true, passive: true });
  }

  function tabGo(k, href, reset, back) {
    if (own === null) { own = /\/porgetes/.test(W.location.pathname) ? 'draw' : routeKey() || 'other'; ownUrl = path(W.location.href); }
    var cur = shown || own;
    if (cur === 'draw') reset = false;
    if (ios && !back && k !== cur) stack.push({ k: cur, href: urlOf(cur) });
    if (!ios && !back && k !== cur) try {                              // minden fülváltás visszaléphető
      W.history.replaceState(Object.assign({}, W.history.state, { gyTab: cur }), '');
      W.history.pushState({ gyTab: k }, '');
    } catch (e) {}
    var f = frames[k];
    if (k === own && (!reset || shown)) { shown = null; setUrl(ownUrl); }
    else if (k === own && !shown) { W.location.href = href; return; }
    else {
      if (!f) {
        f = frames[k] = el('iframe', 'gy-tf'); f.name = 'gy-tab'; f.title = k; f.src = href;
        f.addEventListener('load', function () { if (shown === k) try { setUrl(path(f.contentWindow.location.href)); } catch (e) {} });
        D.body.appendChild(f); setUrl(path(href));
      } else {
        try { if (reset && f.contentWindow.location.pathname !== new URL(href).pathname) f.contentWindow.location.href = href; else setUrl(path(f.contentWindow.location.href)); } catch (e) {}
      }
      shown = k;
    }
    if (frames.draw && shown !== 'draw') { frames.draw.remove(); delete frames.draw; }   // a pörgetés mindig frissen nyílik
    H.classList.toggle('gy-tabbed', !!shown); H.classList.remove('gy-frame-over');
    Object.keys(frames).forEach(function (x) { frames[x].classList.toggle('on', x === shown); });
    syncTabs();
    try { var w = shown ? frames[shown].contentWindow : W; w.dispatchEvent(new w.Event('gy-show')); } catch (e) {}
  }
  var tc = D.createElement('style');
  tc.textContent = 'iframe.gy-tf{position:fixed;left:0;top:0;width:100%;height:100%;box-sizing:border-box;border:0;border-top:env(safe-area-inset-top,0px) solid #17523d;background:#f4f7f4;z-index:98400;visibility:hidden}iframe.gy-tf.on{visibility:visible}' +
    'html.gy-tabbed body>:not(.gy-tf):not(#gy-tabbar):not(#gy-upd):not(#gy-msg){visibility:hidden!important}html.gy-frame-over #gy-tabbar{display:none!important}' +
    (tabframe ? 'html #gy-tabbar{visibility:hidden!important}' : '');
  D.head.appendChild(tc);
  if (!tabframe && !embedded) W.gyTabGo = function (href) { var u = new URL(href, W.location.href); TABS.forEach(function (t) { if (t.href === u.pathname) tabGo(t.k, u.href); }); if (u.pathname === '/porgetes') tabGo('draw', u.href); };
  if (!embedded) D.addEventListener('click', function (e) {   // a pörgetés az appon belül nyílik meg, oldalváltás nélkül
    var a = e.target.closest && e.target.closest('a[href]'); if (!a || !sameOrigin(a.href) || new URL(a.href).pathname !== '/porgetes') return;
    var go = tabframe ? W.parent.gyTabGo : W.gyTabGo; if (go) { e.preventDefault(); go(a.href); }
  }, true);
  if (tabframe) {
    D.addEventListener('click', function (e) {                // másik fülre mutató link: a külső váltson fület
      var a = e.target.closest && e.target.closest('a[href]'); if (!a || a.closest('#gy-tabbar') || a.target || !sameOrigin(a.href)) return;
      var u = new URL(a.href);
      if (u.pathname !== W.location.pathname && !u.search && !u.hash && TABS.some(function (t) { return t.href === u.pathname; })) { e.preventDefault(); W.parent.gyTabGo(u.href); }
    }, true);
    var was = false;
    W.setInterval(function () {                               // felugró ablak / billentyűzet alatt a külső alsó sáv eltűnik
      try {
        if (!W.frameElement.classList.contains('on')) { was = false; return; }
        var over = H.classList.contains('gy-hide-float') || H.classList.contains('gy-kbd') || !!D.querySelector('dialog[open],#gy-sheet,#gy-msg');
        if (over !== was) { was = over; W.parent.document.documentElement.classList.toggle('gy-frame-over', over); }
      } catch (e) {}
    }, 250);
  }
  /* Vissza gomb / legyintés: előbb a nyitott ablak záródik, utána az előző fül vagy oldal jön */
  var layers = [], skip = 0, waiting = [];
  function push(l) { layers.push(l); try { W.history.pushState(Object.assign({}, W.history.state, { gyLayer: layers.length }), ''); } catch (e) {} }
  function opened(k, close) { var n = ios && nav(); if (n) { n.del(k); n.add({ k: k, close: close }); return; } if (layers.concat(waiting).some(function (l) { return l.k === k; })) return; var l = { k: k, close: close }; if (skip) waiting.push(l); else push(l); }
  function closed(k) {
    var n = ios && nav(); if (n) { n.del(k); return; }
    waiting = waiting.filter(function (l) { return l.k !== k; });
    for (var i = layers.length - 1; i >= 0; i--) if (layers[i].k === k) { layers.splice(i, 1); skip++; W.history.back(); return; }
  }
  if (!embedded) {
    var DP = W.HTMLDialogElement && W.HTMLDialogElement.prototype;
    if (DP && DP.showModal) {
      var show = DP.showModal;
      DP.showModal = function () {
        var d = this; show.call(d);
        if (!d.gyWatch) { d.gyWatch = 1; d.addEventListener('close', function () { closed(d); }); }
        opened(d, function () {
          if (d.dispatchEvent(new Event('cancel', { cancelable: true }))) d.close();
          else opened(d, this.close || function () {});         // nem bezárható ablak: marad
        });
      };
    }
    var pw = false, np = false, sh = false;
    new MutationObserver(function () {
      var a = !!$('.pw-wrap.on'), b = !!$('#gy-np');
      var c = ios && !!$('#gy-sheet');
      if (c !== sh) { sh = c; if (c) opened('sheet', function () { closeSheet(); }); else closed('sheet'); }
      if (a !== pw) { pw = a; if (a) opened('pw', function shut() { var x = $('.pw-wrap.on .pw-back'); if (x) x.click(); if ($('.pw-wrap.on')) opened('pw', shut); else pw = false; }); else closed('pw'); }
      if (b !== np) { np = b; if (b) opened('np', function () { if (W.gyBellClick) W.gyBellClick(); }); else closed('np'); }
    }).observe(H, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] });
  }
  W.addEventListener('popstate', function (e) {
    if (skip) { skip--; if (!skip) waiting.splice(0).forEach(push); return; }
    var l = layers.pop(); if (l) { l.close(); return; }
    if (tabframe || embedded || own === null) return;
    var k = (e.state && e.state.gyTab) || own;
    if (k === (shown || own)) return;
    var t = k === 'draw' ? { href: '/porgetes' } : TABS.filter(function (x) { return x.k === k; })[0];
    if (k === own || t) tabGo(k, t ? new URL(t.href, W.location.href).href : ownUrl, false, true);
  });

  /* újratöltés után a görgetés is ott folytatódik, ahol volt */
  var sk = 'gyscroll:' + W.location.pathname, want = 0;
  try { var nav0 = W.performance.getEntriesByType('navigation')[0]; if (nav0 && nav0.type === 'reload') want = +SS(sk) || 0; } catch (e) {}
  function scroller() { var m = $('.gy-sc') || $('main'); return m && m.scrollHeight > m.clientHeight && /auto|scroll/.test(W.getComputedStyle(m).overflowY) ? m : D.scrollingElement; }
  var ready = !want;
  D.addEventListener('scroll', function () { var s = ready && scroller(); if (s) SS(sk, String(Math.round(s.scrollTop))); }, { capture: true, passive: true });
  if (want) {
    var tries = 0, stop = function () { ready = true; W.clearInterval(iv); };
    var iv = W.setInterval(function () { var s = scroller(); if (s) s.scrollTop = want; if (++tries > 20 || s && Math.abs(s.scrollTop - want) < 2) stop(); }, 200);
    D.addEventListener('touchstart', stop, { once: true, passive: true });
  }

  /* ---------- méretek: a főoldal pontosan a fejléc és az alsó sáv közé fér ---------- */
  var stage = null;
  function layout() {
    var nav = $('nav'), top = nav ? Math.round(nav.getBoundingClientRect().bottom) : 68;
    var bt = bar.getBoundingClientRect().top, bot = bt > 0 ? Math.round(W.innerHeight - bt) + 8 : 92;
    H.style.setProperty('--gy-top', Math.max(40, top) + 'px'); H.style.setProperty('--gy-bot', bot + 'px');
    if (stage) H.style.setProperty('--szimp-h', Math.max(120, stage.clientHeight) + 'px');
  }
  W.addEventListener('resize', layout); W.addEventListener('orientationchange', function () { setTimeout(layout, 200); });
  if (W.visualViewport) W.visualViewport.addEventListener('resize', layout);

  /* ---------- 2. főoldal ---------- */
  var view = null, ak = null, cab = null;
  var SECT = { szolgaltatasok: 'Szolgáltatások', nyitvatartas: 'Nyitvatartás', 'terkep-szekcio': 'Térkép', kapcsolat: 'Kapcsolat', hirlevel: 'Hírlevél' };
  function homeSync() {
    var on = !!(view && view.classList.contains('active'));
    H.classList.toggle('gy-home', on); layout(); syncTabs();
  }
  function placeAd() {
    var A = conf().hirdetes || {}, p = $('#gy-ad-panel');
    if (!view || !p) return false;
    var slot = A.slot === 'iframe-alatt' ? 30 : A.slot === 'fiok-alatt' ? 50 : A.slot === 'rejtett' ? -1 : 10;
    if (slot < 0) return true;                                   // rejtett: a panel a (rejtett) nyitóképben marad
    if (p.parentNode !== view) view.appendChild(p);
    p.classList.add('gy-keep');
    var w = Math.max(30, Math.min(100, parseInt(A.width, 10) || 100)), al = A.align === 'bal' ? 'bal' : A.align === 'jobb' ? 'jobb' : 'kozep';
    p.style.setProperty('--gy-ad-order', String(slot));
    p.style.setProperty('--gy-ad-w', w + '%');
    p.style.setProperty('--gy-ad-ml', al === 'jobb' ? 'auto' : al === 'bal' ? '0' : 'auto');
    p.style.setProperty('--gy-ad-mr', al === 'bal' ? 'auto' : al === 'jobb' ? '0' : 'auto');
    return true;
  }
  function buildHome() {
    if (!view || !ak) return;
    stage = $('.szimp-stage', ak);
    var cfg = conf();
    /* fiókok */
    var list = (Array.isArray(cfg.fiokok) ? cfg.fiokok : []).filter(function (f) { return f && f.label && okHref(f.href); }).slice(0, 12);
    if (list.length) {
      cab = el('div', 'gy-keep'); cab.id = 'gy-cabinet'; cab.setAttribute('role', 'navigation'); cab.setAttribute('aria-label', 'Fiókok');
      var row = el('div', 'gy-cab-row');
      list.forEach(function (f) {
        var b = el('button', 'gy-dr', '<span class="gy-dr-in"></span><span class="gy-dr-front"><span class="gy-dr-knob"></span><span class="gy-dr-label"></span></span>');
        b.type = 'button'; b.setAttribute('data-h', normHref(f.href)); b.setAttribute('data-l', String(f.label));
        $('.gy-dr-label', b).textContent = String(f.label).slice(0, 40);
        row.appendChild(b);
      });
      cab.appendChild(row); view.appendChild(cab);
      row.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('.gy-dr'); if (b) openDrawer(b); });
    }
    /* hirdetés-panel: a design.js hozza létre a nyitóképben, innen átkerül a beállított helyre */
    if (!placeAd()) {
      var tries = 0, mo = W.MutationObserver ? new MutationObserver(function () { if (placeAd() || ++tries > 60) mo.disconnect(); }) : null;
      if (mo) { mo.observe(D.body, { childList: true, subtree: true }); setTimeout(function () { mo.disconnect(); }, 12000); }
    }
    if (W.ResizeObserver && stage) new W.ResizeObserver(layout).observe(stage);
    new MutationObserver(homeSync).observe(view, { attributes: true, attributeFilter: ['class'] });
    /* a hamburger-menü és a #hivatkozások a főoldal rejtett részeihez: külön ablakban nyílnak */
    D.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href^="#"]'); if (!a) return;
      var id = (a.getAttribute('href') || '').slice(1);
      if (!SECT[id] || !D.getElementById(id) || D.getElementById(id).parentNode !== view) return;
      e.preventDefault(); e.stopImmediatePropagation();
      var ck = $('#check'); if (ck) ck.checked = false;
      openSection(id);
    }, true);
    if (SECT[(W.location.hash || '').slice(1)]) setTimeout(function () { openSection(W.location.hash.slice(1)); }, 400);
    homeSync();
  }

  /* ---------- 3. fiók-nyitás és az „aloldal a fiókban” ---------- */
  var sheet = null, sheetFrom = null, sheetHist = false, sheetBack = null;
  function rectInset(r, s) { return 'inset(' + Math.max(0, r.top - s.top) + 'px ' + Math.max(0, s.right - r.right) + 'px ' + Math.max(0, s.bottom - r.bottom) + 'px ' + Math.max(0, r.left - s.left) + 'px round 12px)'; }
  function mkSheet(title, ext) {
    var s = el('div', '', '<div class="gy-sh-head"><span class="gy-sh-knob"></span><b class="gy-sh-title"></b><a class="gy-sh-btn gy-sh-ext" hidden target="_blank" rel="noopener" aria-label="Megnyitás a böngészőben"><svg viewBox="0 0 24 24"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg></a><button type="button" class="gy-sh-btn gy-sh-x" aria-label="Bezárás">&times;</button></div><div class="gy-sh-body"></div>');
    s.id = 'gy-sheet'; s.setAttribute('role', 'dialog'); s.setAttribute('aria-modal', 'true'); s.setAttribute('aria-label', title);
    $('.gy-sh-title', s).textContent = title;
    if (ext) { var x = $('.gy-sh-ext', s); x.href = ext; x.hidden = false; }
    $('.gy-sh-x', s).addEventListener('click', function () { closeSheet(); });
    return s;
  }
  function showSheet(s, fromEl, drawer) {
    layout();
    sheet = s; sheetFrom = drawer || null; D.body.appendChild(s);
    try { W.history.pushState({ gySheet: 1 }, ''); sheetHist = !ios; } catch (e) { sheetHist = false; }
    if (reduce || !fromEl || !s.animate) return;
    var fr = fromEl.getBoundingClientRect(), sr = s.getBoundingClientRect();
    try {
      var an = s.animate([{ clipPath: rectInset(fr, sr), opacity: .4 }, { clipPath: 'inset(0px 0px 0px 0px round 18px)', opacity: 1 }], { duration: 520, easing: 'cubic-bezier(.2,.8,.2,1)' });
      an.onfinish = an.oncancel = function () { s.style.clipPath = ''; };
    } catch (e) {}
  }
  function openDrawer(btn) {
    if (sheet) return;
    var href = btn.getAttribute('data-h'), label = btn.getAttribute('data-l') || '';
    if (/^(tel:|mailto:)/i.test(href)) { W.location.href = href; return; }
    var ext = /^https?:\/\//i.test(href) && !sameOrigin(href);
    if (!ext && !/\.(pdf|jpe?g|png|webp|zip|docx?)([?#]|$)/i.test(href)) { goPage(href); return; }
    var s = mkSheet(label, ext ? href : '');
    var body = $('.gy-sh-body', s), ld = el('div', 'gy-sh-load', 'Betöltés…');
    var fr = el('iframe'); fr.setAttribute('title', label); fr.setAttribute('referrerpolicy', ext ? 'no-referrer' : 'strict-origin-when-cross-origin'); fr.setAttribute('allow', 'fullscreen');
    fr.addEventListener('load', function () { ld.classList.add('off'); setTimeout(function () { if (ld.parentNode) ld.parentNode.removeChild(ld); }, 300); });
    body.appendChild(fr); body.appendChild(ld);
    btn.classList.add('out');
    var go = function () { showSheet(s, btn, btn); fr.src = href; };
    if (reduce) go(); else setTimeout(go, 230);
  }
  function openSection(id) {
    if (sheet) return;
    var sec = D.getElementById(id); if (!sec) { remoteSection(id); return; }
    var home = sec.parentNode, next = sec.nextSibling;
    var s = mkSheet(SECT[id] || '', ''), body = $('.gy-sh-body', s);
    Array.prototype.forEach.call(sec.querySelectorAll('.rv'), function (n) { n.classList.remove('rv', 'rv-in'); });
    body.appendChild(sec); sec.style.setProperty('display', 'block', 'important');
    sheetBack = function () { sec.style.removeProperty('display'); if (home) home.insertBefore(sec, next && next.parentNode === home ? next : null); };
    showSheet(s, null, null);
    if (!reduce && s.animate) { try { s.animate([{ transform: 'translateY(24px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 300, easing: 'cubic-bezier(.2,.8,.2,1)' }); } catch (e) {} }
  }
  /* aloldalakon a szakasz a főoldalról töltődik be, csak maga a szakasz látszik belőle */
  function remoteSection(id) {
    var s = mkSheet(SECT[id] || '', ''), body = $('.gy-sh-body', s), ld = el('div', 'gy-sh-load', 'Betöltés…'), fr = el('iframe');
    fr.setAttribute('title', SECT[id] || '');
    fr.addEventListener('load', function () {
      try {
        var d = fr.contentDocument, n = d.getElementById(id); if (!n) return;
        n.querySelectorAll('.rv').forEach(function (x) { x.classList.remove('rv', 'rv-in'); });
        for (var x = n; x && x !== d.body; x = x.parentElement) x.classList.add('gy-path');
        d.body.classList.add('gy-only');
        var st = d.createElement('style');
        st.textContent = 'body.gy-only>:not(.gy-path),body.gy-only .gy-path:not(#' + id + ')>:not(.gy-path){display:none!important}body.gy-only .gy-path{display:block!important;position:static!important;height:auto!important;min-height:0!important;overflow:visible!important;margin:0!important;padding-top:0!important;opacity:1!important;transform:none!important}body.gy-only #' + id + '{padding:26px 5% 40px!important;text-align:center}html,body{overflow:auto!important;background:#fff!important}';
        d.head.appendChild(st);
      } catch (e) {}
      if (ld.parentNode) ld.parentNode.removeChild(ld);
    });
    fr.src = '/'; body.appendChild(fr); body.appendChild(ld); showSheet(s, null, null);
  }
  W.gyOpenSection = openSection;
  bar.addEventListener('pointerup', function () { if (sheet) { sheetHist = false; doClose(false); } }, true);
  /* saját oldalra mutató hivatkozás mindig az alkalmazáson belül nyílik (a letölthető fájlok kivételével) */
  D.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[target="_blank"]');
    if (a && !a.classList.contains('gy-sh-ext') && sameOrigin(a.href) && !/\.(pdf|jpe?g|png|webp|zip|docx?)([?#]|$)/i.test(a.href)) a.removeAttribute('target');
  }, true);
  var closing = false;
  function doClose(animated) {
    if (!sheet || closing) return;
    var s = sheet, dr = sheetFrom; closing = true;
    function fin() {
      if (s.parentNode) s.parentNode.removeChild(s);
      if (sheetBack) { try { sheetBack(); } catch (e) {} sheetBack = null; }
      if (dr) dr.classList.remove('out');
      sheet = null; sheetFrom = null; closing = false;
    }
    if (reduce || !animated || !s.animate || !dr) { fin(); return; }
    var fr = dr.getBoundingClientRect(), sr = s.getBoundingClientRect();
    try {
      var an = s.animate([{ clipPath: 'inset(0px 0px 0px 0px round 18px)', opacity: 1 }, { clipPath: rectInset(fr, sr), opacity: .3 }], { duration: 380, easing: 'cubic-bezier(.5,0,.3,1)', fill: 'forwards' });
      an.onfinish = fin; setTimeout(function () { if (closing) fin(); }, 700);
    } catch (e) { fin(); }
  }
  function closeSheet(now) {
    if (!sheet) return;
    /* előbb az ablak záródik, utána az előzmény: a beágyazott oldal saját bejegyzése így nem kíván második koppintást */
    var back = sheetHist; sheetHist = false; doClose(!now);
    if (back) { try { W.history.back(); } catch (e) {} }
  }
  W.addEventListener('popstate', function () { if (sheet) { sheetHist = false; doClose(true); } });
  D.addEventListener('keydown', function (e) { if (e.key === 'Escape') { if (sheet) closeSheet(); else if (soonOn) setSoon(false); } });

  /* ---------- 4. rendszerüzenetek (admin: Alkalmazás → Rendszerüzenetek) ---------- */
  var msgShown = false, msgQueue = null;
  function msgState() { try { return JSON.parse(LS('gy_sysmsg') || '{}') || {}; } catch (e) { return {}; } }
  function msgDue(m, st) {
    if (!m || m.on === false || !m.id || !(m.title || m.text)) return false;
    var t = today(); if (m.from && t < m.from) return false; if (m.to && t > m.to) return false;
    if (m.where !== 'barhol' && !(view && view.classList.contains('active') && H.classList.contains('gy-home'))) return false;
    var s = st[m.id], ver = parseInt(m.ver, 10) || 1;
    if (m.mode === 'minden') return SS('gy_sysmsg_' + m.id + '_' + ver) !== '1';
    if (!s || s.v !== ver) return true;
    if (m.mode === 'naponta') return s.d !== t;
    return false;
  }
  function msgBusy() {
    var ids = ['gyszt-notice', 'gyszt-settings-panel', 'news-modal'], i, e;
    for (i = 0; i < ids.length; i++) { e = D.getElementById(ids[i]); if (e && e.offsetParent !== null && W.getComputedStyle(e).display !== 'none') return true; }
    return H.classList.contains('gyszt-lock') || !!$('.dz-splash') || H.classList.contains('dz-pre') || !!sheet || soonOn;
  }
  function showMsg(m) {
    msgShown = true;
    var ov = el('div'); ov.id = 'gy-msg'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', m.title || 'Üzenet');
    var card = el('div', 'gy-msg-card', '<div class="gy-msg-ic"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.8h.01"/></svg></div>');
    if (m.title) { var h = el('h3'); h.textContent = m.title; card.appendChild(h); }
    if (m.text) { var p = el('p', 'gy-msg-txt'); p.textContent = m.text; card.appendChild(p); }
    var row = el('div', 'gy-msg-row');
    if (m.btnLabel && okHref(m.btnHref)) {
      var a = el('a', 'gy-msg-btn gy-msg-main'); a.textContent = m.btnLabel; var h2 = normHref(m.btnHref); a.href = h2;
      if (/^https?:\/\//i.test(h2) && !sameOrigin(h2)) { a.target = '_blank'; a.rel = 'noopener'; }
      a.addEventListener('click', function () { done(); }); row.appendChild(a);
    }
    var c = el('button', 'gy-msg-btn gy-msg-close'); c.type = 'button'; c.textContent = 'Bezárás'; row.appendChild(c);
    card.appendChild(row); ov.appendChild(card); D.body.appendChild(ov);
    var ver = parseInt(m.ver, 10) || 1;
    function done() {
      var st = msgState(); st[m.id] = { v: ver, d: today() }; LS('gy_sysmsg', JSON.stringify(st));
      if (m.mode === 'minden') SS('gy_sysmsg_' + m.id + '_' + ver, '1');
      if (ov.parentNode) ov.parentNode.removeChild(ov); msgShown = false; setTimeout(nextMsg, 600);
    }
    c.addEventListener('click', done); ov.addEventListener('click', function (e) { if (e.target === ov) done(); });
  }
  function nextMsg() {
    if (msgShown) return;
    var list = (Array.isArray(conf().uzenetek) ? conf().uzenetek : []).slice(0, 20), st = msgState(), i;
    for (i = 0; i < list.length; i++) if (msgDue(list[i], st)) { if (msgBusy()) { setTimeout(nextMsg, 1200); return; } showMsg(list[i]); return; }
  }

  /* ---------- indulás ---------- */
  function start() {
    view = $('#view-index'); ak = $('#akciok-szekcio');
    syncTabs(true); layout();
    try { buildHome(); } catch (e) { try { console.warn('pwa-shell:', e); } catch (x) {} }
    layout(); syncTabs(true);
    W.addEventListener('pageshow', function () { syncTabs(true); layout(); });
    W.addEventListener('hashchange', function () { setTimeout(function () { homeSync(); }, 60); });
    setTimeout(function () { layout(); syncTabs(true); }, 600);
    setTimeout(function () { layout(); }, 2500);
    if (!tabframe) {
      setTimeout(nextMsg, 1500);
      W.addEventListener('cookieConsentDecided', function () { setTimeout(nextMsg, 1500); });
    }
  }
  /* gyorsítás: a többi fül oldala csendben előre letöltődik (a service worker eltárolja), így a váltás szinte azonnali */
  function warm() {
    try {
      if (!W.fetch || (W.navigator.connection && W.navigator.connection.saveData)) return;
      var cur = W.location.pathname, urls = TABS.filter(function (t) { return t.href.charAt(0) === '/' && t.href !== cur; }).map(function (t) { return t.href; });
      urls.forEach(function (u, i) { setTimeout(function () { W.fetch(u, { credentials: 'same-origin' }).catch(function () {}); }, 600 + i * 400); });
      if (W.HTMLScriptElement && HTMLScriptElement.supports && HTMLScriptElement.supports('speculationrules') && !$('script[type="speculationrules"]')) {
        var sr = D.createElement('script'); sr.type = 'speculationrules'; sr.textContent = JSON.stringify({ prefetch: [{ source: 'list', urls: urls, eagerness: 'moderate' }] }); D.head.appendChild(sr);
      }
    } catch (e) {}
  }
  function loadUpdater() { if (D.getElementById('gy-upd-js')) return; var sc = D.createElement('script'); sc.id = 'gy-upd-js'; sc.src = baseUrl + 'pwa-update.js?v=1.0.32'; sc.async = true; D.head.appendChild(sc); }
  onReady(function () { start(); (W.requestIdleCallback || function (f) { setTimeout(f, 1500); })(function () { if (!tabframe) { warm(); loadUpdater(); } }); });
})();

/* lebegő nyitvatartás-kapszula az app főoldalán */
(function(){var D=document,W=window;
var c=D.createElement('style');c.textContent='#gy-open{display:none;position:fixed;left:14px;bottom:calc(85px + env(safe-area-inset-bottom,0px));z-index:14000;height:54px;padding:0 34px 0 20px;border:3px solid #ffffff59;border-radius:999px;color:#fff;font:800 15px/1.1 system-ui,-apple-system,sans-serif;text-align:center;white-space:nowrap;cursor:pointer;-webkit-tap-highlight-color:transparent;box-shadow:0 8px 20px var(--gy-oc,#2e7d3299);background:var(--gy-ob,#5f9f66);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)}#gy-open small{display:block;margin-top:2px;font-size:11px;font-weight:700;opacity:.92}html.gy-home #gy-open[data-st]{display:block}#gy-open::after{content:"";position:absolute;right:14px;top:50%;width:8px;height:8px;border-left:3px solid currentColor;border-top:3px solid currentColor;border-radius:2px;transform:translateY(-30%) rotate(45deg);animation:gyUp 1.6s ease-in-out infinite}@keyframes gyUp{50%{transform:translateY(-65%) rotate(45deg)}}#gy-open[data-st=open]{--gy-ob:#5fa066;--gy-oc:#2e7d3299}#gy-open[data-st=soon]{--gy-ob:#f2b705;--gy-oc:#f2b70599;color:#2a2000}#gy-open[data-st=closed]{--gy-ob:#d84a4a;--gy-oc:#c6282899}';D.head.appendChild(c);
var b=D.createElement('button');b.id='gy-open';b.type='button';b.setAttribute('aria-label','Nyitvatartás megnyitása');
b.onclick=function(){if(W.gyOpenSection)W.gyOpenSection('nyitvatartas');else if(D.getElementById('nyitvatartas'))W.location.hash='nyitvatartas';else (W.gyOpen||function(u){W.location.href=u})('/#nyitvatartas')};
function add(){D.body.appendChild(b)}if(D.body)add();else D.addEventListener('DOMContentLoaded',add);
function p2(n){return(n<10?'0':'')+n}
function nowMins(){try{var q=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Budapest',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date()),h=0,m=0;q.forEach(function(x){if(x.type==='hour')h=+x.value;if(x.type==='minute')m=+x.value});return h*60+m}catch(e){var d=new Date();return d.getHours()*60+d.getMinutes()}}
function endTxt(){var G=W.GY;if(!G||!G.isOpen)return'';var m=nowMins(),k=0;while(k<1440&&m<1440&&G.isOpen({mins:m})){m++;k++}return m<1440?'Eddig: '+p2(Math.floor(m/60))+':'+p2(m%60):''}
function nextTxt(){var G=W.GY,n=G&&G.nextOpen&&G.nextOpen();return n?'Nyitás: '+(n.today?'':n.name+' ')+n.time:''}
function up(){var G=W.GY;if(!(G&&G.isOpen))return;
var m=nowMins(),s='closed',l2='';
if(G.isOpen({mins:m})){var e=m;while(e<1440&&G.isOpen({mins:e}))e++;s=e<1440&&e-m<=30?'soon':'open';if(e<1440)l2=(s==='soon'?'Ekkor: ':'Eddig: ')+p2(Math.floor(e/60))+':'+p2(e%60)}else l2=nextTxt();
var l1={open:'Nyitva',soon:'Hamarosan zár',closed:'Zárva'}[s];
b.dataset.st=s;b.innerHTML=l1+(l2?'<small></small>':'');if(l2)b.lastChild.textContent=l2}
up();setInterval(up,1000);D.addEventListener('visibilitychange',up)})();

/* teljes képernyő vagy felugró ablak alatt a lebegő elemek eltűnnek */
(function(){var D=document,H=D.documentElement;
var c=D.createElement('style');c.textContent='html.gy-hide-float:not(.gy-sheet-only) #gy-open{z-index:0!important}html.gy-hide-float:not(.gy-sheet-only) #gy-tabbar{display:none!important}html.gy-hide-float :is(#gy-ai-root,#gyai){display:none!important}html.gy-hide-float:not(.gy-sheet-only) :is(.quick-phone,#gy-x){display:none!important}';D.head.appendChild(c);
function seen(e){if(e.closest('#gy-ai-root,#gyai,#gy-tabbar,.quick-phone'))return false;var r=e.getBoundingClientRect(),k=getComputedStyle(e);return r.width>0&&r.height>0&&r.bottom>0&&r.top<innerHeight&&r.right>0&&r.left<innerWidth&&k.visibility!=='hidden'&&+k.opacity>0}
function chk(){var sh=D.getElementById('gy-sheet'),only=H.classList.contains('gy-hd')&&!!sh&&!(D.fullscreenElement||D.webkitFullscreenElement||H.classList.contains('pseudo-fs-lock'))&&!Array.prototype.some.call(D.querySelectorAll('.pseudo-fullscreen,.news-modal,#news-modal,.modal-box,.rules-box,dialog[open],[aria-modal="true"]:not(#gy-sheet)'),seen);H.classList.toggle('gy-sheet-only',only);var on=!!(D.fullscreenElement||D.webkitFullscreenElement||H.classList.contains('pseudo-fs-lock'))||Array.prototype.some.call(D.querySelectorAll('.pseudo-fullscreen,.news-modal,#news-modal,.modal-box,.rules-box,dialog[open],[aria-modal="true"]'),seen);H.classList.toggle('gy-hide-float',on)}
setInterval(chk,300);D.addEventListener('click',function(){setTimeout(chk,30)},true)})();

/* PWA fejléc: nincs logó, balra a felirat; bejelentkezett tagnak értesítő harang */
(function(){var D=document,c=D.createElement('style');c.textContent='html.gy-app nav .logo-badge{display:none!important}html.gy-app nav .logo{margin-right:auto!important;margin-left:0!important}';D.head.appendChild(c);
var bc=D.createElement('style');bc.textContent='#gy-bell{position:relative;width:40px;height:40px;margin:0 6px;padding:0;border:0;border-radius:50%;background:#ffffff2e;color:inherit;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;flex:none}#gy-bell svg{width:22px;height:22px}#gy-bell i{position:absolute;top:-3px;right:-3px;min-width:18px;height:18px;padding:0 4px;box-sizing:border-box;border-radius:99px;background:#e53935;color:#fff;font:800 11px/18px system-ui;text-align:center;font-style:normal;border:2px solid #fff}';D.head.appendChild(bc);
window.gyMkBell=function(){var b=D.getElementById('gy-bell');if(b)return b;var nav=D.querySelector('nav');if(!nav)return null;b=D.createElement('button');b.id='gy-bell';b.type='button';b.setAttribute('aria-label','Értesítések');b.innerHTML='<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a6 6 0 0 0-6 6v3.6L4.3 15a1 1 0 0 0 .9 1.5h13.6a1 1 0 0 0 .9-1.5L18 11.6V8a6 6 0 0 0-6-6zm0 20a3 3 0 0 0 2.8-2H9.2A3 3 0 0 0 12 22z"/></svg><i hidden></i>';b.onclick=function(){if(window.gyBellClick)window.gyBellClick()};nav.insertBefore(b,nav.firstElementChild);window.gyBellCount(+localStorage.getItem('gy_ncnt')||0);return b};
window.gyBellCount=function(n){try{localStorage.setItem('gy_ncnt',String(n));window.gyBadgeSync&&window.gyBadgeSync()}catch(e){}var b=D.getElementById('gy-bell');if(!b)return;var i=b.querySelector('i');i.hidden=!n;i.textContent=n>9?'9+':n};
try{if(localStorage.getItem('gy_member')==='1'&&D.documentElement.classList.contains('gy-app')){var go=function(){window.gyMkBell()};if(D.querySelector('nav'))go();else D.addEventListener('DOMContentLoaded',go);import('/huseg-notif.js').catch(function(){})}}catch(e){}})();

/* egységes app-fejléc minden oldalon (a Hűségpontok kivételével): zöld, lekerekített, benne a nyitvatartás-jelző */
(function(){var D=document,H=D.documentElement;
if(!H.classList.contains('gy-app')||H.classList.contains('gy-embedded')||/porgetes/i.test(location.pathname))return;
H.classList.add('gy-hd');
var N='html.gy-hd nav:not(.recipe-filters):not(.pwa-pill-nav):not(.rcrumbs)',T='env(safe-area-inset-top,0px)',c=D.createElement('style');
c.textContent=N+'{box-sizing:border-box!important;height:calc(108px + '+T+')!important;padding:'+T+' 16px 48px!important;background:#17523d!important;border:0!important;border-radius:0 0 24px 24px!important;box-shadow:0 6px 18px rgba(10,50,35,.18)!important}'+
N+' .logo{font-size:1.08rem!important;font-weight:800!important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0;flex:1 1 auto;color:#fff!important}'+
'html.gy-hd body{margin-top:48px!important}html.gy-hd:not(.gy-home) body{padding-bottom:calc(92px + env(safe-area-inset-bottom,0px))!important}'+
'@media(max-width:768px){html.gy-hd .nav-links{top:calc(108px + '+T+')!important;height:calc(100dvh - 108px - '+T+')!important}}'+
'html.gy-hd #gy-open[data-st]{display:flex!important;align-items:center;gap:6px;position:fixed;top:calc(62px + '+T+');bottom:auto;left:16px;height:32px;padding:0 14px;border:0;font-size:13px;box-shadow:none;background:#ffffff26!important;z-index:16001!important;-webkit-backdrop-filter:none;backdrop-filter:none}'+
'html.gy-hd #gy-open::before{content:"";width:8px;height:8px;border-radius:50%;background:#6ee7a0}html.gy-hd #gy-open[data-st=soon]::before{background:#ffc857}html.gy-hd #gy-open[data-st=closed]::before{background:#ff8a80}'+
'html.gy-hd #gy-open small{display:inline;margin:0;font-size:13px}html.gy-hd #gy-open small::before{content:"· "}html.gy-hd #gy-open::after{all:initial;content:"";width:6px;height:6px;margin:-3px 2px 0 4px;border:solid #fff;border-width:0 2px 2px 0;transform:rotate(45deg)}'+
'html.gy-hd.gy-app body .quick-phone.quick-phone.quick-phone{margin:0!important;position:fixed!important;top:calc(60px + '+T+')!important;right:16px!important;bottom:auto!important;left:auto!important;width:36px!important;height:36px!important;min-width:0!important;padding:0!important;background:none!important;box-shadow:none!important;animation:none!important;transform:none!important;z-index:16001!important}html.gy-hd .quick-phone::before,html.gy-hd .quick-phone::after{display:none!important}html.gy-hd body .quick-phone .quick-phone__button{width:36px!important;height:36px!important;min-width:0!important;padding:0!important;margin:0!important;background:#ffffff26!important;box-shadow:none!important;animation:none!important}html.gy-hd body .quick-phone .quick-phone__button::before,html.gy-hd body .quick-phone .quick-phone__button::after{display:none!important}html.gy-hd body .quick-phone .quick-phone__panel{top:46px!important;bottom:auto!important}html.gy-hd body .quick-phone__button svg{width:17px!important;height:17px!important;margin:-8px 0 0 -8px!important}html.gy-hd.gy-app:has(nav input[type=checkbox]:checked) body .quick-phone.quick-phone.quick-phone{display:inline-flex!important;opacity:1!important;visibility:visible!important;z-index:16002!important}'+
'html.gy-hd.gy-hide-float:not(.gy-sheet-only) #gy-open{z-index:0!important}'+
'html.gy-home #akciok-szekcio>h2.section-title{display:block!important;margin:4px 6px 8px!important;padding:0!important;text-align:left!important;font-size:1.15rem!important;font-weight:800;color:#17211c}html.gy-home #akciok-szekcio>h2.section-title::after{display:none!important}'+
'html.gy-home #view-index>.gy-ad-panel{border-radius:18px!important;overflow:hidden}';
D.head.appendChild(c);
var m=D.querySelector('meta[name="theme-color"]');if(m)m.content='#17523d';
setTimeout(function(){dispatchEvent(new Event('resize'))},400)})();

/* fejléc-finomítások: alsó sáv lejjebb, menü, beállítások, egybeolvadó nyitókép */
(function(){var D=document,H=D.documentElement;
if(!H.classList.contains('gy-app')||H.classList.contains('gy-embedded'))return;
var T='env(safe-area-inset-top,0px)',B='env(safe-area-inset-bottom,0px)',c=D.createElement('style');
c.textContent='html.gy-app #gy-tabbar{bottom:max(10px,calc('+B+' - 12px))}'+
'@media(max-width:768px){html.gy-hd nav .nav-links{justify-content:flex-start!important;overflow-y:auto!important;box-sizing:border-box!important;padding:10px 0 calc(100px + '+B+')!important}'+
'html.gy-hd nav .nav-links li{margin:2px 0!important;flex:none}html.gy-hd nav .nav-links li:not(.pwa-menu-li) a{padding:8px 0!important;font-size:1.05rem!important;line-height:1.3!important}'+
'html.gy-hd nav .nav-links li.pwa-settings-li{margin:0 0 8px!important}html.gy-hd nav .nav-links li.pwa-settings-li a{display:inline-flex!important;align-items:center;justify-content:center;gap:8px;width:auto!important;padding:8px 20px!important;border-radius:999px;background:#ffffff1f}}'+
'html.gy-hd .pw-wrap{top:calc(108px + '+T+')}html.gy-hd .pw-head{background:#f4f7f4;color:#17211c;border:0;padding:10px 16px}html.gy-hd .pw-back{background:#e3ece5;color:#17523d}html.gy-hd .pw-body{padding-bottom:calc(100px + '+B+')!important}'+
'html.gy-merge nav:not(.recipe-filters):not(.pwa-pill-nav):not(.rcrumbs){border-radius:0!important;box-shadow:none!important}'+
'html.gy-merge .gy-hero{background:linear-gradient(180deg,#17523d 0,#1f4d55 45%,#355a80 100%)!important;border-radius:0 0 28px 28px!important}';
D.head.appendChild(c);
function mark(){if(!H.classList.contains('gy-hd')||D.getElementById('view-index'))return;var h=D.querySelector('header.hero,body>header,#view-jatekok>header');if(h&&h.offsetHeight){h.classList.add('gy-hero');H.classList.add('gy-merge')}dispatchEvent(new Event('resize'))}
if(D.readyState==='loading')D.addEventListener('DOMContentLoaded',mark);else mark()})();

/* egységes beállítások, arányos menü, AI-ablak a fejléc és az alsó sáv között, értesítések fiók nélkül */
(function(){var D=document,W=window,H=D.documentElement;
if(!H.classList.contains('gy-app')||H.classList.contains('gy-embedded'))return;
var T='env(safe-area-inset-top,0px)',c=D.createElement('style'),P='html.gy-app body .pw-wrap';
c.textContent=P+'{top:0!important;z-index:97000!important;text-align:left;line-height:normal;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif!important}'+
P+' *{box-sizing:border-box}'+P+' .pw-head{background:#17523d!important;color:#fff!important;border:0!important;border-radius:0 0 24px 24px;padding:calc(14px + '+T+') 16px 14px!important}'+
P+' .pw-back{background:#ffffff2e!important;color:#fff!important}'+P+' .pw-title{color:#fff;font-size:1.1rem}'+P+' .pw-row{font-family:inherit!important;font-size:16px!important}'+P+' .pw-body{padding-bottom:var(--gy-bot,100px)!important}'+
'html.gy-app:has(.pw-wrap.on) body .quick-phone.quick-phone.quick-phone{display:none!important}'+
'@media(max-width:768px){html.gy-hd nav .nav-links{justify-content:space-evenly!important;padding:6px 0 var(--gy-bot,100px)!important}html.gy-hd nav .nav-links li,html.gy-hd nav .nav-links li.pwa-settings-li{margin:0!important;padding:0!important;border:0!important}'+
'html.gy-hd nav .nav-links li:not(.pwa-menu-li) a{padding:4px 0!important;font-size:clamp(.95rem,2.4vh,1.2rem)!important}}'+
'html.gy-app body #gyai{top:calc(var(--gy-top,108px) + 8px)!important;bottom:var(--gy-bot,92px)!important;height:auto!important;max-height:none!important;left:8px!important;right:8px!important;width:auto!important;max-width:520px;margin:0 auto}'+
'#gy-np{position:fixed;left:10px;right:10px;top:calc(var(--gy-top,70px) + 6px);z-index:98800;max-height:65vh;overflow:auto;padding:12px 16px;border-radius:24px;background:#eef1ef;color:#1d2420;box-shadow:0 16px 40px #0004;font:15px system-ui}'+
'#gy-np .s{background:#fff;border-radius:16px;padding:12px;margin-top:8px;white-space:pre-line}#gy-np .s b{display:block}';
D.head.appendChild(c);
/* billentyűzet az AI-ablakban: a háttér nem mozdul, az ablak a látható területhez igazodik */
var vv=W.visualViewport,kbY=null,k=D.createElement('style');
k.textContent='html.gy-app.gy-kbd body #gyai{top:calc(var(--gy-vt,0px) + '+T+' + 6px)!important;height:calc(var(--gy-vh,100vh) - '+T+' - 12px)!important;bottom:auto!important}html.gy-kbd #gy-tabbar{display:none!important}';
D.head.appendChild(k);
var base=0;function fit(){if(kbY===null||!vv)return;H.classList.toggle('gy-kbd',base-vv.height>150);H.style.setProperty('--gy-vt',vv.offsetTop+'px');H.style.setProperty('--gy-vh',vv.height+'px')}
function field(e){return e&&e.matches&&e.matches('#gyai input,#gyai textarea')}
D.addEventListener('focusin',function(e){if(!vv||!field(e.target)||kbY!==null)return;kbY=W.scrollY;base=Math.max(W.innerHeight,vv.height);var b=D.body.style;b.position='fixed';b.top=-kbY+'px';b.left='0';b.right='0';fit()});
D.addEventListener('focusout',function(){setTimeout(function(){if(kbY===null||field(D.activeElement))return;var y=kbY,b=D.body.style;kbY=null;b.position=b.top=b.left=b.right='';H.classList.remove('gy-kbd');W.scrollTo({top:y,behavior:'instant'})},250)});
if(vv){vv.addEventListener('resize',fit);vv.addEventListener('scroll',fit)}

/* az adminban megadott rendszerüzenetek az értesítések között */
function hash(x){return String(x.id)+'-'+(x.ver||1)}
W.gySysNotes=function(){var C=W.GY&&W.GY.content&&W.GY.content.app,d=new Date(),t=d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2);
return((C&&C.uzenetek)||[]).filter(function(m){return m&&m.on!==false&&m.id&&(m.title||m.text)&&!(m.from&&t<m.from)&&!(m.to&&t>m.to)}).map(function(m){return{id:'sys-'+hash(m),sys:true,title:m.title||'',text:m.text||'',link:m.btnHref||''}})};
function read(){try{return JSON.parse(localStorage.getItem('gy_nread')||'[]')}catch(e){return[]}}
function count(){W.gyBellCount&&W.gyBellCount(W.gySysNotes().filter(function(n){return read().indexOf(n.id)<0}).length)}
function toggle(){var p=D.getElementById('gy-np');if(p){p.remove();return}
p=D.createElement('div');p.id='gy-np';var h=D.createElement('h3');h.textContent='Értesítések';p.appendChild(h);var L=W.gySysNotes();
if(!L.length){var e=D.createElement('p');e.textContent='Nincs értesítés.';p.appendChild(e)}
L.forEach(function(n){var b=D.createElement('div');b.className='s';var t=D.createElement('b');t.textContent=n.title;b.appendChild(t);b.appendChild(D.createTextNode(n.text));
if(/^(\/|#|https:\/\/)/.test(n.link)){var a=D.createElement('a');a.href=n.link;a.textContent=' Megnyitás';b.appendChild(a)}p.appendChild(b)});
D.body.appendChild(p);try{localStorage.setItem('gy_nread',JSON.stringify(read().concat(L.map(function(n){return n.id})).slice(-200)))}catch(e){}count()}
D.addEventListener('pointerdown',function(e){var p=D.getElementById('gy-np');if(p&&!p.contains(e.target)&&!(e.target.closest&&e.target.closest('#gy-bell')))p.remove()},true);
W.gyGuestBell=function(){if(!W.gyMkBell||!W.gyMkBell())return;W.gyBellClick=toggle;count()};
function start(){var m;try{m=localStorage.getItem('gy_member')==='1'}catch(e){}if(!m)W.gyGuestBell();else import('/huseg-notif.js').catch(function(){W.gyGuestBell()})}
if(D.readyState==='complete')start();else W.addEventListener('load',start)})();

/* a menü Beállítások gombja tágasabb */
(function(){var c=document.createElement('style');c.textContent='@media(max-width:768px){html.gy-hd nav .nav-links li.pwa-settings-li a#pwa-settings-btn{padding:13px 34px!important;gap:10px}}';document.head.appendChild(c)})();

/* nyitott menünél a szürke háttér a fejléc lekerekített sarkai alatt is folytatódik */
(function(){var H=document.documentElement;if(!H.classList.contains('gy-app'))return;var c=document.createElement('style');
function g(col){return 'radial-gradient(circle at 100% 0,transparent 23.5px,'+col+' 24px) left bottom/24px 24px no-repeat,radial-gradient(circle at 0 0,transparent 23.5px,'+col+' 24px) right bottom/24px 24px no-repeat'}
var sel='html.gy-hd:not(.gy-merge)',n=' nav:has(input[type=checkbox]:checked)::before';
c.textContent='@media(max-width:768px){'+sel+n+'{content:""!important;position:absolute!important;display:block!important;left:0!important;right:0!important;top:auto!important;bottom:0!important;width:auto!important;height:24px!important;pointer-events:none;background:'+g('#1a1a1a')+'!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important}'+
sel+'.ios-pwa-glass'+n+'{background:'+g('rgba(15,15,17,.93)')+'!important}}';
document.head.appendChild(c)})();

/* Ugyanaz a felépítés, mint a Napi meglepetés oldalon (porgetes.html): teljes képernyős, álló doboz (#gy-pg), benne a fejléc,
   alatta a külön görgő tartalom (.gy-sc). Maga az oldal nem görög, ezért az iPhone nem tesz homályos/fehér sávot a fejléc fölé.
   A főoldalnak nincs mit görgetnie, ott csak a fejléc kerül a dobozba. */
(function(){var D=document,W=window,H=D.documentElement;
if(!H.classList.contains('gy-hd'))return;
function build(){
var B=D.body,nav=B.querySelector(':scope>nav:not(.recipe-filters):not(.pwa-pill-nav):not(.rcrumbs)');if(!nav||D.getElementById('gy-pg'))return;
var home=!!D.getElementById('view-index'),z=getComputedStyle(nav).zIndex,pg=D.createElement('div'),c=D.createElement('style');pg.id='gy-pg';
var P='html.gy-hd #gy-pg',F='html.gy-hd.pseudo-fs-lock #gy-pg';
c.textContent='@media screen{'+P+'{position:fixed;top:0;left:0;right:0;bottom:0;display:flex;flex-direction:column;pointer-events:none;z-index:'+(home?z:'auto')+'}'+
P+'>*{pointer-events:auto}'+
P+'>nav{position:relative!important;top:auto!important;left:auto!important;right:auto!important;flex:none;width:100%!important;transform:none!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important;transition:none!important}'+
(home?'':'html.gy-hd.gy-fix{height:100%;overflow:hidden}html.gy-hd.gy-fix body{height:100%;min-height:0!important;margin:0!important;padding:0!important;overflow:hidden}'+
P+'>.gy-sc{flex:1;min-height:0;overflow-x:hidden;overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;padding-bottom:calc(92px + env(safe-area-inset-bottom,0px))}'+
'html.gy-hd.gy-fix body[style*="overflow: hidden"] .gy-sc{overflow:hidden}'+
F+'{position:static;display:block;pointer-events:auto}'+F+'>.gy-sc{overflow:visible;padding:0}html.gy-hd.gy-fix.pseudo-fs-lock body{height:100%}')+'}';
D.head.appendChild(c);
if(home){B.insertBefore(pg,nav);pg.appendChild(nav);return}
/* a lebegő (fixed/absolute) elemek a görgő dobozon kívülre kerülnek, különben az iPhone levágja őket */
Array.prototype.slice.call(B.querySelectorAll('*')).forEach(function(e){if(e.parentNode!==B&&!nav.contains(e)&&getComputedStyle(e).position==='fixed')B.appendChild(e)});
var sc=D.createElement('div');sc.className='gy-sc';
var flow=Array.prototype.filter.call(B.children,function(e){return e!==nav&&!/^(SCRIPT|STYLE|LINK|NOSCRIPT|TEMPLATE|DIALOG)$/.test(e.tagName)&&!/fixed|absolute/.test(getComputedStyle(e).position)});
B.insertBefore(pg,B.firstChild);pg.appendChild(nav);pg.appendChild(sc);flow.forEach(function(e){sc.appendChild(e)});
H.classList.add('gy-fix');
/* a meglévő görgetős kódok (ugrás a lap tetejére, görgetésjelző) a tartalomdobozra vonatkozzanak */
function on(){return !H.classList.contains('pseudo-fs-lock')}
['scrollY','pageYOffset'].forEach(function(k){try{Object.defineProperty(W,k,{configurable:true,get:function(){return on()?sc.scrollTop:H.scrollTop}})}catch(e){}});
['scrollTo','scroll','scrollBy'].forEach(function(k){var old=W[k];W[k]=function(a,b){if(!on())return old.apply(W,arguments);sc[k](typeof a==='object'?a:{left:a,top:b})}});
sc.addEventListener('scroll',function(){W.dispatchEvent(new Event('scroll'))},{passive:true});
if(location.hash){var t=D.getElementById(location.hash.slice(1));if(t)t.scrollIntoView()}
dispatchEvent(new Event('resize'))}
if(D.readyState==='loading')D.addEventListener('DOMContentLoaded',build);else build()})();

/* a betöltő takarás levétele: a fenti átrendezések UTÁN (ezért áll a fájl végén) */
(function(){var D=document,H=D.documentElement;function ok(){requestAnimationFrame(function(){H.classList.remove('gy-boot')})}
if(D.readyState==='loading')D.addEventListener('DOMContentLoaded',ok);else ok()})();

/* a főoldalon belüli játék-nézetek (kvíz, napi kihívás, gyógynövény) fejléce egybeolvad a felső sávval, mint a többi oldalon */
(function(){var D=document,H=D.documentElement;if(!H.classList.contains('gy-app')||H.classList.contains('gy-embedded'))return;
var c=D.createElement('style'),P='html.gy-hd:not(.gy-home)';
c.textContent=P+':has(#view-index):has(.page-view.active header.top) nav:not(.recipe-filters):not(.pwa-pill-nav):not(.rcrumbs){border-radius:0!important;box-shadow:none!important}'+
P+' .page-view.active header.top{background:linear-gradient(180deg,#17523d 0,#1f4d55 45%,#355a80 100%)!important;border-radius:0 0 28px 28px!important}';
D.head.appendChild(c)})();
