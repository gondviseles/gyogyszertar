/* gy-content.js – a weboldal szerkeszthető tartalmának központi betöltője.
   A tartalmat az admin felület állítja elő: a content/site.js fájl (window.GY_CONTENT). Ez a fájl a SAJÁT tárhelyről töltődik be,
   ezért a látogató böngészője semmilyen külső szolgáltatóhoz (Firebase/Google) nem fordul – nincs IP-cím átadás, nincs hozzájárulás-igény.
   Ha a content/site.js hiányzik vagy hibás, minden a beégetett (alapértelmezett) értékekkel működik tovább.
   Itt NINCS személyes adat, jelszó, token vagy admin azonosító. */
(function () {
  'use strict';
  var W = window, D = document;
  /* Tiszta URL-ek: a régi „.html” végű címek (pl. a nyomtatott QR-kódok) továbbra is működnek, de a böngésző címsorából eltűnik a kiterjesztés
     (újratöltés nélkül). Kivétel: a KEEP_HTML listában lévő oldalak (ha valamelyik oldalnál a tiszta cím nem működne), ezek .html végűek maradnak. */
  var KEEP_HTML = {};
  var GY_PG = (function () { var sg = W.location.pathname.split('/').filter(Boolean); return ((sg.length > 1 && sg[0].toLowerCase() === 'receptek') ? 'receptek' : (W.location.pathname.split('/').pop() || 'index')).replace(/\.html$/i, '').toLowerCase(); })();   // a /receptek/<recept> aloldalak is „receptek”
  try {
    var p0 = W.location.pathname, p1 = p0.replace(/(^|\/)index\.html$/i, '$1');
    if (!KEEP_HTML[GY_PG]) p1 = p1.replace(/\.html$/i, '');
    if (p1 !== p0 && W.history && W.history.replaceState) W.history.replaceState(W.history.state, '', p1 + W.location.search + W.location.hash);
  } catch (e) {}
  /* Előnézet (csak az admin felületből): a ?gy_preview=1 címmel (vagy az admin előnézeti keretében, ahol az ablak neve „gy-preview-frame”)
     a közzétett tartalom helyett a még nem közzétett vázlat jelenik meg. A látogatók ezzel nem találkoznak, semmi nem kerül ki a szerverre.
     A vázlat két úton érkezik: (1) azonos eredetű admin: a böngésző localStorage-án át; (2) más eredetű admin (pl. az oldal saját domainen,
     az admin a github.io-n): postMessage-gel – csak a PREVIEW_ORIGINS listában szereplő admin-címről fogadunk vázlatot, és csak a szülő ablaktól.
     TEENDŐ: ide kell beírni az admin címének eredetét (protokoll + domain, útvonal nélkül), pl. 'https://felhasznalo.github.io'.
     Üres lista = az üzenetes csatorna ki van kapcsolva. Nem tartalmazhat jelszót, tokent vagy e-mail-címet. */
  var PREVIEW_ORIGINS = [];
  try {
    if (/[?&]gy_preview=1(&|$)/.test(location.search) || W.name === 'gy-preview-frame') {
      W.GY_PREVIEW = true;   // a statisztika és társai ne számoljanak
      var po = null;
      try { var sj = W.sessionStorage.getItem('gy_pv_content'); if (sj) po = JSON.parse(sj); } catch (e) {}
      if (!po) { try { var pj = W.localStorage.getItem('gy_preview_content'); if (pj) po = JSON.parse(pj); } catch (e) {} }
      var pvParent = (W.parent && W.parent !== W) ? W.parent : W.opener;
      if (po && typeof po === 'object') {
        W.GY_CONTENT = po;
        D.addEventListener('DOMContentLoaded', function () {
          var r = D.createElement('div'); r.textContent = 'ELŐNÉZET – nem közzétett vázlat';
          r.style.cssText = 'position:fixed;left:8px;bottom:8px;z-index:2147483000;background:#ffb300;color:#222;font:700 12px/1 system-ui,sans-serif;padding:6px 10px;border-radius:99px;box-shadow:0 2px 8px #0004;pointer-events:none';
          D.body.appendChild(r);
        });
      }
      if (pvParent && PREVIEW_ORIGINS.length) {
        W.name = 'gy-preview-frame';
        W.addEventListener('message', function (ev) {
          var d = ev.data;
          if (ev.source !== pvParent || PREVIEW_ORIGINS.indexOf(ev.origin) < 0 || !d || d.type !== 'gy-pv-content' || !d.content || typeof d.content !== 'object') return;
          var js; try { js = JSON.stringify(d.content); if (W.sessionStorage.getItem('gy_pv_content') === js) return; W.sessionStorage.setItem('gy_pv_content', js); } catch (e) { return; }
          W.location.reload();
        });
        if (!po) {   // még nincs vázlat: az oldal rejtve marad, amíg az admin el nem küldi (legfeljebb 6 másodpercig)
          D.documentElement.style.visibility = 'hidden';
          PREVIEW_ORIGINS.forEach(function (o) { try { pvParent.postMessage({ type: 'gy-pv-hello' }, o); } catch (e) {} });
          setTimeout(function () { D.documentElement.style.visibility = ''; }, 6000);
        }
      }
    }
  } catch (e) {}
  /* ---------- Főoldali saját panelek, kiegészítő blokkok, gombok és szövegbe illesztett ikonok (az admin „Menü és főoldal” lapjáról) ----------
     Blokktípusok: h = cím, p = szöveg, li = pontsor, btn = gomb (felirat x, hivatkozás h, szín c, új lap n). A szövegben a {ikon:név} jelölés a
     weboldal beágyazott ikon-készletéből (#ico-név) rak ki ikont – a szöveg elején, közben vagy végén. Minden tartalom szövegként kerül az oldalra. */
  var BTN_TONES = { zold: 1, kek: 1, sotetzold: 1, vilagoskek: 1, narancs: 1, piros: 1, grafit: 1, 'kontur-zold': 1, 'kontur-kek': 1, feher: 1 };
  var PAN_TONES = { feher: 1, zold: 1, kek: 1, szurke: 1 };
  var EXTRA_IDS = ['szolgaltatasok', 'szolg-bal', 'szolg-jobb', 'nyitvatartas', 'terkep-szekcio', 'kapcsolat'];   // szolg-bal / szolg-jobb: a szolgáltatások két doboza
  var CBCSS = '.gy-cpanel.gy-pt-zold{background:#f2f9f3}.gy-cpanel.gy-pt-kek{background:#eef3f8}.gy-cpanel.gy-pt-szurke{background:#f6f7f8}.gy-cpanel.gy-pt-feher{background:#fff}' +
    '.gy-cp-in{max-width:880px;margin:0 auto}.gy-extra{margin-top:26px}' +
    '.gy-extra-box{margin-top:10px;text-align:left}.gy-extra-box .gy-cb-h{font-size:1rem;margin:10px 0 4px}.gy-extra-box .gy-cb-p{font-size:.95rem;margin:4px 0;line-height:1.55}.gy-extra-box .gy-cb-ul{display:block;margin:6px 0}.gy-extra-box .gy-cb-row{justify-content:flex-start;margin:10px 0 2px}.gy-extra-box .gy-cb-btn{min-height:40px;padding:9px 16px;font-size:.92rem}' +
    '.gy-cb-h{font-size:1.3rem;font-weight:800;color:#16222d;margin:24px 0 8px}.gy-cb-p{color:#3b4a57;line-height:1.7;margin:8px 0;font-size:1.02rem}' +
    '.gy-cb-ul{list-style:none;margin:10px auto;padding:0;display:inline-block;text-align:left;max-width:100%}.gy-cb-ul li{display:flex;gap:10px;align-items:flex-start;padding:5px 0;color:#16222d;line-height:1.55}.gy-cb-ul li:before{content:"";flex:0 0 7px;height:7px;margin-top:.6em;border-radius:50%;background:#2E7D32}' +
    '.gy-ic{width:1.1em;height:1.1em;fill:currentColor;vertical-align:-.17em;flex:none;margin:0 .15em;animation:none}' +
    '.gy-cb-row{display:flex;flex-wrap:wrap;justify-content:center;gap:12px;margin:18px 0}' +
    '.gy-cb-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:46px;padding:12px 22px;border-radius:12px;border:2px solid transparent;font-weight:700;font-size:1rem;line-height:1.25;text-decoration:none;cursor:pointer;transition:transform .12s,filter .12s}' +
    '.gy-cb-btn:hover{filter:brightness(1.08);transform:translateY(-1px)}.gy-cb-btn:active{transform:scale(.97)}.gy-cb-btn:focus-visible{outline:3px solid #ffb300;outline-offset:2px}' +
    '.gy-tone-zold{background:#2E7D32;color:#fff}.gy-tone-kek{background:#2c4a66;color:#fff}.gy-tone-sotetzold{background:#1d5a34;color:#fff}.gy-tone-vilagoskek{background:#1565c0;color:#fff}' +
    '.gy-tone-narancs{background:#b45309;color:#fff}.gy-tone-piros{background:#c62828;color:#fff}.gy-tone-grafit{background:#4a5b69;color:#fff}' +
    '.gy-tone-kontur-zold{background:#fff;color:#1d5a34;border-color:#2E7D32}.gy-tone-kontur-kek{background:#fff;color:#2c4a66;border-color:#2c4a66}.gy-tone-feher{background:#fff;color:#1d5a34;border-color:#bfe3c2}';
  function ensureCbCss() { if (D.getElementById('gy-cb-css')) return; var st = D.createElement('style'); st.id = 'gy-cb-css'; st.textContent = CBCSS; D.head.appendChild(st); }
  function richNode(text) {
    var f = D.createDocumentFragment();
    String(text || '').split(/(\{ikon:[a-z0-9-]+\})/).forEach(function (part) {
      var m = /^\{ikon:([a-z0-9-]+)\}$/.exec(part);
      if (m) { if (D.getElementById('ico-' + m[1])) { var s = D.createElement('span'); s.innerHTML = '<svg class="gy-ic" aria-hidden="true" focusable="false"><use href="#ico-' + m[1] + '"></use></svg>'; f.appendChild(s.firstChild); } return; }
      part.split('\n').forEach(function (ln, k) { if (k) f.appendChild(D.createElement('br')); if (ln) f.appendChild(D.createTextNode(ln)); });
    });
    return f;
  }
  function buildBlocks(blocks, parent) {
    if (!Array.isArray(blocks)) return;
    var ul = null, row = null;
    blocks.slice(0, 60).forEach(function (b) {
      if (!b || typeof b !== 'object') return;
      var t = b.t, x = str(b.x, '', 600);
      if (t !== 'btn') row = null;
      if (t !== 'li') ul = null;
      if (t === 'h' || t === 'p') { if (!x) return; var e = D.createElement(t === 'h' ? 'h3' : 'p'); e.className = t === 'h' ? 'gy-cb-h' : 'gy-cb-p'; e.appendChild(richNode(x)); parent.appendChild(e); }
      else if (t === 'li') { if (!x) return; if (!ul) { ul = D.createElement('ul'); ul.className = 'gy-cb-ul'; parent.appendChild(ul); } var li = D.createElement('li'); li.appendChild(richNode(x)); ul.appendChild(li); }
      else if (t === 'btn') {
        var h = str(b.h, '', 400); if (!x || !h || !okHref(h)) return;
        if (!row) { row = D.createElement('div'); row.className = 'gy-cb-row'; parent.appendChild(row); }
        var a = D.createElement('a'); a.className = 'gy-cb-btn gy-tone-' + (BTN_TONES[b.c] ? b.c : 'zold'); a.setAttribute('href', h);
        if (b.n) { a.target = '_blank'; a.rel = 'noopener'; }
        a.appendChild(richNode(x)); row.appendChild(a);
      }
    });
  }
  function buildCustomPanel(p) {
    var sec = D.createElement('section'); sec.id = p.id; sec.className = 'gy-cpanel gy-pt-' + (PAN_TONES[p.tone] ? p.tone : 'feher');
    var t = str(p.title, '', 100); if (t) { var h2 = D.createElement('h2'); h2.className = 'section-title'; h2.appendChild(richNode(t)); sec.appendChild(h2); }
    var box = D.createElement('div'); box.className = 'gy-cp-in'; buildBlocks(p.blocks, box); sec.appendChild(box); return sec;
  }
  var C = (W.GY_CONTENT && typeof W.GY_CONTENT === 'object') ? W.GY_CONTENT : {};

  /* ---------- alapértelmezések (ugyanazok, amik korábban a kódban voltak) ---------- */
  var DEF = {
    contact: {
      phone: '+36 76 591 020',
      email: 'gyogyszertar76@gmail.com',
      address: '6077 Orgovány, Kossuth Lajos utca 65.',
      facebook: 'https://www.facebook.com/gondviselesgyogyszertar/',
      instagram: 'https://www.instagram.com/gondviseles_gyogyszertar/'
    },
    hours: [
      { d: 0, s: [] },
      { d: 1, s: ['08:00-13:00', '13:30-16:30'] },
      { d: 2, s: ['08:00-13:00', '13:30-16:30'] },
      { d: 3, s: ['08:00-13:00', '13:30-16:30'] },
      { d: 4, s: ['08:00-13:00', '13:30-16:30'] },
      { d: 5, s: ['08:00-13:00', '13:30-16:30'] },
      { d: 6, s: [] }
    ]
  };
  var DAYS = ['Vasárnap', 'Hétfő', 'Kedd', 'Szerda', 'Csütörtök', 'Péntek', 'Szombat'];

  function str(v, d, max) { return (typeof v === 'string' && v.trim()) ? v.trim().slice(0, max || 300) : d; }
  function cleanUrl(v, d) { v = str(v, d, 300); return /^https:\/\//i.test(v) ? v : d; }
  function cleanEmail(v, d) { v = str(v, d, 120); return /^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']+$/.test(v) ? v : d; }

  var contact = {
    phone: str(C.contact && C.contact.phone, DEF.contact.phone, 40),
    email: cleanEmail(C.contact && C.contact.email, DEF.contact.email),
    address: str(C.contact && C.contact.address, DEF.contact.address, 160),
    facebook: cleanUrl(C.contact && C.contact.facebook, DEF.contact.facebook),
    instagram: cleanUrl(C.contact && C.contact.instagram, DEF.contact.instagram)
  };
  function digits(p) { return '+' + String(p).replace(/[^\d]/g, ''); }
  function shortAddr(a) { return String(a).replace(/\butca\b/i, 'u.'); }
  contact.phoneHref = digits(contact.phone);
  contact.addressShort = shortAddr(contact.address);
  var defC = JSON.parse(JSON.stringify(DEF.contact));
  defC.phoneHref = digits(defC.phone);
  defC.addressShort = shortAddr(defC.address);

  /* ---------- nyitvatartás ---------- */
  function toMin(t) { var m = /^(\d{1,2}):(\d{2})$/.exec(t); return m ? (+m[1]) * 60 + (+m[2]) : null; }
  function parseHours(src) {
    var out = [[], [], [], [], [], [], []];
    if (!Array.isArray(src) || src.length < 7) src = DEF.hours;
    src.forEach(function (row) {
      if (!row || typeof row.d !== 'number' || row.d < 0 || row.d > 6) return;
      (Array.isArray(row.s) ? row.s : []).forEach(function (sl) {
        var p = String(sl).split('-'), a = toMin(p[0]), b = toMin(p[1]);
        if (a !== null && b !== null && b > a) out[row.d].push([a, b, p[0].trim().replace(/^(\d):/, '0$1:'), p[1].trim().replace(/^(\d):/, '0$1:')]);
      });
      out[row.d].sort(function (x, y) { return x[0] - y[0]; });
    });
    return out;
  }
  var hours = parseHours(C.hours);

  var MON = ['jan.', 'febr.', 'márc.', 'ápr.', 'máj.', 'jún.', 'júl.', 'aug.', 'szept.', 'okt.', 'nov.', 'dec.'];

  /* ---------- rendkívüli nyitvatartás (felülírja az állandót a megadott napon / napokon) ---------- */
  function fixT(t) { return String(t).trim().replace(/^(\d):/, '0$1:'); }
  var EXC = (Array.isArray(C.rendkivuli) ? C.rendkivuli : []).map(function (x) {
    if (!x || !/^\d{4}-\d{2}-\d{2}$/.test(x.from || '')) return null;
    var to = (/^\d{4}-\d{2}-\d{2}$/.test(x.to || '') && x.to >= x.from) ? x.to : x.from;
    var mode = (x.mode === 'zarva' || x.mode === 'egesz' || x.mode === 'ido') ? x.mode : null; if (!mode) return null;
    var slots = [];
    if (mode === 'egesz') slots = [[0, 1440, '00:00', '24:00']];
    if (mode === 'ido') (Array.isArray(x.slots) ? x.slots : []).forEach(function (sl) { var p = String(sl).split('-'), a = toMin(p[0]), b = toMin(p[1]); if (a !== null && b !== null && b > a) slots.push([a, b, fixT(p[0]), fixT(p[1])]); });
    if (mode === 'ido' && !slots.length) return null;
    slots.sort(function (p, q) { return p[0] - q[0]; });
    return { from: x.from, to: to, mode: mode, slots: slots, note: str(x.note, '', 200) };
  }).filter(Boolean);
  function ymdOff(n) { var d = new Date(); d.setDate(d.getDate() + n); var m = d.getMonth() + 1, dd = d.getDate(); return d.getFullYear() + '-' + (m < 10 ? '0' : '') + m + '-' + (dd < 10 ? '0' : '') + dd; }
  function excFor(n) { var s = ymdOff(n); for (var i = 0; i < EXC.length; i++) if (EXC[i].from <= s && s <= EXC[i].to) return EXC[i]; return null; }
  function effSlots(n) { var e = excFor(n); return e ? e.slots : hours[(now().day + n) % 7]; }
  function excText(e) { return e.mode === 'zarva' ? 'egész nap zárva' : (e.mode === 'egesz' ? 'egész nap nyitva' : e.slots.map(function (s) { return s[2] + ' - ' + s[3]; }).join(' | ')); }
  function fmtDay(s) { return MON[+s.slice(5, 7) - 1] + ' ' + (+s.slice(8, 10)) + '.'; }
  function fmtRange(e) { return e.to === e.from ? fmtDay(e.from) : fmtDay(e.from) + ' – ' + fmtDay(e.to); }

  function now() { var n = new Date(); return { day: n.getDay(), mins: n.getHours() * 60 + n.getMinutes() }; }
  function isOpen(t) {
    t = t || now();
    return effSlots(0).some(function (s) { return t.mins >= s[0] && t.mins < s[1]; });
  }
  /* A legközelebbi nyitás: {today:true, time:'13:30'} vagy {today:false, name:'Hétfő', time:'08:00'} vagy null */
  function dateAfter(n) { var d = new Date(); d.setDate(d.getDate() + n); return MON[d.getMonth()] + ' ' + d.getDate() + '.'; }
  function nextOpen(t) {
    t = t || now();
    var later = effSlots(0).filter(function (s) { return s[0] > t.mins; })[0];
    if (later) return { today: true, time: later[2], date: dateAfter(0), exc: !!excFor(0) };
    for (var i = 1; i <= 21; i++) { var sl = effSlots(i); if (sl.length) return { today: false, name: DAYS[(t.day + i) % 7], time: sl[0][2], date: dateAfter(i), exc: !!excFor(i) }; }
    return null;
  }
  function nextText(n) { return !n ? '' : (n.today ? 'ma, ' : n.name + ', ') + n.date + ' ' + n.time + (n.exc ? ' (rendkívüli nyitvatartás)' : ''); }
  function closingSoon(t) {          // zárás előtt legfeljebb 30 perccel: {end:'16:30', slot:[…]}
    t = t || now(); var s = effSlots(0).filter(function (x) { return t.mins >= x[0] && t.mins < x[1] && x[1] < 1440 && x[1] - t.mins <= 30; })[0];
    return s ? { end: s[3], slot: s } : null;
  }
  function hoursHtml(d, slot) { return hours[d].map(function (s) { return s[2] + ' - ' + (s === slot ? '<b style="color:#e68a00">' + s[3] + '</b>' : s[3]); }).join(' | '); }
  function hoursText(d) {
    return hours[d].length ? hours[d].map(function (s) { return s[2] + ' - ' + s[3]; }).join(' | ') : 'ZÁRVA';
  }
  function hoursCompact() {         // pl. ["Hétfő-Péntek: 8:00-13:00, 13:30-16:30"]
    var order = [1, 2, 3, 4, 5, 6, 0], nm = { 1: 'Hétfő', 2: 'Kedd', 3: 'Szerda', 4: 'Csütörtök', 5: 'Péntek', 6: 'Szombat', 0: 'Vasárnap' };
    function tx(d) { return hours[d].map(function (s) { return s[2].replace(/^0/, '') + '-' + s[3].replace(/^0/, ''); }).join(', '); }
    var out = [], i = 0, j;
    while (i < order.length) { var d = order[i]; if (!hours[d].length) { i++; continue; }
      j = i; while (j + 1 < order.length && hours[order[j + 1]].length && tx(order[j + 1]) === tx(d)) j++;
      out.push((j > i ? nm[d] + '-' + nm[order[j]] : nm[d]) + ': ' + tx(d)); i = j + 1; }
    return out;
  }
  function summary() {            // pl. "H-P 08:00-16:30" a meta leíráshoz
    var open = [1, 2, 3, 4, 5, 6, 0].filter(function (d) { return hours[d].length; });
    if (!open.length) return '';
    var first = hours[open[0]], last = hours[open[0]][hours[open[0]].length - 1];
    var names = { 1: 'H', 2: 'K', 3: 'Sze', 4: 'Cs', 5: 'P', 6: 'Szo', 0: 'V' };
    var a = names[open[0]], b = names[open[open.length - 1]];
    return (open.length > 1 ? a + '-' + b : a) + ' ' + first[0][2] + '-' + last[3];
  }

  function clampSize(v) { var n = parseInt(v, 10); return (n >= 10 && n <= 100) ? n : 100; }

  /* ---------- HTML védelem ---------- */
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  var OK_TAGS = { P: 1, H2: 1, H3: 1, H4: 1, STRONG: 1, B: 1, EM: 1, I: 1, U: 1, A: 1, UL: 1, OL: 1, LI: 1, BR: 1, TABLE: 1, THEAD: 1, TBODY: 1, TR: 1, TH: 1, TD: 1, CODE: 1, SPAN: 1, DIV: 1, BLOCKQUOTE: 1, HR: 1, SMALL: 1 };
  var DROP = { SCRIPT: 1, STYLE: 1, IFRAME: 1, OBJECT: 1, EMBED: 1, SVG: 1, MATH: 1, FORM: 1, INPUT: 1, BUTTON: 1, TEXTAREA: 1, SELECT: 1, LINK: 1, META: 1, NOSCRIPT: 1, TEMPLATE: 1, IMG: 1 };
  function okHref(h) { return /^(https?:\/\/|mailto:|tel:|#|[A-Za-z0-9_\-.\/]+\.html(#[A-Za-z0-9_\-]*)?$|\/(?!\/)[A-Za-z0-9_\-\/]*(\?[A-Za-z0-9_=&%.\-]*)?(#[A-Za-z0-9_\-]*)?$)/i.test(h) && !/^\s*(javascript|data|vbscript):/i.test(h); }
  function sanitize(html) {
    var doc = new DOMParser().parseFromString('<body>' + String(html || '') + '</body>', 'text/html');
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (ch) {
        if (ch.nodeType === 3) return;
        if (ch.nodeType !== 1) { node.removeChild(ch); return; }
        var tag = ch.tagName;
        if (DROP[tag]) { node.removeChild(ch); return; }
        walk(ch);
        if (!OK_TAGS[tag]) {                      // ismeretlen elem: csak a szövege marad
          while (ch.firstChild) node.insertBefore(ch.firstChild, ch);
          node.removeChild(ch); return;
        }
        Array.prototype.slice.call(ch.attributes).forEach(function (a) {
          var n = a.name.toLowerCase(), v = a.value;
          var keep = false;
          if (tag === 'A' && n === 'href' && okHref(v.trim())) keep = true;
          else if (tag === 'A' && n === 'target' && v === '_blank') keep = true;
          else if ((tag === 'H2' || tag === 'H3' || tag === 'H4') && n === 'id' && /^[a-z0-9_\-]{1,40}$/i.test(v)) keep = true;
          else if (tag === 'DIV' && n === 'class' && v === 'gy-note') keep = true;
          else if ((tag === 'TD' || tag === 'TH') && (n === 'colspan' || n === 'rowspan') && /^\d{1,2}$/.test(v)) keep = true;
          if (!keep) ch.removeAttribute(a.name);
        });
        if (tag === 'A' && ch.getAttribute('target') === '_blank') ch.setAttribute('rel', 'noopener');
      });
    })(doc.body);
    return doc.body.innerHTML;
  }

  /* ---------- tokenek a jogi szövegekben ---------- */
  function fillTokens(html, dateText) {
    return String(html || '')
      .replace(/\{\{\s*telhref\s*\}\}/g, contact.phoneHref)
      .replace(/\{\{\s*tel\s*\}\}/g, esc(contact.phone))
      .replace(/\{\{\s*email\s*\}\}/g, esc(contact.email))
      .replace(/\{\{\s*cim\s*\}\}/g, esc(contact.address))
      .replace(/\{\{\s*datum\s*\}\}/g, esc(dateText || ''));
  }

  /* ---------- elemek frissítése az oldalon ---------- */
  function replaceTexts(root) {
    var pairs = [];
    [['phone'], ['email'], ['address'], ['addressShort']].forEach(function (k) {
      if (defC[k[0]] !== contact[k[0]]) pairs.push([defC[k[0]], contact[k[0]]]);
    });
    if (pairs.length) {
      var w = D.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), n, list = [];
      while ((n = w.nextNode())) {
        var p = n.parentNode && n.parentNode.nodeName;
        if (p === 'SCRIPT' || p === 'STYLE' || p === 'TEXTAREA') continue;
        list.push(n);
      }
      list.forEach(function (t) {
        var v = t.nodeValue, o = v;
        pairs.forEach(function (pr) { if (v.indexOf(pr[0]) !== -1) v = v.split(pr[0]).join(pr[1]); });
        if (v !== o) t.nodeValue = v;
      });
    }
    root.querySelectorAll('a[href]').forEach(function (a) {
      var h = a.getAttribute('href');
      if (h === 'tel:' + defC.phoneHref) a.setAttribute('href', 'tel:' + contact.phoneHref);
      else if (h === 'mailto:' + defC.email) a.setAttribute('href', 'mailto:' + contact.email);
      else if (h === defC.facebook) a.setAttribute('href', contact.facebook);
      else if (h === defC.instagram) a.setAttribute('href', contact.instagram);
    });
  }

  function refreshRows() {
    var t = now(), soon = closingSoon(t);
    D.querySelectorAll('.day-row').forEach(function (row) {
      var d = +row.getAttribute('data-day'); if (!(d >= 0 && d <= 6)) return;
      var n = (d - t.day + 7) % 7, e = excFor(n), sp = row.querySelectorAll('span')[1]; if (!sp) return;
      row.classList.toggle('today', n === 0);
      if (e) { sp.innerHTML = '<b>' + esc(excText(e)) + '</b> <small>(rendkívüli, ' + esc(dateAfter(n)) + ')</small>'; row.style.background = '#f6e9fa'; row.style.color = '#7b1fa2'; row.style.borderRadius = '8px'; }
      else if (n === 0 && soon) { sp.innerHTML = hoursHtml(d, soon.slot); row.style.background = '#fff3e0'; row.style.color = ''; }
      else { sp.textContent = hoursText(d); row.style.background = ''; row.style.color = hours[d].length ? '' : '#d32f2f'; }
    });
    var tbl = D.getElementById('nyitvatartas-tabla'); if (!tbl) return;
    var host = D.getElementById('gy-rk'), seen = [], html = '';
    for (var n2 = 0; n2 <= 30; n2++) { var e2 = excFor(n2); if (e2 && seen.indexOf(e2) < 0) { seen.push(e2); html += '<div style="margin-top:4px"><b>' + esc(fmtRange(e2)) + '</b>: ' + esc(excText(e2)) + (e2.note ? ' – ' + esc(e2.note) : '') + '</div>'; } }
    if (!host) { host = D.createElement('div'); host.id = 'gy-rk'; tbl.parentNode.insertBefore(host, tbl.nextSibling); }
    host.className = 'rk-box'; host.style.display = html ? '' : 'none';
    host.innerHTML = html ? '<b>Rendkívüli nyitvatartás</b>' + html : '';
  }
  function renderHoursTable() {
    var tbl = D.getElementById('nyitvatartas-tabla');
    if (!tbl) return;
    refreshRows();
    var meta = D.querySelector('meta[name="description"]');
    if (meta && /Nyitvatartás: [^.]*\./.test(meta.content) && summary()) {
      meta.content = meta.content.replace(/Nyitvatartás: [^.]*\.(?=\s*$|")/, 'Nyitvatartás: ' + summary() + '.');
    }
  }

  function updateStatus() {              // főoldali kártya: JELENLEG NYITVA / HAMAROSAN ZÁRUNK / ZÁRVA / RENDKÍVÜLI NYITVATARTÁS
    var dot = D.getElementById('status-dot'), text = D.getElementById('status-text'), next = D.getElementById('next-open-text');
    if (!dot || !text || !next) return;
    var t = now(), soon = closingSoon(t), e0 = excFor(0);
    var cur = effSlots(0).filter(function (s) { return t.mins >= s[0] && t.mins < s[1]; })[0], nn = nextOpen(t);
    dot.dataset.st = cur ? (soon ? 'soon' : 'open') : 'closed';
    dot.dataset.l2 = cur ? 'Eddig: ' + cur[3] : (nn ? 'Nyitás: ' + (nn.today ? '' : nn.name + ' ') + nn.time : '');
    refreshRows();
    if (e0) {
      var op = isOpen(t), n1 = nextOpen(t);
      dot.className = 'dot dot-exc'; text.innerText = 'RENDKÍVÜLI NYITVATARTÁS'; text.style.color = '#9c27b0';
      next.innerHTML = 'Ma: <b style="color:#9c27b0">' + esc(excText(e0)) + '</b>' + (e0.note ? ' · ' + esc(e0.note) : '') + ' · ' + (op ? (soon ? 'Hamarosan zárunk (zárás: <b>' + esc(soon.end) + '</b>)' : 'Jelenleg nyitva') : 'Jelenleg zárva' + (n1 ? ' · Következő nyitás: ' + esc(nextText(n1)) : ''));
    } else if (soon) {
      var n0 = nextOpen({ day: t.day, mins: soon.slot[1] });
      dot.className = 'dot dot-soon'; text.innerText = 'HAMAROSAN ZÁRUNK'; text.style.color = '#e68a00';
      next.innerHTML = 'Zárás: <b style="color:#e68a00">' + esc(soon.end) + '</b>' + (n0 ? ' · Következő nyitás: ' + esc(nextText(n0)) : '');
    } else if (isOpen(t)) {
      dot.className = 'dot dot-open'; text.innerText = 'JELENLEG NYITVA'; text.style.color = '#2e7d32'; next.innerText = 'Várjuk szeretettel!';
    } else {
      dot.className = 'dot dot-closed'; text.innerText = 'JELENLEG ZÁRVA'; text.style.color = '#c62828';
      var n = nextOpen(t); next.innerText = n ? 'Legközelebbi nyitás: ' + nextText(n) : '';
    }
  }

  function updatePhone() {               // a lebegő telefonpanel (minden oldalon)
    var st = D.getElementById('qp-status'), sub = D.getElementById('qp-sub'), call = D.getElementById('qp-call');
    if (!st || !sub || !call) return;
    var soon = closingSoon(), e0 = excFor(0), op = isOpen();
    function enable(on) {
      if (on) { call.classList.remove('is-disabled'); call.setAttribute('href', 'tel:' + contact.phoneHref); call.removeAttribute('aria-disabled'); call.removeAttribute('tabindex'); }
      else { call.classList.add('is-disabled'); call.removeAttribute('href'); call.setAttribute('aria-disabled', 'true'); call.setAttribute('tabindex', '-1'); }
    }
    if (e0) {
      var n1 = nextOpen();
      enable(op); st.className = 'qp-status'; st.innerHTML = 'Rendkívüli <span class="qp-exc">nyitvatartás</span>';
      sub.className = 'qp-sub is-shown is-exc';
      sub.innerHTML = 'Ma: <b>' + esc(excText(e0)) + '</b>' + (e0.note ? ' · ' + esc(e0.note) : '') + ' · ' + (op ? (soon ? 'Hamarosan zárunk (zárás: <b>' + esc(soon.end) + '</b>)' : 'Jelenleg nyitva') : 'Jelenleg zárva' + (n1 ? ' · Következő nyitás: ' + esc(nextText(n1)) : ''));
    } else if (soon || op) {
      enable(true);
      if (soon) {
        var n0 = nextOpen({ day: now().day, mins: soon.slot[1] });
        st.className = 'qp-status'; st.innerHTML = 'Hamarosan <span class="qp-soon">ZÁRUNK!</span>';
        sub.className = 'qp-sub is-shown is-soon'; sub.innerHTML = 'Zárás: <b>' + esc(soon.end) + '</b>' + (n0 ? ' · Következő nyitás: ' + esc(nextText(n0)) : '');
      } else { st.className = 'qp-status'; st.innerHTML = 'Jelenleg <span class="qp-open">NYITVA!</span>'; sub.className = 'qp-sub'; sub.textContent = ''; }
    } else {
      var n = nextOpen(), txt = nextText(n);
      enable(false); st.className = 'qp-status is-closed'; st.innerHTML = 'Jelenleg <span class="qp-closed">ZÁRVA!</span>';
      sub.className = 'qp-sub is-shown'; sub.innerHTML = 'Kérjük nyitvatartási időben telefonáljon!' + (txt ? '<br><span style="color:#6b7a88;font-weight:600">Legközelebbi nyitás: ' + esc(txt) + '</span>' : '');
    }
  }

  var _up0 = updatePhone; updatePhone = function () { _up0(); try { aiPhoneSync(); } catch (e) {} };

  /* ---------- jogi oldalak (impresszum, adatkezelés) ---------- */
  var LEGAL_CSS = '#gy-legal h2{margin:26px 0 14px}#gy-legal h2:first-child{margin-top:0}' +
    '#gy-legal[data-legal="adatkezeles"] h2{margin:28px 0 12px;border-bottom:2px solid #edf1f4;padding-bottom:8px}' +
    '#gy-legal a{color:#00824b;font-weight:700}#gy-legal ul,#gy-legal ol{margin:8px 0 8px 22px}' +
    '#gy-legal table{width:100%;border-collapse:collapse;font-size:.9rem;margin:8px 0 12px}' +
    '#gy-legal th,#gy-legal td{text-align:left;padding:8px;border:1px solid #e5eaee;vertical-align:top}#gy-legal th{background:#f4f6f8}' +
    '#gy-legal .gy-note{margin:14px 0;padding:14px 16px;border:1px solid #f1c0b8;background:#fdf2f0;border-radius:12px;color:#7a1f14}' +
    '#gy-legal .gy-date{margin-top:20px;font-size:.82rem;color:#888}';
  function renderLegal() {
    var el = D.getElementById('gy-legal');
    if (!el) return;
    var key = el.getAttribute('data-legal'), blk = C[key];
    if (!blk || typeof blk.html !== 'string' || blk.html.length < 50) return;     // nincs szerkesztett változat: a beégetett szöveg marad
    var st = D.createElement('style'); st.textContent = LEGAL_CSS; D.head.appendChild(st);
    el.innerHTML = sanitize(fillTokens(blk.html, blk.date));
    if (blk.date) {
      var p = D.createElement('p'); p.className = 'gy-date';
      p.textContent = (key === 'impresszum' ? 'Utoljára frissítve: ' : 'Hatályos: ') + blk.date + (key === 'impresszum' ? '' : '-tól.');
      el.appendChild(p);
    }
  }
  D.addEventListener('click', function (e) {                 // a „#sutibeallitasok” hivatkozás megnyitja a sütibeállításokat
    var a = e.target && e.target.closest && e.target.closest('a[href="#sutibeallitasok"]');
    if (a && typeof W.openCookieSettings === 'function') { e.preventDefault(); W.openCookieSettings(); }
  });

  /* ---------- receptek ---------- */
  function cleanRecipe(r) {
    function s(v) { return esc(typeof v === 'string' ? v : ''); }
    function a(v) { return (Array.isArray(v) ? v : []).filter(function (x) { return typeof x === 'string' && x.trim(); }).map(esc); }
    var cs = a(r.cats).slice(0, 12); if (!cs.length) cs = [s(r.cat) || 'Egyéb'];
    var ph = (Array.isArray(r.photos) ? r.photos : []).filter(function (p) { return p && okRecPhoto(p.src); }).slice(0, 12)
      .map(function (p) { return { src: esc(p.src), cap: s(p.cap).slice(0, 200) }; });
    return { name: s(r.name), cat: cs[0], cats: cs, photos: ph, desc: s(r.desc), serv: s(r.serv), prep: s(r.prep), cook: s(r.cook), oven: s(r.oven),
             ingredients: a(r.ingredients), steps: a(r.steps), tip: s(r.tip), allergens: s(r.allergens) };
  }
  /* recept-fényképek: csak a saját kepek/receptek/ mappából; az admin előnézetében (még közzé nem tett kép) JPEG adat-URL is lehet */
  function okRecPhoto(p) {
    if (typeof p !== 'string') return false;
    if (/^kepek\/receptek\/[A-Za-z0-9_\-.]+\.(jpe?g|png|webp)$/i.test(p) && p.indexOf('..') < 0) return true;
    return !!W.GY_PREVIEW && /^data:image\/jpeg;base64,[A-Za-z0-9+\/=]+$/.test(p);
  }
  function recipeCats() {         // null = nincs szerkesztett kategórialista: az oldal az első előfordulás szerinti sorrendet használja
    if (!Array.isArray(C.receptek) || !Array.isArray(C.receptekKat)) return null;
    var map = [], n = 0, out = [];
    C.receptek.forEach(function (r) { map.push(r && typeof r.name === 'string' && r.name.trim() ? n++ : -1); });
    C.receptekKat.forEach(function (k) {
      if (!k || typeof k.name !== 'string' || !k.name.trim() || !Array.isArray(k.idx)) return;
      var idx = []; k.idx.forEach(function (j) { if (typeof j === 'number' && j >= 0 && j < map.length && map[j] >= 0 && idx.indexOf(map[j]) < 0) idx.push(map[j]); });
      if (idx.length) out.push({ name: esc(k.name.trim().slice(0, 40)), idx: idx });
    });
    return out.length ? out : null;
  }
  function recipes() {            // null = nincs szerkesztett lista, marad a beégetett
    if (!Array.isArray(C.receptek)) return null;
    return C.receptek.filter(function (r) { return r && typeof r.name === 'string' && r.name.trim(); }).map(cleanRecipe);
  }

  /* ---------- blog ---------- */
  function renderBlog() {
    var host = D.getElementById('gy-blog-posts');
    if (!host || !Array.isArray(C.blog) || !C.blog.length) return;
    var posts = C.blog.filter(function (p) { return p && typeof p.title === 'string' && p.title.trim(); })
      .sort(function (a, b) { return String(b.date || '').localeCompare(String(a.date || '')); });
    if (!posts.length) return;
    var ph = D.getElementById('gy-blog-placeholder'); if (ph) ph.style.display = 'none';
    host.innerHTML = '';
    posts.forEach(function (p) {
      var card = D.createElement('div'); card.className = 'card'; card.style.cssText = 'text-align:left;line-height:1.7;margin-top:16px';
      var h = '<h2 style="margin-bottom:6px">' + esc(p.title) + '</h2>';
      if (p.date) h += '<p style="color:#888;font-size:.85rem;margin-bottom:10px">' + esc(String(p.date).slice(0, 10).replace(/-/g, '. ') + '.') + '</p>';
      if (typeof p.image === 'string' && /^[A-Za-z0-9_\-.\/]+$/.test(p.image)) h += '<img src="' + esc(p.image) + (C.rev ? '?v=' + esc(C.rev) : '') + '" alt="' + esc(p.imageAlt || '') + '" style="max-width:100%;' + (clampSize(p.imageSize) < 100 ? 'width:' + clampSize(p.imageSize) + '%;' : '') + 'height:auto;border-radius:12px;margin:6px 0 12px;display:block" loading="lazy">';
      h += '<div class="gy-post-body">' + sanitize(p.body) + '</div>';
      card.innerHTML = h;
      host.appendChild(card);
    });
  }


  /* ---------- hírek (főoldali hírablak) ---------- */
  var MONTHS = ['január', 'február', 'március', 'április', 'május', 'június', 'július', 'augusztus', 'szeptember', 'október', 'november', 'december'];
  function huDate(s) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s || '')); return m ? m[1] + '. ' + MONTHS[+m[2] - 1] + ' ' + m[3] + '.' : ''; }
  function fbEmbedHtml(u) {   // Facebook-poszt beágyazása a kép helyén (csak facebook.com / fb.watch; a külső tartalmak engedélyezése után tölt be)
    if (typeof u !== 'string' || !/^https:\/\/(www\.|m\.|web\.)?(facebook\.com|fb\.watch)\/[^\s"'<>]{3,400}$/.test(u)) return '';
    var vid = /\/(videos|reel|watch)\b|fb\.watch/.test(u), src = 'https://www.facebook.com/plugins/' + (vid ? 'video' : 'post') + '.php?href=' + encodeURIComponent(u) + '&show_text=true&width=500';
    return '<div class="ext-embed news-fb" style="text-align:center;padding:12px 8px"><div class="ext-placeholder" style="background:#f3f6f4;border-radius:12px;padding:18px;color:#334155"><p style="margin:0 0 10px">A Facebook-bejegyzés megjelenítéséhez engedélyezze a külső tartalmakat.</p><button type="button" class="print-btn" onclick="window.enableExternalContent&amp;&amp;window.enableExternalContent()">Külső tartalmak engedélyezése</button> <a href="' + esc(u) + '" target="_blank" rel="noopener" style="margin-left:8px">Megnyitás a Facebookon</a></div><iframe class="ext-iframe" data-src="' + esc(src) + '" title="Facebook-bejegyzés" style="display:none;border:0;width:100%;max-width:500px;height:' + (vid ? '320' : '600') + 'px" scrolling="no" loading="lazy" allowfullscreen="true" allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"></iframe></div>';
  }
  function extNow() {
    var ok = false; try { var d = JSON.parse(localStorage.getItem('gyogyszertar_cookie_v3') || 'null'); ok = !!(d && d.external && d.ts && Date.now() - d.ts <= 365 * 864e5); } catch (e) {}
    Array.prototype.forEach.call(D.querySelectorAll('.news-fb'), function (w) { var f = w.querySelector('iframe'), p = w.querySelector('.ext-placeholder'); if (!f || !ok) return; if (!f.getAttribute('src')) f.setAttribute('src', f.dataset.src); f.style.display = ''; if (p) p.style.display = 'none'; });
  }
  W.addEventListener('cookieConsentDecided', extNow);
  function renderNews() {
    var host = D.getElementById('gy-news');
    if (!host || !Array.isArray(C.hirek)) return;
    var items = C.hirek.filter(function (h) { return h && typeof h.title === 'string' && h.title.trim(); })
      .sort(function (a, b) { return String(b.date || '').localeCompare(String(a.date || '')); });
    host.innerHTML = '';
    if (!items.length) { host.innerHTML = '<div class="news-card"><div class="news-text-content"><p>Jelenleg nincs új hír.</p></div></div>'; return; }
    items.forEach(function (h) {
      var html = '<div class="news-card">';
      if (h.date) html += '<div class="news-date">' + esc(huDate(h.date)) + '</div>';
      var fb = fbEmbedHtml(h.fbEmbed); if (fb) html += fb; else (Array.isArray(h.images) ? h.images : []).slice(0, 10).forEach(function (p, ix) {
        var sz = clampSize(Array.isArray(h.sizes) ? h.sizes[ix] : 100);
        if (typeof p === 'string' && /^[A-Za-z0-9_\-.\/]+$/.test(p)) html += '<img src="' + esc(p) + (C.rev ? '?v=' + esc(C.rev) : '') + '" class="news-img" alt="" loading="lazy"' + (sz < 100 ? ' style="width:' + sz + '%;display:block;margin:0 auto 8px"' : '') + '>';
      });
      html += '<div class="news-text-content"><h3>' + esc(h.title) + '</h3>';
      String(h.text || '').split(/\n{2,}/).forEach(function (para) { if (para.trim()) html += '<p>' + esc(para.trim()).replace(/\n/g, '<br>') + '</p>'; });
      if (!h.fbHide) {
        var url = cleanUrl(h.fbUrl, contact.facebook), label = str(h.fbLabel, 'Megtekintés Facebookon', 60);
        html += '<div class="news-links"><a href="' + esc(url) + '" class="news-link-btn fb-color" target="_blank" rel="noopener">' + esc(label) + '</a></div>';
      }
      html += '</div></div>';
      host.insertAdjacentHTML('beforeend', html);
    });
  }

  function colorings() {         // null = nincs szerkesztett lista, marad a beégetett
    if (!Array.isArray(C.szinezok)) return null;
    var okp = /^[A-Za-z0-9_\-.\/]+$/, q = C.rev ? '?v=' + encodeURIComponent(C.rev) : '';
    return C.szinezok.filter(function (x) { return x && okp.test(String(x.full || '')) && okp.test(String(x.thumb || '')) && /^[A-Za-z0-9_\-]{1,20}$/.test(String(x.id || '')); })
      .map(function (x) { return { id: String(x.id), title: String(x.title || '').slice(0, 80), full: x.full + q, thumb: x.thumb + q }; });
  }

  /* ---------- hirdetések ---------- */
  function ads() {                // null = nincs szerkesztett lista (a régi AD-fájlos keresés marad)
    if (!Array.isArray(C.hirdetesek)) return null;
    return C.hirdetesek.map(function (a, i) {
      return { order: i + 1, src: String(a.src || '') + (C.rev ? '?v=' + C.rev : ''), href: String(a.href || ''), alt: String(a.alt || ''), from: String(a.from || ''), to: String(a.to || ''), newTab: !!a.newTab };
    }).filter(function (a) { return a.src; });
  }

  /* ---------- süti-tájékoztató verziószáma ---------- */
  var ver = parseInt(C.cookieVersion, 10);
  W.GY_COOKIE_VER = (ver > 0 && ver < 100000) ? ver : 1;
  try { var sc = JSON.parse(localStorage.getItem('gyogyszertar_cookie_v3') || 'null');           // ha egy másik oldal már újabb verziószámmal mentett választ (pl. gyorsítótárazott régi tartalom), nem kérdezünk újra
    if (sc && sc.ver > W.GY_COOKIE_VER && sc.ver < 100000 && sc.ts && Date.now() - sc.ts <= 365 * 864e5) W.GY_COOKIE_VER = sc.ver; } catch (e) {}
  (function () {                                                                                 // a kártyák betöltés előtt rejtve, hogy ne villanjon fel a régi sorrend
    var s = D.createElement('style'); s.textContent = 'html:not(.gy-ready) #game-grid,html:not(.gy-ready) #web-grid{visibility:hidden}'; (D.head || D.documentElement).appendChild(s);
    setTimeout(function () { D.documentElement.classList.add('gy-ready'); }, 2500);
  })();

  /* ---------- szerkeszthető főoldali szövegek (data-gy) ---------- */
  function fmtText(v) { return esc(v).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>'); }
  function applyTexts() {
    var T = C.szovegek; if (!T || typeof T !== 'object') return;
    D.querySelectorAll('[data-gy]').forEach(function (el) {
      var v = T[el.getAttribute('data-gy')];
      if (typeof v === 'string' && v.trim()) el.innerHTML = fmtText(v.trim().slice(0, 600));
    });
  }

  /* ---------- vélemények (csillagok száma, szöveg) ---------- */
  var STAR = '<svg class="ico ico-star"><use href="#ico-star"></use></svg>';
  function renderTestimonials() {
    var host = D.getElementById('testimonial-slider');
    if (!host || !Array.isArray(C.velemenyek)) return;
    var list = C.velemenyek.filter(function (v) { return v && typeof v.text === 'string' && v.text.trim(); }).slice(0, 30);
    if (!list.length) {
      ['testimonial-slider', 'testimonial-dots'].forEach(function (id) { var e = D.getElementById(id); if (e) e.style.display = 'none'; });
      var cap = D.querySelector('.testimonial-caption'); if (cap) cap.style.display = 'none'; return;
    }
    host.innerHTML = list.map(function (v, i) {
      var n = Math.max(1, Math.min(5, parseInt(v.stars, 10) || 5)), src = str(v.source, 'Google-értékelés', 60);
      return '<div class="testimonial-slide' + (i === 0 ? ' active' : '') + '"><div class="testimonial-stars">' + new Array(n + 1).join(STAR) + '</div><p class="testimonial-text">„' + esc(v.text.trim().slice(0, 300)) + '”</p><span class="testimonial-source">' + (/google/i.test(src) ? '<svg class="ico ico-google"><use href="#ico-google"></use></svg> ' : '') + esc(src) + '</span></div>';
    }).join('');
  }

  /* ---------- „új hír” felkiáltójel: 3 napig pulzál, megnyitás után nem jelenik meg a következő új hírig ---------- */
  function newestNews() {
    if (!Array.isArray(C.hirek)) return null;
    var l = C.hirek.filter(function (h) { return h && h.title && /^\d{4}-\d{2}-\d{2}/.test(h.date || ''); }).sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); });
    return l[0] || null;
  }
  function newsKey(h) { return String(h.date).slice(0, 10) + '|' + h.title; }
  function newsAlert() {
    var h = newestNews(); if (!h) return false;
    var days = (Date.now() - new Date(String(h.date).slice(0, 10) + 'T00:00:00').getTime()) / 864e5;
    if (!(days >= 0 && days < 3)) return false;
    try { return localStorage.getItem('gy_hir_lattam') !== newsKey(h); } catch (e) { return true; }
  }
  function newsSeen() { var h = newestNews(); if (h) try { localStorage.setItem('gy_hir_lattam', newsKey(h)); } catch (e) {} try { badgeSync(); } catch (e) {} }
  var SOONCSS = '.dot.dot-soon{background:#ffb74d!important;box-shadow:0 0 0 4px rgba(255,183,77,.35)!important}.qp-soon{color:#f08c00;font-weight:800}.qp-sub.is-soon{color:#b86e00}.qp-sub.is-soon b{color:#e68a00;font-size:1.08em}.dot.dot-exc{background:#ab47bc!important;box-shadow:0 0 0 4px rgba(171,71,188,.3)!important}.qp-exc{color:#9c27b0;font-weight:800}.qp-sub.is-exc{color:#7b1fa2}.qp-sub.is-exc b{color:#9c27b0;font-size:1.05em}.rk-box{margin:12px 0 0;padding:10px 14px;background:#f8eefb;border:1px solid #dcb7e8;border-left:5px solid #ab47bc;border-radius:12px;color:#6a1b82;font-size:.92rem;text-align:left}.rk-box b{color:#8e24aa}';
  var PULSE = '#emergency-icon,#menu-emergency-icon{animation:gyBang 1.3s ease-in-out infinite!important}@keyframes gyBang{0%,100%{transform:scale(1);opacity:1}50%{transform:scale(1.12);opacity:.75}}.gy-uj{display:inline-block;background:#e53935;color:#fff;font-weight:800;font-size:.7rem;line-height:1;letter-spacing:.02em;padding:4px 8px;border-radius:999px;vertical-align:middle;box-shadow:0 0 0 3px rgba(229,57,53,.25)}';

  /* ---------- egyedi PWA / böngésző ikon (ha fel van töltve) ---------- */
  function applyIcons() {
    var P = C.pwa; if (!P || typeof P !== 'object') return;
    var q = C.rev ? '?v=' + encodeURIComponent(C.rev) : '';
    var a = D.querySelector('link[rel="apple-touch-icon"]'), i = D.querySelector('link[rel="icon"]');
    var ap = P.ios ? 'ikon/ios-180.png' : (P.def ? 'ikon/def-180.png' : ''), fi = P.android ? 'ikon/android-192.png' : (P.def ? 'ikon/def-192.png' : '');
    if (a && ap) a.setAttribute('href', ap + q);
    if (i && fi) { i.setAttribute('href', fi + q); i.setAttribute('type', 'image/png'); }
  }

  /* ---------- kártyák (játékok, web gyógyszerész) és dokumentumtár ---------- */
  function firstText(el) { for (var c = el.firstChild; c; c = c.nextSibling) if (c.nodeType === 3 && c.nodeValue.trim()) return c; return null; }
  function setText(el, v, max) { if (!el || typeof v !== 'string' || !v.trim()) return; var n = firstText(el), s = v.trim().slice(0, max); if (n) n.nodeValue = ' ' + s + ' '; else el.appendChild(D.createTextNode(s)); }
  function okPath(p) { return typeof p === 'string' && /^[A-Za-z0-9_\-.\/]+$/.test(p) && p.indexOf('..') < 0; }
  function okHref(h) { return typeof h === 'string' && h.length < 400 && !/[\s"'<>\\]/.test(h) && h.indexOf('..') < 0 && (/^https:\/\//i.test(h) || /^(tel|mailto):[A-Za-z0-9+@._%-]+$/.test(h) || /^#[A-Za-z0-9_-]+$/.test(h) || /^\/(?!\/)[A-Za-z0-9_\-\/]*(\?[A-Za-z0-9_=&%.\-]*)?(#[A-Za-z0-9_-]+)?$/.test(h) || /^[A-Za-z0-9_][A-Za-z0-9_\-.\/]*(#[A-Za-z0-9_-]+)?$/.test(h)); }   /* a / jellel kezdődő belső cím (pl. /jatekok) is érvényes – az admin is elfogadja */
  var ARROW = '<svg class="ico ico-arrow-right"><use href="#ico-arrow-right"></use></svg>';
  var DOCICO = { steth: 'ico-stethoscope', house: 'ico-house-medical' };
  function svgIco(id) { return D.getElementById(id) ? '<svg class="ico ' + id + '"><use href="#' + id + '"></use></svg>' : ''; }
  function setIcon(el, p) {
    var ic = el.querySelector('.icon'); if (!ic || !okPath(p)) return;
    var im = D.createElement('img'); im.src = p + (C.rev ? '?v=' + encodeURIComponent(C.rev) : ''); im.alt = ''; im.setAttribute('aria-hidden', 'true'); im.style.cssText = 'width:68%;height:68%;object-fit:contain';
    ic.innerHTML = ''; ic.appendChild(im);
  }
  function fillBlocks(el, blocks) {                  // részlet-blokkok (pl. háziorvosi körzetek): a .doctor-list újraépítése
    var list = el.querySelector('.doctor-list');
    if (!blocks.length) { if (list) list.parentNode.removeChild(list); return; }
    if (!list) { list = D.createElement('div'); list.className = 'doctor-list'; var lk = el.querySelector('a.card-link'); if (lk) el.insertBefore(list, lk); else el.appendChild(list); }
    list.innerHTML = '';
    blocks.slice(0, 12).forEach(function (b) {
      if (!b || typeof b !== 'object') return;
      var it = D.createElement('div'), t = str(b.title, '', 100); it.className = 'doctor-item';
      if (t) { var s = D.createElement('strong'); s.innerHTML = DOCICO[b.ico] ? svgIco(DOCICO[b.ico]) : ''; s.appendChild(D.createTextNode(' ' + t)); it.appendChild(s); }
      (Array.isArray(b.lines) ? b.lines : []).slice(0, 12).forEach(function (l) { if (typeof l !== 'string' || !l.trim()) return; var sp = D.createElement('span'); sp.textContent = l.trim().slice(0, 240); it.appendChild(sp); });
      list.appendChild(it);
    });
  }
  function buildCard(g, it) {                        // admin által felvett új kártya
    var web = g === 'web', blocks = web && Array.isArray(it.blocks) ? it.blocks : [], href = okHref(it.href) ? it.href : '', cta = str(it.cta, '', 80);
    var el = D.createElement(href && !blocks.length ? 'a' : 'div'); el.className = 'card'; el.setAttribute('data-card', it.id);
    if (el.tagName === 'A') { el.href = href; if (it.newTab) { el.target = '_blank'; el.rel = 'noopener'; } if (web) el.style.cssText = 'text-decoration:none;color:inherit;'; }
    if (!web) el.setAttribute('data-cat', /^[a-z0-9-]{1,40}$/.test(it.cat || '') ? it.cat : '');
    var ic = D.createElement('div'); ic.className = 'icon'; ic.innerHTML = svgIco(web ? 'ico-circle-info' : 'ico-star'); el.appendChild(ic);
    var h = D.createElement('h2'); h.textContent = str(it.title, '', 80); el.appendChild(h);
    var d = str(it.desc, '', 400); if (d) { var p = D.createElement('p'); if (web) p.className = 'desc'; p.textContent = d; el.appendChild(p); }
    if (blocks.length) fillBlocks(el, blocks);
    if (href && cta) {
      var l = D.createElement(el.tagName === 'A' ? 'span' : 'a'); l.className = web ? 'card-link' : 'arrow';
      if (l.tagName === 'A') { l.href = href; l.style.marginTop = '14px'; if (it.newTab) { l.target = '_blank'; l.rel = 'noopener'; } }
      l.appendChild(D.createTextNode(cta + ' ')); l.insertAdjacentHTML('beforeend', ARROW); el.appendChild(l);
    }
    return el;
  }
  function refilter() {                              // a kiválasztott kategória szerinti megjelenítés
    var on = D.querySelector('#game-filters .game-filter.active'), cat = on ? on.getAttribute('data-cat') : 'all';
    D.querySelectorAll('#game-grid > .card').forEach(function (c) { c.classList.toggle('is-hidden', !(cat === 'all' || (c.getAttribute('data-cat') || '').split(' ').indexOf(cat) !== -1)); });
  }
  function applyCats(K) {                            // az adminban megadott kategória-gombok (felirat, ikon, sorrend, rejtés)
    var fl = D.getElementById('game-filters'); if (!fl || !Array.isArray(K.cats)) return;
    var on = fl.querySelector('.game-filter.active'), keep = on && on.getAttribute('data-cat');
    var list = K.cats.filter(function (c) { return c && !c.hidden && /^[a-z0-9-]{1,40}$/.test(String(c.id)) && str(c.label, '', 40); });
    if (!list.some(function (c) { return c.id === keep; })) keep = list.length ? list[0].id : 'all';
    fl.innerHTML = '';
    list.forEach(function (c) {
      var b = D.createElement('button'); b.type = 'button'; b.className = 'game-filter' + (c.id === keep ? ' active' : ''); b.setAttribute('data-cat', c.id);
      b.innerHTML = svgIco('ico-' + String(c.ico || '').replace(/[^a-z0-9-]/g, ''));
      b.appendChild(D.createTextNode(' ' + str(c.label, '', 40))); fl.appendChild(b);
    });
  }
  function applyCards() {
    var K = C.kartyak; if (!K || typeof K !== 'object') return;
    applyCats(K);
    var gone = Array.isArray(K.removed) ? K.removed : [];
    [['jatekok', '#game-grid'], ['web', '#web-grid']].forEach(function (g) {
      var list = K[g[0]], cont = D.querySelector(g[1]); if (!Array.isArray(list) || !cont) return;
      if (g[0] === 'web') for (var ci = 0; ci < cont.children.length; ci++) {       // a háziorvosok kártya jelölése (a HTML-ben nincs data-card)
        var ce = cont.children[ci], h2 = ce.querySelector && ce.querySelector('h2');
        if (ce.classList.contains('card') && !ce.hasAttribute('data-card') && h2 && /^Háziorvos/.test(h2.textContent.trim())) ce.setAttribute('data-card', 'haziorvosok');
      }
      gone.forEach(function (id) { if (!/^[a-z0-9-]{1,40}$/.test(String(id))) return; var e = cont.querySelector('[data-card="' + id + '"]'); if (e) e.parentNode.removeChild(e); });
      list.forEach(function (it) {
        if (!it || !/^[a-z0-9-]{1,40}$/.test(String(it.id || ''))) return;
        var el = cont.querySelector('[data-card="' + it.id + '"]');
        if (it.hidden) { if (el) el.parentNode.removeChild(el); return; }
        if (!el) { if (it.ad) { el = buildAdCard(it.title); if (!el) return; } else { if (!it.custom) return; el = buildCard(g[0], it); } }
        else {
          if (it.ad) { var hd = el.querySelector('.gy-ac-head'); if (hd && it.title) hd.textContent = str(it.title, '', 80); } else setText(el.querySelector('h2'), it.title, 80); setText(el.querySelector('p'), it.desc, 400);
          var cta = el.querySelector('.arrow, .card-link'); if (cta && !cta.querySelector('#spin-card-label')) { setText(cta, it.cta, 80); if (cta.tagName === 'A' && okHref(it.href)) cta.href = it.href; }
          if (Array.isArray(it.blocks)) fillBlocks(el, it.blocks.filter(function (b) { return b && (str(b.title, '', 100) || (Array.isArray(b.lines) && b.lines.length)); }));
        }
        if (g[0] === 'jatekok' && Array.isArray(it.cats)) el.setAttribute('data-cat', it.cats.filter(function (c) { return /^[a-z0-9-]{1,40}$/.test(c); }).join(' '));
        cont.appendChild(el);
        if (it.icon) setIcon(el, it.icon);
      });
    });
    refilter();
    var fl = D.getElementById('game-filters'), gg = D.querySelector('#game-grid');       // a szűrőgombok az új kártyákra is hassanak
    if (fl && gg && !fl._gy) {
      fl._gy = 1;
      fl.addEventListener('click', function (e) {
        var b = e.target.closest && e.target.closest('.game-filter'); if (!b) return; var cat = b.getAttribute('data-cat');
        gg.querySelectorAll('.card').forEach(function (c) { c.classList.toggle('is-hidden', !(cat === 'all' || (c.getAttribute('data-cat') || '').split(' ').indexOf(cat) !== -1)); });
      });
    }
  }
  /* ---------- telepített alkalmazás (PWA): a felugró ablakok a fejléc alatt kezdődnek ----------
     A státuszsor (óra, akkumulátor) az oldal fölé rajzolódik; a középre igazított ablakok teteje és a bezáró gombjuk ide csúszott ki.
     Itt minden ablak teteje a fejléc alá kerül (fejléc: 60px + a biztonsági sáv), az ablak pedig a maradék helyen belül görgethető. */
  (function () {
    var st = D.createElement('style'); st.id = 'gy-pwa-popups';
    st.textContent = '@media (display-mode: standalone){' +
      ':root{--gyp-t:calc(68px + env(safe-area-inset-top,0px));--gyp-b:calc(16px + env(safe-area-inset-bottom,0px))}' +
      '.gy-nlp{padding:var(--gyp-t) 14px var(--gyp-b)!important;align-items:flex-start!important;box-sizing:border-box}' +      /* hírlevél-ablak */
      '.gy-nlp>*{margin:auto!important}' +
      '.modal-overlay,.qj-modal{padding:var(--gyp-t) 14px var(--gyp-b)!important;box-sizing:border-box}' +                    /* játékszabály, QR-játék ablakai */
      '.modal-box,.qj-modal-box{max-height:calc(100vh - var(--gyp-t) - var(--gyp-b))!important;max-height:calc(100dvh - var(--gyp-t) - var(--gyp-b))!important}' +
      '.chat-modal{padding:var(--gyp-t) 16px var(--gyp-b)!important}' +                                                       /* kórokozó-napló */
      '.gyszt-modal-style{padding-top:var(--gyp-t)!important;padding-bottom:var(--gyp-b)!important}' +                          /* süti-beállítások */
      '.news-modal{padding-top:var(--gyp-t)!important}.news-content{margin-top:0!important}' +                                  /* hírek */
      '#gyai{height:min(620px,calc(100vh - var(--gyp-t) - 100px - env(safe-area-inset-bottom,0px)))!important;height:min(620px,calc(100dvh - var(--gyp-t) - 100px - env(safe-area-inset-bottom,0px)))!important}' +   /* AI-asszisztens */
      '#gy-lb button,.qj-lb .qj-x{top:calc(12px + env(safe-area-inset-top,0px))!important}' +                                   /* nagyított kép bezáró gombja */
      '}';
    D.head.appendChild(st);
  })();

  /* ---------- hírek: a képek nagyíthatók (koppintás/kattintás: megnyit, újabb koppintás: nagyít; × vagy Esc: bezár) ---------- */
  (function () {
    var st = D.createElement('style');
    st.textContent = 'img.news-img{cursor:zoom-in}#gy-lb{position:fixed;inset:0;z-index:100000;background:rgba(10,18,14,.92);display:flex;align-items:center;justify-content:center;overflow:auto;touch-action:pan-x pan-y pinch-zoom}#gy-lb img{max-width:96vw;max-height:92vh;object-fit:contain;cursor:zoom-in;border-radius:6px;box-shadow:0 8px 40px rgba(0,0,0,.5)}#gy-lb.z{align-items:flex-start;justify-content:flex-start}#gy-lb.z img{max-width:none;max-height:none;width:200vw;cursor:zoom-out}#gy-lb button{position:fixed;top:12px;right:14px;width:44px;height:44px;border-radius:50%;border:0;background:#fff;color:#1b4d3e;font-size:26px;line-height:1;cursor:pointer;z-index:2;box-shadow:0 2px 10px rgba(0,0,0,.4)}';
    D.head.appendChild(st);
    function close() { var o = D.getElementById('gy-lb'); if (o) o.parentNode.removeChild(o); }
    D.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
    D.addEventListener('click', function (e) {
      var im = e.target && e.target.closest && e.target.closest('img.news-img'); if (!im) return;
      e.preventDefault(); close();
      var o = D.createElement('div'); o.id = 'gy-lb'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-label', 'Kép megtekintése');
      var b = D.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', 'Bezárás'); b.textContent = '×';
      var i2 = D.createElement('img'); i2.src = im.currentSrc || im.src; i2.alt = im.alt || '';
      b.addEventListener('click', function (ev) { ev.stopPropagation(); close(); });
      i2.addEventListener('click', function (ev) { ev.stopPropagation(); o.classList.toggle('z'); });
      o.addEventListener('click', close); o.appendChild(i2); o.appendChild(b); D.body.appendChild(o);
    });
  })();
  /* ---------- lábléc „Készítette” → impresszum „A weboldal technikai üzemeltetése”; telefonpanel bezárása mellékattintásra ---------- */
  function techAnchor() {
    Array.prototype.forEach.call(D.querySelectorAll('h2,h3'), function (h) { if (/technikai üzemeltet/i.test(h.textContent || '')) h.id = 'technikai-uzemeltetes'; });
    if (W.location.hash === '#technikai-uzemeltetes') { var t = D.getElementById('technikai-uzemeltetes'); if (t && t.scrollIntoView) t.scrollIntoView(); }
  }
  function footerCredit() {
    var onImp = GY_PG === 'impresszum';
    Array.prototype.forEach.call(D.querySelectorAll('a'), function (a) {
      if (!/Vetési Ábel Márk/.test(a.textContent || '') || !a.parentNode || !/Készítette/.test(a.parentNode.textContent || '')) return;
      a.setAttribute('href', (onImp ? '' : '/impresszum') + '#technikai-uzemeltetes'); a.removeAttribute('target');
    });
    techAnchor(); setTimeout(techAnchor, 500); setTimeout(techAnchor, 1500);
  }
  D.addEventListener('click', function (e) {
    var p = D.getElementById('quick-phone-panel'), b = D.getElementById('quick-phone-button');
    if (!p || !p.classList.contains('is-open')) return;
    if (p.contains(e.target) || (b && b.contains(e.target))) return;
    p.classList.remove('is-open'); if (b) b.setAttribute('aria-expanded', 'false');
  });
  D.addEventListener('keydown', function (e) { if (e.key !== 'Escape') return; var p = D.getElementById('quick-phone-panel'), b = D.getElementById('quick-phone-button'); if (p && p.classList.contains('is-open')) { p.classList.remove('is-open'); if (b) b.setAttribute('aria-expanded', 'false'); } });
  /* ---------- telepített alkalmazás (PWA) ikon-jelvénye: új, még nem látott hír esetén „1”; ?badgetest a címben: próbagomb (minden kattintás +1 jelvény és értesítés) ---------- */
  function appBadge(n) { try { if (!navigator.setAppBadge) return; if (n > 0) navigator.setAppBadge(n); else if (navigator.clearAppBadge) navigator.clearAppBadge(); } catch (e) {} }
  W.gyAppBadge = appBadge;
  /* a jelvény = olvasatlan értesítések + még nem látott hír; a service worker innen folytatja a számolást */
  function badgeSync() {
    var n = 0; try { n = Number(localStorage.getItem('gy_ncnt')) || 0; if (newsAlert()) n++; } catch (e) {}
    appBadge(n);
    try { if (W.caches) caches.open('gy-badge').then(function (c) { return c.put('/_badge', new Response(String(n))); }).catch(function () {}); } catch (e) {}
  }
  W.gyBadgeSync = badgeSync;
  D.addEventListener('visibilitychange', function () { if (!D.hidden) badgeSync(); });
  function badgeInit() {
    try { badgeSync(); } catch (e) {}
    if (!/[?&]badgetest/.test(W.location.search)) return;
    var n = 0, b = D.createElement('button'); b.type = 'button'; b.textContent = 'Értesítés-próba (+1)';
    b.style.cssText = 'position:fixed;left:12px;bottom:12px;z-index:99998;padding:12px 16px;border:0;border-radius:999px;background:#1b4d3e;color:#fff;font-weight:700;box-shadow:0 4px 16px rgba(0,0,0,.3)';
    b.addEventListener('click', function () {
      n++; appBadge(n);
      try { if (W.Notification) { var go = function () { if (navigator.serviceWorker && navigator.serviceWorker.ready) navigator.serviceWorker.ready.then(function (r) { r.showNotification('Gondviselés Gyógyszertár', { body: 'Új értesítés (' + n + ')', icon: 'icon-192.png', badge: 'icon-192.png', tag: 'gy-teszt-' + n }); }); };
        if (Notification.permission === 'granted') go(); else if (Notification.permission !== 'denied') Notification.requestPermission().then(function (p) { if (p === 'granted') go(); }); } } catch (e) {}
    });
    D.body.appendChild(b);
  }
  /* ---------- hirdetési panel kártyaként (játékok, web gyógyszerész, főoldal): enyhén sötétebb háttér ---------- */
  var ADCSS = '.gy-adcard{background:#e4e9e6!important;border:1px solid #cfd8d2!important;text-align:left}.gy-adcard .gy-ac-head{display:block;font-weight:800;font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:#4a5560;margin:0 0 8px}.gy-ac-stage{position:relative;width:100%;padding-top:41.6667%;background:#d5dcd8;border-radius:10px;overflow:hidden}.gy-ac-slide{position:absolute;inset:0;display:block;opacity:0;transition:opacity .5s ease;pointer-events:none}.gy-ac-slide.on{opacity:1;pointer-events:auto}.gy-ac-slide img{width:100%;height:100%;object-fit:cover;display:block}.gy-ac-dots{display:flex;justify-content:center;gap:6px;margin-top:8px}.gy-ac-dots:empty{display:none}.gy-ac-dots button{width:8px;height:8px;border-radius:50%;border:0;padding:0;background:#9fb0a6;cursor:pointer}.gy-ac-dots button.on{background:#2E7D32;width:20px;border-radius:5px}.gy-adsec{padding:24px 16px}.gy-adsec .gy-adcard{max-width:560px;margin:0 auto}';
  function adListNow() {
    var l = (W.GY && GY.ads) ? GY.ads() : null; if (!Array.isArray(l)) return [];
    var d = new Date(), t = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
    return l.filter(function (a) { return a.src && !(a.from && t < a.from) && !(a.to && t > a.to); });
  }
  function buildAdCard(title) {
    var items = adListNow(); if (!items.length) return null;
    if (!D.getElementById('gy-adcard-css')) { var st = D.createElement('style'); st.id = 'gy-adcard-css'; st.textContent = ADCSS; D.head.appendChild(st); }
    var el = D.createElement('div'); el.className = 'card gy-adcard'; el.setAttribute('data-card', 'hirdetes-panel');
    var h = D.createElement('span'); h.className = 'gy-ac-head'; h.textContent = str(title, 'Hirdetés – figyelmébe ajánljuk:', 80); el.appendChild(h);
    var stage = D.createElement('div'), dots = D.createElement('div'); stage.className = 'gy-ac-stage'; dots.className = 'gy-ac-dots';
    var slides = items.map(function (a, i) {
      var link = a.href && okHref(a.href), s = D.createElement(link ? 'a' : 'div'); s.className = 'gy-ac-slide' + (i ? '' : ' on');
      if (link) { s.href = a.href; if (a.newTab || (/^https?:\/\//i.test(a.href) && a.href.indexOf(W.location.origin) !== 0)) { s.target = '_blank'; s.rel = 'noopener'; } }
      var im = D.createElement('img'); im.src = a.src; im.alt = a.alt || 'Figyelmébe ajánljuk'; im.loading = 'lazy'; s.appendChild(im); stage.appendChild(s); return s;
    });
    el.appendChild(stage); el.appendChild(dots);
    var cur = 0, tm = null;
    function show(i) { cur = (i + slides.length) % slides.length; slides.forEach(function (s, k) { s.classList.toggle('on', k === cur); }); Array.prototype.forEach.call(dots.children, function (b, k) { b.classList.toggle('on', k === cur); }); }
    if (slides.length > 1) {
      slides.forEach(function (_, i) { var b = D.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', (i + 1) + '. ajánló'); if (!i) b.className = 'on'; b.addEventListener('click', function () { show(i); }); dots.appendChild(b); });
      tm = setInterval(function () { if (!D.hidden) show(cur + 1); }, 4500);
    }
    return el;
  }
  /* ---------- menü (fejléc fülei) és főoldali panelek sorrendje ---------- */
  var NAVKEY = [['news-menu-btn', 'hirek'], ['#akciok-szekcio', 'akciok'], ['#szolgaltatasok', 'szolgaltatasok'], ['jatekok', 'jatekok'], ['web-gyogyszeresz', 'webgyogyszeresz'], ['#nyitvatartas', 'nyitvatartas'], ['#terkep-szekcio', 'terkep'], ['#kapcsolat', 'kapcsolat']];
  function navKeyOf(li) {
    var a = li.querySelector('a'); if (!a) return '';
    if (a.id === 'news-menu-btn' || a.hasAttribute('data-news')) return 'hirek';
    var h = a.getAttribute('href') || '';
    for (var i = 1; i < NAVKEY.length; i++) if (h.indexOf(NAVKEY[i][0]) !== -1) return NAVKEY[i][1];
    return '';
  }
  function applyMenu() {
    var M = C.menu; if (!M || typeof M !== 'object') return;
    var ul = D.querySelector('ul.nav-links');
    if (ul && Array.isArray(M.nav)) {
      var byKey = {}, fixed = [];
      Array.prototype.forEach.call(ul.children, function (li) { var k = navKeyOf(li); if (k) byKey[k] = li; else fixed.push(li); });
      var onIndex = GY_PG === 'index';
      M.nav.forEach(function (n) {
        if (!n || typeof n !== 'object') return;
        var li = byKey[n.k];
        if (!li && /^n-[a-z0-9]{1,12}$/.test(String(n.k || '')) && okHref(n.h || '') && n.h) { li = D.createElement('li'); var na = D.createElement('a'); na.textContent = ' '; li.appendChild(na); }
        if (!li) return;
        var a = li.querySelector('a');
        if (n.x) { li.style.display = 'none'; return; }
        li.style.display = '';
        if (n.l && a) { var tn = null; for (var c = 0; c < a.childNodes.length; c++) if (a.childNodes[c].nodeType === 3 && a.childNodes[c].nodeValue.trim()) { tn = a.childNodes[c]; break; } if (!tn) { tn = D.createTextNode(''); a.insertBefore(tn, a.firstChild); } tn.nodeValue = ' ' + str(n.l, '', 40) + ' '; }
        if (n.h && okHref(n.h) && a && a.id !== 'news-menu-btn') { a.setAttribute('href', n.h); }
        ul.insertBefore(li, fixed[0] || null);
      });
    }
    var F = M.fooldal, view = D.getElementById('view-index'), ak = D.getElementById('akciok-szekcio');
    if (F && Array.isArray(F.order) && ak && ak.parentNode) {
      var host = ak.parentNode, anchor = ak.nextSibling, hidden = Array.isArray(F.hidden) ? F.hidden : [];
      var ids = ['szolgaltatasok', 'nyitvatartas', 'terkep-szekcio', 'hirlevel', 'kapcsolat'];
      if (F.order.indexOf('gy-ad-szekcio') !== -1 && !D.getElementById('gy-ad-szekcio')) {
        var card = buildAdCard(); if (card) { var sec = D.createElement('section'); sec.id = 'gy-ad-szekcio'; sec.className = 'gy-adsec'; sec.appendChild(card); host.insertBefore(sec, anchor); }
      }
      var custom = (Array.isArray(F.custom) ? F.custom : []).filter(function (p) { return p && typeof p === 'object' && /^cp-[a-z0-9]{3,16}$/.test(p.id) && F.order.indexOf(p.id) !== -1; }).slice(0, 12);
      custom.forEach(function (p) { if (!D.getElementById(p.id)) { ensureCbCss(); host.insertBefore(buildCustomPanel(p), anchor); } });
      var ordered = F.order.filter(function (id) { return D.getElementById(id) && D.getElementById(id).parentNode === host; });
      var prev = ak;
      ordered.forEach(function (id) { var e = D.getElementById(id); host.insertBefore(e, prev.nextSibling); prev = e; });
      ids.concat(['gy-ad-szekcio']).concat(custom.map(function (p) { return p.id; })).forEach(function (id) { var e = D.getElementById(id); if (e) e.style.display = hidden.indexOf(id) !== -1 ? 'none' : ''; });
      var XT = (F.extra && typeof F.extra === 'object') ? F.extra : {};
      EXTRA_IDS.forEach(function (id) {   // kiegészítő szövegek, sorok, gombok a meglévő paneleken (a panel végén)
        var el = D.getElementById(id), bl = XT[id];
        if (!el || !Array.isArray(bl) || !bl.length || el.getElementsByClassName('gy-extra').length) return;
        ensureCbCss(); var box = D.createElement('div'); box.className = /^szolg-(bal|jobb)$/.test(id) ? 'gy-extra gy-extra-box' : 'gy-extra gy-cp-in'; buildBlocks(bl, box); if (box.childNodes.length) el.appendChild(box);
      });
    }
  }
  /* ---------- AI asszisztens: betöltés, lebegő gomb váltakozása, panel-gomb, jogi szöveg ---------- */
  var AICSS = '.quick-phone__button{position:relative}.quick-phone__button{overflow:hidden}.quick-phone__button svg{position:absolute;left:50%;top:50%;width:24px;height:24px;margin:-12px 0 0 -12px;transition:transform .55s cubic-bezier(.4,0,.2,1),opacity .55s ease}.quick-phone__button .qp-fab-chat{opacity:0;transform:translateY(18px)}' +
    '.qp-ai{margin-top:12px;padding:10px;border-radius:14px;background:linear-gradient(180deg,rgba(46,125,50,.11),rgba(46,125,50,.04));border:1px solid rgba(46,125,50,.2)}.qp-ai-note{display:flex;align-items:center;justify-content:center;gap:6px;font-size:.72rem;font-weight:600;color:#8a949e;margin:0 0 7px}.qp-dot{width:7px;height:7px;border-radius:50%;background:#2ecc40;animation:qpDot 2s infinite}@keyframes qpDot{0%{box-shadow:0 0 0 0 rgba(46,204,64,.6)}70%{box-shadow:0 0 0 7px rgba(46,204,64,0)}100%{box-shadow:0 0 0 0 rgba(46,204,64,0)}}' +
    '.qp-ai-btn{position:relative;overflow:hidden;display:flex;align-items:center;justify-content:center;gap:9px;width:100%;padding:12px 14px;border-radius:14px;border:0;background:linear-gradient(135deg,#2E7D32 0%,#1f9d62 100%);color:#fff;font:inherit;font-weight:800;font-size:.9rem;letter-spacing:.01em;cursor:pointer;box-shadow:0 8px 20px rgba(46,125,50,.33),inset 0 1px 0 rgba(255,255,255,.28);transition:transform .15s ease,box-shadow .15s ease}.qp-ai-btn svg{width:20px;height:20px;flex:none}.qp-ai-btn:hover,.qp-ai-btn:active{transform:translateY(-1px);box-shadow:0 11px 24px rgba(46,125,50,.4),inset 0 1px 0 rgba(255,255,255,.3)}.qp-ai-btn:after{content:"";position:absolute;inset:0;background:linear-gradient(110deg,transparent 30%,rgba(255,255,255,.34) 50%,transparent 70%);transform:translateX(-130%);animation:qpShine 4.5s ease-in-out infinite}@keyframes qpShine{0%,55%{transform:translateX(-130%)}100%{transform:translateX(130%)}}' +
    '.quick-phone__panel.qp-closedmode .qp-call{display:none}.quick-phone__panel.qp-closedmode .qp-ai{margin-top:6px}@media (prefers-reduced-motion:reduce){.qp-dot,.qp-ai-btn:after{animation:none}}';
  function aiOn() { return !!(C.ai && C.ai.enabled); }
  function openAi() {
    var go = function () { if (W.GYAI) W.GYAI.open(); };
    if (W.GYAI) return go();
    var s = D.getElementById('gy-ai-js');
    if (!s) { s = D.createElement('script'); s.id = 'gy-ai-js'; s.src = 'ai-chat.js' + (C.rev ? '?v=' + encodeURIComponent(C.rev) : ''); D.head.appendChild(s); }
    s.addEventListener('load', go);
  }
  function aiPhoneSync() { var p = D.getElementById('quick-phone-panel'), call = D.getElementById('qp-call'); if (p && call) p.classList.toggle('qp-closedmode', call.classList.contains('is-disabled')); }
  function setupAi() {
    if (!aiOn()) return;
    var q = D.querySelector('.quick-phone'), p = D.getElementById('quick-phone-panel'), b = D.getElementById('quick-phone-button'); if (!q || !p || !b) return;
    var st = D.createElement('style'); st.textContent = AICSS; D.head.appendChild(st);
    if (!D.getElementById('qp-ai')) {
      var w = D.createElement('div'); w.id = 'qp-ai'; w.className = 'qp-ai';
      w.innerHTML = '<div class="qp-ai-note"><span class="qp-dot"></span>Mindig elérhető</div><button type="button" class="qp-ai-btn"><svg class="qp-ai-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.4c5.5 0 9.9 3.7 9.9 8.3s-4.4 8.3-9.9 8.3c-.9 0-1.8-.1-2.7-.3L4.9 21l1-3.7C3.8 15.8 2.1 13.4 2.1 10.7 2.1 6.1 6.5 2.4 12 2.4z" fill="#fff" mask="url(#qpAiMask)"/></svg><span>Kérdezze AI asszisztensünket</span></button>';
      p.appendChild(w); w.querySelector('button').addEventListener('click', openAi);
    }
    if (!b.querySelector('.qp-fab-chat')) b.insertAdjacentHTML('beforeend', '<svg class="qp-fab-chat" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.4c5.5 0 9.9 3.7 9.9 8.3s-4.4 8.3-9.9 8.3c-.9 0-1.8-.1-2.7-.3L4.9 21l1-3.7C3.8 15.8 2.1 13.4 2.1 10.7 2.1 6.1 6.5 2.4 12 2.4z" fill="#fff" mask="url(#qpAiMask)"/></svg>');
    if (!D.getElementById('qp-ai-mask')) { var mk = D.createElement('div'); mk.id = 'qp-ai-mask'; mk.innerHTML = '<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs><mask id="qpAiMask" maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24"><rect width="24" height="24" fill="#fff"/><path d="M7.5 14.3L10.5 7l3 7.3M8.8 11.9h3.4" stroke="#000" stroke-width="1.7" fill="none" stroke-linejoin="miter"/><path d="M16.3 7.1v7.2" stroke="#000" stroke-width="1.7" fill="none"/></mask></defs></svg>'; D.body.appendChild(mk); }
    function fabSwap(toAi) {     // az ikonok alulról felfelé csúszva, halványulva váltják egymást
      var ph = b.querySelector('.ico-phone'), ch = b.querySelector('.qp-fab-chat'), from = toAi ? ph : ch, to = toAi ? ch : ph;
      b.classList.toggle('is-ai', toAi); b.setAttribute('aria-label', 'Elérhetőségek és AI asszisztens megnyitása');
      if (!from || !to) return;
      from.style.transform = 'translateY(-18px)'; from.style.opacity = '0';
      to.style.transition = 'none'; to.style.transform = 'translateY(18px)'; to.style.opacity = '0'; void to.offsetWidth;
      to.style.transition = ''; to.style.transform = 'translateY(0)'; to.style.opacity = '1';
    }
    setInterval(function () { if (D.hidden) return; fabSwap(!b.classList.contains('is-ai')); }, 2500);   // mindig váltakozik: zárt, nyitott panel és megnyitott chat mellett is
    aiPhoneSync();
  }
  function ensureAiLegal() {
    if (!aiOn()) return;
    var el = D.getElementById('gy-legal'); if (!el || el.getAttribute('data-legal') !== 'adatkezeles' || D.getElementById('ai-asszisztens')) return;
    var h2s = el.querySelectorAll('h2'), mod = null, k;
    for (k = h2s.length - 1; k >= 0; k--) if (/módosítása/i.test(h2s[k].textContent)) { mod = h2s[k]; break; }
    var num = mod ? (parseInt(mod.textContent, 10) || h2s.length) : h2s.length + 1;
    var sec = D.createElement('div');
    sec.innerHTML = '<h2 id="ai-asszisztens">' + num + '. AI asszisztens (mesterséges intelligenciával működő virtuális chat)</h2>' +
      '<p><strong>Mire szolgál?</strong> A weboldalon elérhető „AI asszisztens” <strong>mesterséges intelligencián (nyelvi modellen)</strong> alapuló chat, amely a weboldal nyilvános tartalma alapján tájékoztat (pl. nyitvatartás, elérhetőségek, szolgáltatások, hírek, dokumentumok, a weboldal használata). <strong>Nem ember válaszol</strong>: a válaszok automatikusan készülnek, <strong>az asszisztens tévedhet</strong>: a válaszok hibásak, pontatlanok vagy hiányosak lehetnek, ezért kizárólag tájékoztató jellegűek, a fontos információkat (pl. nyitvatartás, elérhetőség) ellenőrizni kell. Az asszisztens <strong>nem ad orvosi vagy gyógyszerészi tanácsot, diagnózist, adagolási vagy gyógyszerajánlást</strong>, és nem hoz Önre nézve joghatással járó, kizárólag automatizált döntést (GDPR 22. cikk). Egészségügyi kérdésével forduljon kezelőorvosához vagy gyógyszerészeinkhez. A chat felületén jelezzük, hogy Ön mesterséges intelligenciával kommunikál ((EU) 2024/1689 rendelet 50. cikk).</p>' +
      '<p><strong>Kezelt adatok.</strong> Az asszisztens használatakor feldolgozásra kerül: (i) az Ön által beírt üzenet szövege; (ii) a beszélgetés utolsó legfeljebb 12 üzenete (a válasz összefüggéséhez); (iii) az aktuális időpont és a weboldal nyilvános tartalmából a kérdéshez kikeresett szövegrészek; (iv) technikai adatok (különösen IP-cím, böngésző-azonosító), amelyek a kapcsolatfelvétellel szükségszerűen eljutnak a szolgáltatókhoz. <strong>Kérjük, ne írjon be személyes adatot (név, TAJ-szám, telefonszám, e-mail-cím, lakcím, bankkártyaszám) és egészségügyi adatot.</strong> A weboldal védelmi szűrőt alkalmaz: az ilyen jellegű üzenetet a böngésző nem küldi el a szolgáltatóknak, hanem figyelmeztet. A szűrő automatikus és nem tökéletes, ezért a figyelmes használat az Ön felelőssége is.</p>' +
      '<p><strong>Jogalap.</strong> GDPR 6. cikk (1) bekezdés a) pont – az Ön hozzájárulása, amelyet az asszisztens első használata előtt megjelenő tájékoztató elfogadásával ad meg; a hozzájárulás hiányában a chat nem küld adatot a szolgáltatóknak. A köztes szolgáltatás visszaélés elleni védelméhez (üzenetszám-korlátozás, a szolgáltatás biztonsága) szükséges technikai adatkezelés jogalapja a GDPR 6. cikk (1) bekezdés f) pontja (jogos érdek). Az asszisztens használata nem függ a sütibanneren adott döntéstől, a külső tartalmak és a statisztika beállítását nem érinti.</p>' +
      '<p><strong>A hozzájárulás visszavonása.</strong> Bármikor, indoklás nélkül: a chat használatának abbahagyásával, a beszélgetések törlésével (a chat „Beszélgetések” menüjében egyenként vagy egyszerre), illetve a böngésző helyi adatainak törlésével (ekkor az elfogadás ténye is törlődik, és a tájékoztató újra megjelenik). A visszavonás nem érinti a visszavonás előtti adatkezelés jogszerűségét (GDPR 7. cikk (3) bekezdés).</p>' +
      '<p><strong>Címzettek.</strong> <em>Cloudflare, Inc.</em> (Cloudflare Workers) – a böngésző és a nyelvi modell között közvetít, az üzenetet továbbítja; az adatkezelő az üzeneteket nem naplózza és nem tárolja. <em>Google Ireland Limited / Google LLC</em> (Gemini API) – a nyelvi modell működtetője, a válasz előállítása. <strong>Az adatkezelő a Gemini API díjmentes változatát használja: ennek feltételei szerint a Google az Ön által beküldött tartalmat (a beszélgetés szövegét) a saját szolgáltatásainak és mesterséges intelligencia modelljeinek fejlesztésére felhasználhatja, és azt emberi ellenőrök is megtekinthetik.</strong> Ezért különösen fontos, hogy ne írjon be személyes vagy egészségügyi adatot. A Google a Gemini API használatára vonatkozó saját feltételei szerint jár el (<a href="https://ai.google.dev/gemini-api/terms" target="_blank" rel="noopener">ai.google.dev/gemini-api/terms</a>), a Cloudflare adatkezeléséről a <a href="https://www.cloudflare.com/privacypolicy/" target="_blank" rel="noopener">Cloudflare adatvédelmi tájékoztatója</a> ad felvilágosítást. Az API-kulcs a weboldalon vagy a böngészőben nincs jelen, azt az adatkezelő a Cloudflare titkos tárolójában őrzi.</p>' +
      '<p><strong>Harmadik országba történő továbbítás.</strong> A Cloudflare, Inc. és a Google LLC az Amerikai Egyesült Államokban székhellyel rendelkező vállalatok, ezért az adatok az Európai Gazdasági Térségen kívülre is eljuthatnak. Az adattovábbítás jogalapja az EU–USA adatvédelmi keretrendszerről szóló, 2023. július 10-i megfelelőségi határozat, amennyiben az adott szolgáltató a keretrendszer résztvevője; ennek hiányában az általános szerződési feltételek (GDPR V. fejezet).</p>' +
      '<p><strong>Az adatok további felhasználása a Google által.</strong> A díjmentes Gemini API feltételei szerint a Google a beküldött tartalmat a szolgáltatás nyújtásán túl a termékei és gépi tanulási technológiái (mesterséges intelligencia modellek) fejlesztésére is felhasználhatja; ez a Google saját adatkezelése, amelyre az adatkezelő befolyása nincs. Az Ön hozzájárulása (6. cikk (1) a) pont) ennek tudomásulvételét is magában foglalja; ha ezzel nem ért egyet, ne használja az asszisztenst – a weboldal egyéb funkciói ettől függetlenül elérhetők.</p>' +
      '<p><strong>Megőrzés.</strong> Az adatkezelő szerveroldali beszélgetés-naplót nem vezet, profilt nem készít, az üzeneteket reklám- vagy marketingcélra nem használja. A beszélgetések kizárólag az Ön eszközén, a böngésző helyi tárolójában (<code>gy_ai_chat</code> elem, legfeljebb 40 beszélgetés) maradnak, amíg Ön törli azokat. A szolgáltatók (Cloudflare, Google) a saját szabályzataik szerint, rövid ideig naplózhatnak. Az asszisztens hagyományos sütit nem használ.</p>' +
      '<p><strong>Gyermekek.</strong> Az asszisztens használatát 16 év alatti személynek szülői, gondviselői felügyelet nélkül nem javasoljuk.</p>' +
      '<p><strong>Az Ön jogai.</strong> Az „Az Ön jogai” pontban felsorolt jogok (tájékoztatás, hozzáférés, helyesbítés, törlés, korlátozás, tiltakozás, adathordozhatóság, a hozzájárulás visszavonása, panasz a NAIH-nál, bírósági jogorvoslat) az asszisztens használatára is vonatkoznak. Mivel a beszélgetések az Ön eszközén vannak, azok törlését Ön maga azonnal elvégezheti a chatben.</p>';
    if (mod) mod.parentNode.insertBefore(sec, mod); else el.appendChild(sec);
    while (sec.firstChild) { sec.parentNode.insertBefore(sec.firstChild, sec); } sec.parentNode.removeChild(sec);
    if (mod) mod.textContent = mod.textContent.replace(/^\s*\d+\./, (num + 1) + '.');
    Array.prototype.forEach.call(el.querySelectorAll('table'), function (t) {
      var th = t.querySelector('th'), h = th ? th.textContent.trim() : '';
      if (h === 'Funkció') t.insertAdjacentHTML('beforeend', '<tr><td>AI asszisztens (virtuális chat)</td><td>A beszélgetések (kérdések és válaszok), valamint az AI-tájékoztató elfogadásának ténye és időpontja; csak az Ön kérésére, a chat használatakor jön létre; egyenként vagy egyszerre törölhető</td><td>localStorage (<code>gy_ai_chat</code>)</td></tr>');
      if (h === 'Szolgáltató') t.insertAdjacentHTML('beforeend', '<tr><td>Cloudflare, Inc. (Cloudflare Workers)</td><td>Adatfeldolgozó – az AI asszisztens kéréseinek továbbítása (csak a chat használatakor, hozzájárulással)</td><td>A beírt üzenet, a beszélgetés utolsó üzenetei, technikai adatok (IP-cím); az adatkezelő üzenetet nem tárol</td></tr><tr><td>Google Ireland Limited / Google LLC (Gemini API)</td><td>Adatfeldolgozó/szolgáltató – a nyelvi modell működtetése, a válasz előállítása (csak a chat használatakor, hozzájárulással)</td><td>Ugyanezek; a feldolgozás a Google feltételei szerint történik (AI asszisztens pont)</td></tr>');
    });
    Array.prototype.forEach.call(el.querySelectorAll('h2'), function (h) { if (/Külső tartalmak/.test(h.textContent)) { var u = h.nextElementSibling; while (u && u.tagName !== 'UL' && u.tagName !== 'H2') u = u.nextElementSibling; if (u && u.tagName === 'UL') u.insertAdjacentHTML('beforeend', '<li><strong>AI asszisztens</strong> (Cloudflare Workers, Google Gemini) – csak a chat használatakor, a chat tájékoztatójának elfogadása után; részletek: <a href="#ai-asszisztens">AI asszisztens</a> pont.</li>'); } });
    if (W.location.hash === '#ai-asszisztens') { var tg = D.getElementById('ai-asszisztens'); if (tg && tg.scrollIntoView) setTimeout(function () { tg.scrollIntoView(); }, 50); }
  }
  /* ---------- hírlevél-feliratkozás (Firestore REST: csak létrehozás és törlés; süti/helyi tárolás nélkül) ---------- */
  var NLCSS = '.gy-nl{padding:56px 16px}.gy-nl .nl-card{max-width:760px;margin:0 auto;background:#fff;border-radius:26px;padding:34px 30px;box-shadow:0 18px 50px rgba(20,60,40,.12);border:1px solid #e3ebe5;position:relative;overflow:hidden}.gy-nl .nl-card:before{content:"";position:absolute;right:-70px;top:-70px;width:210px;height:210px;border-radius:50%;background:radial-gradient(circle,rgba(46,125,50,.16),rgba(46,125,50,0) 70%)}.gy-nl .nl-ico{width:54px;height:54px;border-radius:16px;background:linear-gradient(135deg,#2E7D32,#1f9d62);display:grid;place-items:center;margin-bottom:14px;box-shadow:0 8px 20px rgba(46,125,50,.3)}.gy-nl h2{margin:0 0 8px;font-size:1.7rem;color:#15384e}.gy-nl p.nl-t{margin:0 0 18px;color:#4a5560;line-height:1.55}.gy-nl form{position:relative}.gy-nl .nl-row{display:flex;gap:10px;flex-wrap:wrap}.gy-nl input[type=email]{flex:1;min-width:220px;padding:14px 18px;border-radius:999px;border:1.5px solid #d6e2d9;background:#f7faf8;font:inherit;font-size:1rem;color:#334155;outline:none}.gy-nl input[type=email]:focus{border-color:#2E7D32;box-shadow:0 0 0 3px rgba(46,125,50,.16);background:#fff}.gy-nl button.nl-go{padding:14px 26px;border:0;border-radius:999px;background:linear-gradient(135deg,#2E7D32,#1b5e20);color:#fff;font:inherit;font-weight:800;font-size:1rem;cursor:pointer;box-shadow:0 8px 20px rgba(46,125,50,.3);transition:transform .15s}.gy-nl button.nl-go:hover{transform:translateY(-1px)}.gy-nl button.nl-go:disabled{opacity:.6;cursor:default}.gy-nl label.nl-c{display:flex;gap:10px;align-items:flex-start;margin-top:14px;font-size:.86rem;color:#5b6772;line-height:1.45;cursor:pointer}.gy-nl label.nl-c input{margin-top:3px;width:18px;height:18px;flex:none;accent-color:#2E7D32}.gy-nl label.nl-c a{color:#1b5e20;font-weight:700}.gy-nl .nl-hp{position:absolute;left:-9999px;width:1px;height:1px;opacity:0}.gy-nl .nl-msg{margin-top:12px;font-weight:700;min-height:1.2em}.gy-nl .nl-msg.ok{color:#1b5e20}.gy-nl .nl-msg.er{color:#b3261e}.gy-nl .nl-sw{margin-top:16px;font-size:.85rem;color:#7a8791}.gy-nl .nl-sw a{color:#5f7d68;font-weight:700;cursor:pointer;text-decoration:underline}';
  function nlOn() { var h = C.hirlevel; return !!(h && h.enabled && h.fb && h.fb.projectId && h.fb.apiKey); }
  function nlCardHtml() {
    return '<div class="nl-card"><div class="nl-ico"><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="M3.5 7.5l8.5 6 8.5-6"/></svg></div><h2></h2><p class="nl-t"></p>' +
      '<form novalidate><div class="nl-row"><input type="email" name="email" autocomplete="email" inputmode="email" maxlength="120" placeholder="E-mail-cím" aria-label="E-mail-cím" required><button class="nl-go" type="submit"></button></div><input class="nl-hp" type="text" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">' +
      '<label class="nl-c"><input type="checkbox" name="c"><span></span></label><div class="nl-msg" role="status" aria-live="polite"></div></form><div class="nl-sw"></div></div>';
  }
  function nlWire(sec, H, mode, opts) {
    opts = opts || {};
    var f = $q('form', sec), em = f.elements.email, msg = $q('.nl-msg', sec), go = $q('.nl-go', sec), tries = 0;
    function paint() {
      $q('h2', sec).textContent = mode === 'un' ? 'Leiratkozás a hírlevélről' : str(opts.title || H.title, 'Hírlevél', 60);
      $q('.nl-t', sec).textContent = mode === 'un' ? 'Adja meg a feliratkozáskor használt e-mail-címet, és töröljük a hírlevél-listánkról.' : str(opts.text || H.text, '', 300);
      go.textContent = mode === 'un' ? 'Leiratkozom' : 'Feliratkozom';
      var lab = $q('label.nl-c', sec); lab.style.display = mode === 'un' ? 'none' : '';
      $q('label.nl-c span', sec).innerHTML = ''; var sp = $q('label.nl-c span', sec); sp.appendChild(D.createTextNode(str(H.consent, 'Hozzájárulok a hírlevél küldéséhez.', 600) + ' ')); var a = D.createElement('a'); a.href = '/adatkezeles#hirlevel'; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'Adatkezelési tájékoztató'; sp.appendChild(a);
      var sw = $q('.nl-sw', sec); sw.innerHTML = ''; var b = D.createElement('a'); b.textContent = mode === 'un' ? '← Vissza a feliratkozáshoz' : 'Már feliratkozott, és leiratkozna?'; b.addEventListener('click', function () { mode = mode === 'un' ? 'sub' : 'un'; msg.textContent = ''; paint(); }); sw.appendChild(b);
    }
    function say(t, ok) { msg.textContent = t; msg.className = 'nl-msg ' + (ok ? 'ok' : 'er'); }
    function hash(t) { var enc = new TextEncoder().encode(t); if (W.crypto && W.crypto.subtle) return W.crypto.subtle.digest('SHA-256', enc).then(function (b) { return Array.prototype.map.call(new Uint8Array(b), function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); }); return Promise.reject(new Error('nocrypto')); }
    f.addEventListener('submit', function (e) {
      e.preventDefault(); if (f.elements.website.value) return;
      var v = String(em.value || '').trim().toLowerCase();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v) || v.length > 120) return say('Kérjük, érvényes e-mail-címet adjon meg.', false);
      if (mode === 'sub' && !f.elements.c.checked) return say('A feliratkozáshoz a hozzájárulás elfogadása szükséges.', false);
      if (++tries > 6) return say('Túl sok próbálkozás. Kérjük, frissítse az oldalt, és próbálja újra.', false);
      go.disabled = true; var base = 'https://firestore.googleapis.com/v1/projects/' + encodeURIComponent(H.fb.projectId) + '/databases/(default)/documents/subscribers';
      hash(v).then(function (id) {
        if (mode === 'un') return W.fetch(base + '/' + id + '?key=' + encodeURIComponent(H.fb.apiKey), { method: 'DELETE', cache: 'no-store', referrerPolicy: 'no-referrer' }).then(function (r) { if (r.ok) { say('A leiratkozás megtörtént. Köszönjük, hogy eddig velünk volt! (Ha szerepelt a listánkon, a címet töröltük.)', true); em.value = ''; } else say('A leiratkozás most nem sikerült. Kérjük, írjon nekünk a kapcsolat szekcióban megadott e-mail-címre.', false); });
        var body = { fields: { email: { stringValue: v }, ts: { timestampValue: new Date().toISOString() }, ver: { integerValue: String(parseInt(H.ver, 10) || 1) }, src: { stringValue: 'web' } } };
        return W.fetch(base + '?documentId=' + id + '&key=' + encodeURIComponent(H.fb.apiKey), { method: 'POST', cache: 'no-store', referrerPolicy: 'no-referrer', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then(function (r) { if (r.ok || r.status === 409) { say('Köszönjük! A feliratkozást rögzítettük. 💌', true); em.value = ''; f.elements.c.checked = false; if (opts.onSubscribed) opts.onSubscribed(); } else say('A feliratkozás most nem sikerült. Kérjük, próbálja később.', false); });
      }).catch(function () { say('A művelet most nem sikerült. Kérjük, próbálja később.', false); }).then(function () { go.disabled = false; });
    });
    paint();
    if (mode === 'un' && opts.scroll !== false) setTimeout(function () { try { sec.scrollIntoView({ behavior: 'smooth' }); } catch (e) {} }, 400);
  }
  function buildNewsletter() {
    if (!nlOn() || D.getElementById('hirlevel')) return;
    var ak = D.getElementById('akciok-szekcio'), kap = D.getElementById('kapcsolat'); if (!ak || !ak.parentNode) return;
    var H = C.hirlevel, st = D.createElement('style'); st.textContent = NLCSS; D.head.appendChild(st);
    var sec = D.createElement('section'); sec.id = 'hirlevel'; sec.className = 'gy-nl';
    var mode = /[?&]leiratkozas=1/.test(W.location.search) ? 'un' : 'sub';
    sec.innerHTML = nlCardHtml();
    (kap && kap.parentNode === ak.parentNode ? ak.parentNode.insertBefore(sec, kap) : ak.parentNode.appendChild(sec));
    nlWire(sec, H, mode, {});
  }

  /* ---------- időzített, felugró hírlevél-panel (minden oldalon; az admin Hírlevél fülén állítható) ---------- */
  var NLPCSS = '.gy-nlp{position:fixed;inset:0;z-index:97500;background:rgba(10,25,20,.62);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:14px;overflow:auto;animation:gyNlpIn .3s ease}@keyframes gyNlpIn{from{opacity:0}to{opacity:1}}.gy-nlp .gy-nl{padding:0;width:100%;max-width:620px;position:relative}.gy-nlp .nl-card{animation:gyNlpUp .35s ease}@keyframes gyNlpUp{from{transform:translateY(18px);opacity:0}to{transform:none;opacity:1}}.gy-nlp .nlp-x{position:absolute;right:12px;top:12px;z-index:5;width:38px;height:38px;border:0;border-radius:50%;background:#eef2ef;color:#334155;font-size:1.6rem;line-height:1;cursor:pointer;display:grid;place-items:center}.gy-nlp .nlp-x:hover{background:#dfe8e2}.gy-nlp h2{padding-right:34px}.gy-nlp{align-items:stretch;flex-direction:column;justify-content:flex-start;overflow:hidden;box-sizing:border-box;padding:calc(36px + env(safe-area-inset-top,0px)) 18px calc(36px + env(safe-area-inset-bottom,0px))}.gy-nlp .gy-nl{margin:auto;max-width:520px;min-height:0;display:flex;flex-direction:column}.gy-nlp .nl-card{width:100%;box-sizing:border-box;min-height:0;overflow-x:hidden;overflow-y:auto;overscroll-behavior:contain;margin:0}.gy-nlp .nl-card:before{display:none}@media (max-width:600px){.gy-nlp .gy-nl{max-width:400px}.gy-nlp .nl-card{padding:20px 18px;border-radius:20px}.gy-nlp .nl-ico{width:40px;height:40px;border-radius:12px;margin-bottom:10px}.gy-nlp h2{font-size:1.25rem;margin-bottom:6px}.gy-nlp p.nl-t{font-size:.86rem;line-height:1.4;margin-bottom:12px}.gy-nlp input[type=email]{min-width:0;flex-basis:100%;padding:11px 16px}.gy-nlp button.nl-go{width:100%;padding:11px 20px}.gy-nlp label.nl-c{font-size:.72rem;line-height:1.35;margin-top:10px}.gy-nlp .nl-msg{margin-top:6px}.gy-nlp .nl-sw{margin-top:6px;font-size:.78rem}}@media (display-mode: standalone){.gy-nlp{padding-bottom:calc(96px + env(safe-area-inset-bottom,0px))}}';
  function nlpCfg() {
    var h = C.hirlevel, p = h && h.popup; if (!nlOn() || !p || !p.enabled) return null;
    var d = parseInt(p.delay, 10); if (!(d >= 1)) d = 1; if (d > 18000) d = 18000;
    return { delay: d, title: str(p.title, '', 60), text: str(p.text, '', 300) };
  }
  function nlpState(set) {
    try { if (set) { sessionStorage.setItem('gy_nlp', JSON.stringify(set)); return set; } return JSON.parse(sessionStorage.getItem('gy_nlp')) || null; } catch (e) { return set || nlpMem; }
  }
  var nlpMem = null, nlpShown = false;
  /* Telepített alkalmazás (PWA / Google Play): ott nincs hírlevél-felugró; az üzenetekhez az admin „Alkalmazás” fülén állítható rendszerüzenet való. */
  function isApp() {
    try { if (/[?&]gyapp=1(&|$)/.test(W.location.search) || W.sessionStorage.getItem('gyapp') === '1') return true; } catch (e) {}
    try { return W.matchMedia('(display-mode: standalone)').matches || W.navigator.standalone === true; } catch (e) { return false; }
  }
  function setupNlPopup() {
    if (isApp()) return;
    var P = nlpCfg(); if (!P) return;
    var page = GY_PG;
    if (/^(adatkezeles|impresszum|gyogyszer-labirintus|qrjatek)$/.test(page)) return;      // jogi és játékoldalakon nem szakítjuk meg a látogatót
    if (/[?&]leiratkozas=1/.test(W.location.search)) return;
    var now = /[?&]nlpopup=now/.test(W.location.search);
    var st = nlpState();
    if (!st || typeof st.t0 !== 'number') { st = { t0: Date.now(), closed: false }; nlpMem = st; nlpState(st); }
    if (st.closed && !now) return;
    var due = now ? Date.now() : st.t0 + P.delay * 1000;
    function tryShow() {
      if (nlpShown) return;
      var cur = nlpState() || st; if (cur.closed && !now) return;
      var busy = false; ['gyszt-notice', 'gyszt-settings-panel', 'news-modal'].forEach(function (id) { var e = D.getElementById(id); if (e && e.offsetParent !== null && getComputedStyle(e).display !== 'none') busy = true; });
      if (D.documentElement.classList.contains('gyszt-lock') || busy) { setTimeout(tryShow, 700); return; }
      var cfgNow = nlpCfg(); if (!cfgNow) return;
      showNlPopup(cfgNow);
    }
    var wait = Math.max(0, due - Date.now());
    setTimeout(tryShow, wait);
  }
  W.gyNewsletter = function () { if (!nlOn()) return false; nlpShown = false; showNlPopup(nlpCfg() || {}); return true; };
  function showNlPopup(P) {
    if (nlpShown || D.getElementById('gy-nlp')) return; nlpShown = true;
    var H = C.hirlevel, stl = D.createElement('style'); stl.textContent = NLCSS + NLPCSS; D.head.appendChild(stl);
    var ov = D.createElement('div'); ov.id = 'gy-nlp'; ov.className = 'gy-nlp'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', 'Hírlevél-feliratkozás');
    var sec = D.createElement('div'); sec.className = 'gy-nl'; sec.innerHTML = nlCardHtml();
    var x = D.createElement('button'); x.type = 'button'; x.className = 'nlp-x'; x.setAttribute('aria-label', 'Bezárás'); x.textContent = '×';
    sec.appendChild(x); ov.appendChild(sec); D.body.appendChild(ov);
    var prevFocus = D.activeElement;
    function close() { var st = nlpState() || {}; st.t0 = st.t0 || Date.now(); st.closed = true; nlpMem = st; nlpState(st); if (ov.parentNode) ov.parentNode.removeChild(ov); D.removeEventListener('keydown', onKey); try { prevFocus && prevFocus.focus && prevFocus.focus(); } catch (e) {} }
    function onKey(e) { if (e.key === 'Escape') close(); }
    x.addEventListener('click', close); ov.addEventListener('click', function (e) { if (e.target === ov) close(); }); D.addEventListener('keydown', onKey);
    nlWire(sec, H, 'sub', { title: P.title, text: P.text, scroll: false, onSubscribed: function () { var st = nlpState() || {}; st.closed = true; nlpMem = st; nlpState(st); setTimeout(function () { if (ov.parentNode) close(); }, 2600); } });
    var em = sec.querySelector('input[type=email]'); if (em && W.matchMedia('(pointer: fine)').matches) setTimeout(function () { try { em.focus({ preventScroll: true }); } catch (e) {} }, 120);
  }

  /* ---------- QR-játékok kártyái az „Ismeretterjesztő játékok” rácsban (a qr/index.js jegyzékből) ---------- */
  function buildQrCards(Qin) {
    var Q = Qin || W.GY_QR, grid = D.getElementById('game-grid'); if (!Q || !Array.isArray(Q.games) || !grid) return;
    Q.games.forEach(function (g) {
      if (!g || !g.card || g.active === false || !/^[a-z0-9]{4,20}$/.test(String(g.id || '')) || D.querySelector('[data-qrcard="' + g.id + '"]')) return;
      var a = D.createElement('a'); a.className = 'card'; a.setAttribute('data-card', 'qr-' + g.id); a.setAttribute('data-qrcard', g.id); a.setAttribute('data-cat', 'kviz video gyerek'); a.href = '/qrjatek?e=' + encodeURIComponent(g.id);
      a.innerHTML = '<div class="icon"><svg viewBox="0 0 64 64" width="40" height="40" aria-hidden="true"><rect x="8" y="8" width="20" height="20" rx="4" fill="none" stroke="#365a7d" stroke-width="4"/><rect x="36" y="8" width="20" height="20" rx="4" fill="none" stroke="#365a7d" stroke-width="4"/><rect x="8" y="36" width="20" height="20" rx="4" fill="none" stroke="#365a7d" stroke-width="4"/><rect x="14" y="14" width="8" height="8" rx="2" fill="#2E7D32"/><rect x="42" y="14" width="8" height="8" rx="2" fill="#2E7D32"/><rect x="14" y="42" width="8" height="8" rx="2" fill="#2E7D32"/><rect x="38" y="38" width="7" height="7" rx="1.5" fill="#365a7d"/><rect x="49" y="38" width="7" height="7" rx="1.5" fill="#365a7d"/><rect x="38" y="49" width="7" height="7" rx="1.5" fill="#365a7d"/><rect x="49" y="49" width="7" height="7" rx="1.5" fill="#2E7D32"/></svg></div><h2></h2><p></p><span class="arrow">Belépés a játékba <svg class="ico ico-arrow-right"><use href="#ico-arrow-right"></use></svg></span>';
      a.querySelector('h2').textContent = str(g.title, 'QR-játék', 80); a.querySelector('p').textContent = str(g.desc, 'Keresd meg a QR-kódokat, és oldd meg a feladatokat!', 300);
      grid.appendChild(a);
    });
  }

  function ensureQrLegal() {
    var Q = W.GY_QR; if (!Q || !Array.isArray(Q.games) || !Q.games.length) return;
    var el = D.getElementById('gy-legal'); if (!el || el.getAttribute('data-legal') !== 'adatkezeles' || D.getElementById('qr-jatek')) return;
    var h2s = el.querySelectorAll('h2'), mod = null, k;
    for (k = h2s.length - 1; k >= 0; k--) if (/módosítása/i.test(h2s[k].textContent)) { mod = h2s[k]; break; }
    var num = mod ? (parseInt(mod.textContent, 10) || h2s.length) : h2s.length + 1;
    var sec = D.createElement('div'); sec.innerHTML = '<h2 id="qr-jatek">' + num + '. QR-játék (ismeretterjesztő, nyereményjellegű játék)</h2>' +
      '<p><strong>Mire szolgál?</strong> A gyógyszertár időszakos, ismeretterjesztő QR-játékokat indíthat: a játékos QR-kódok beolvasásával vagy a 6 jegyű játékkód megadásával lép be, feladatokat old meg, és a végén eredmény-kódot (QR) kap, amelyet a gyógyszertárban érvényesíthet.</p>' +
      '<p><strong>Kezelt adatok.</strong> <em>A készüléken (localStorage):</em> a játék haladása és eredménye (<code>gy_qr_s_…</code> elem), valamint a részvétel ténye és az eredmény-kód azonosítója (<code>gy_qr_done_…</code> elem). <em>A szerveren (Google Firebase / Cloud Firestore):</em> a játék végén egy véletlenszerűen generált, nem azonosító kód, a játék azonosítója, az elért pontszámok és az időpont; <strong>név, e-mail-cím, IP-cím vagy egyéb azonosító nem kerül rögzítésre</strong>. Az eredmény-kód érvényesítésekor a kód „felhasznált” állapota és időpontja kerül rögzítésre; ha a munkatárs az újrajátszást engedélyezi, az engedély ténye a kód azonosítójához kötve tárolódik.</p>' +
      '<p><strong>Cél és jogalap.</strong> A játék működtetése és a készüléken tárolt haladás: a játékos által kért szolgáltatás nyújtása (GDPR 6. cikk (1) bekezdés b) pont, illetve az elektronikus hírközlésről szóló törvény szerint a kért szolgáltatáshoz feltétlenül szükséges tárolás). A szabályos részvétel (egy készülék – egy részvétel) és az eredmény-kód egyszeri érvényesítésének biztosítása: jogos érdek (GDPR 6. cikk (1) bekezdés f) pont); az adatok személyazonosításra nem alkalmasak.</p>' +
      '<p><strong>Kamera.</strong> A beépített QR-olvasó a készülék kameráját a beolvasás idejére használja; a kép nem kerül ki a készülékről, nem tároljuk. A kamera használatát a böngésző külön engedélyhez köti; az olvasó helyett a 6 jegyű kód is megadható.</p>' +
      '<p><strong>Megőrzés, törlés.</strong> A készüléken tárolt adatokat a böngésző adatainak törlésével bármikor törölheti (ekkor a részvétel ténye is törlődik, a szerveren lévő pontszám-rekord azonban névtelen marad). A szerveren tárolt névtelen eredmény-rekordok a játék lezárását követően, legfeljebb 12 hónapig maradnak meg, majd törlődnek.</p>' +
      '<p><strong>Címzettek.</strong> <em>Google Ireland Limited / Google LLC</em> (Firebase / Cloud Firestore) – az eredmény-rekord tárolása; harmadik országba történő továbbítás jogalapja az EU–USA adatvédelmi keretrendszer, ennek hiányában általános szerződési feltételek.</p>' +
      '<p><strong>Gyermekek.</strong> A játék ismeretterjesztő; 16 év alattiak szülői, gondviselői felügyelet mellett játsszanak.</p>' +
      '<p><strong>Az Ön jogai.</strong> Az „Az Ön jogai” pontban felsorolt jogok a QR-játék adatkezelésére is vonatkoznak; mivel a szerveren tárolt rekord nem azonosít személyt, a hozzáférés, helyesbítés vagy törlés csak az eredmény-kód felmutatásával teljesíthető.</p>';
    if (mod) mod.parentNode.insertBefore(sec, mod); else el.appendChild(sec);
    while (sec.firstChild) { sec.parentNode.insertBefore(sec.firstChild, sec); } sec.parentNode.removeChild(sec);
    if (mod) mod.textContent = mod.textContent.replace(/^\s*\d+\./, (num + 1) + '.');
    Array.prototype.forEach.call(el.querySelectorAll('table'), function (t) {
      var th = t.querySelector('th'), hh = th ? th.textContent.trim() : '';
      if (hh === 'Funkció') t.insertAdjacentHTML('beforeend', '<tr><td>QR-játék</td><td>A játék haladása és eredménye; a részvétel ténye és az eredmény-kód azonosítója (a szabályos részvétel ellenőrzéséhez); csak a játék használatakor jön létre</td><td>localStorage (<code>gy_qr_s_…</code>, <code>gy_qr_done_…</code>), a törlésig</td></tr>');
      if (hh === 'Szolgáltató') t.insertAdjacentHTML('beforeend', '<tr><td>Google Ireland Limited / Google LLC (Firebase)</td><td>Adatfeldolgozó – a QR-játék névtelen eredmény-rekordjainak tárolása (csak a játék befejezésekor)</td><td>Véletlen kód, pontszámok, időpont; személyazonosításra nem alkalmas</td></tr>');
    });
    if (W.location.hash === '#qr-jatek') { var tg = D.getElementById('qr-jatek'); if (tg && tg.scrollIntoView) setTimeout(function () { tg.scrollIntoView(); }, 50); }
  }
  /* ---------- alkalmazás (PWA / Google Play): rendszerüzenetek és fiókok – adatkezelési tájékoztató ---------- */
  function appCfg() { return (C.app && typeof C.app === 'object') ? C.app : null; }
  function ensureAppLegal() {
    var A = appCfg(); if (!A) return;
    var msgs = (Array.isArray(A.uzenetek) ? A.uzenetek : []).filter(function (m) { return m && m.on !== false; }).length;
    var fio = (Array.isArray(A.fiokok) ? A.fiokok : []).filter(function (f) { return f && f.label && f.href; });
    var ext = fio.some(function (f) { return /^https?:\/\//i.test(String(f.href)) && String(f.href).indexOf(W.location.origin) !== 0; });
    if (!msgs && !ext) return;
    var el = D.getElementById('gy-legal'); if (!el || el.getAttribute('data-legal') !== 'adatkezeles' || D.getElementById('alkalmazas')) return;
    var h2s = el.querySelectorAll('h2'), mod = null, k;
    for (k = h2s.length - 1; k >= 0; k--) if (/módosítása/i.test(h2s[k].textContent)) { mod = h2s[k]; break; }
    var num = mod ? (parseInt(mod.textContent, 10) || h2s.length) : h2s.length + 1;
    var sec = D.createElement('div');
    sec.innerHTML = '<h2 id="alkalmazas">' + num + '. Alkalmazás (telepített weboldal, Google Play): rendszerüzenetek, fiókok</h2>' +
      (msgs ? '<p><strong>Rendszerüzenetek.</strong> A telepített alkalmazásban a gyógyszertár időszakosan tájékoztató üzenetet (pl. nyitvatartási változás, fontos közlemény) jeleníthet meg felugró ablakban. Az üzenet a beállított időszakban látszik; azt, hogy az üzenetet Ön már látta, az eszköz helyi tárolója (<code>localStorage</code>, <code>gy_sysmsg</code> elem: az üzenet azonosítója, verziója és a megjelenés napja; illetve a munkamenet-tároló <code>gy_sysmsg_…</code> eleme) jegyzi meg, hogy ugyanazt feleslegesen ne mutassuk újra. Ez a technikai érték nem tartalmaz személyes adatot, nem azonosít, nem követ és nem kerül a szerverre.</p>' +
        '<p><strong>Jogalap, megőrzés.</strong> GDPR 6. cikk (1) bekezdés f) pont – jogos érdek: a közlemények megfelelő, nem ismétlődő megjelenítése; a tárolás a felület működéséhez szükséges, ezért külön hozzájárulást nem igényel. Az érték az alkalmazás vagy a böngésző adatainak törlésével bármikor törölhető; az üzenet ekkor – a beállításától függően – újra megjelenhet.</p>' : '') +
      (ext ? '<p><strong>Külső hivatkozású fiókok.</strong> Az alkalmazás főoldalán lévő „fiókok” a gyógyszertár saját aloldalait nyitják meg. Ha egy fiók külső oldalra mutat, annak megnyitásakor az Ön eszköze kapcsolatba lép az adott külső szolgáltatóval (technikai adatok, pl. IP-cím juthatnak el hozzá); erre az adott szolgáltató adatkezelési tájékoztatója vonatkozik. A külső oldal megnyitása csak az Ön koppintására történik.</p>' : '') +
      '<p><strong>Az Ön jogai.</strong> Az „Az Ön jogai” pontban felsorolt jogok az itt leírt adatkezelésre is vonatkoznak.</p>';
    if (mod) mod.parentNode.insertBefore(sec, mod); else el.appendChild(sec);
    while (sec.firstChild) { sec.parentNode.insertBefore(sec.firstChild, sec); } sec.parentNode.removeChild(sec);
    if (mod) mod.textContent = mod.textContent.replace(/^\s*\d+\./, (num + 1) + '.');
    Array.prototype.forEach.call(el.querySelectorAll('table'), function (t) {
      var th = t.querySelector('th'), h = th ? th.textContent.trim() : '';
      if (h === 'Funkció' && msgs) t.insertAdjacentHTML('beforeend', '<tr><td>Rendszerüzenet (alkalmazás)</td><td>Az üzenet azonosítója, verziója és a megjelenés napja (az ismételt megjelenés elkerüléséhez); nem azonosít, nem kerül a szerverre</td><td>localStorage (<code>gy_sysmsg</code>) és sessionStorage (<code>gy_sysmsg_…</code>); az alkalmazás adatainak törléséig</td></tr>');
    });
    if (W.location.hash === '#alkalmazas') { var tg = D.getElementById('alkalmazas'); if (tg && tg.scrollIntoView) setTimeout(function () { tg.scrollIntoView(); }, 50); }
  }
  function $q(s, r) { return (r || D).querySelector(s); }
  function ensureNlLegal() {
    if (!nlOn()) return;
    var el = D.getElementById('gy-legal'); if (!el || el.getAttribute('data-legal') !== 'adatkezeles' || D.getElementById('hirlevel')) return;
    var h2s = el.querySelectorAll('h2'), mod = null, k;
    for (k = h2s.length - 1; k >= 0; k--) if (/módosítása/i.test(h2s[k].textContent)) { mod = h2s[k]; break; }
    var num = mod ? (parseInt(mod.textContent, 10) || h2s.length) : h2s.length + 1;
    var sec = D.createElement('div'); sec.innerHTML = '<h2 id="hirlevel">' + num + '. Hírlevél (feliratkozás, gazdasági reklám)</h2>' +
      '<p><strong>Cél.</strong> A hírlevélre feliratkozók tájékoztatása a gyógyszertár akcióiról, szolgáltatásairól, híreiről és egészségügyi tájékoztató jellegű tartalmairól. A hírlevél <strong>gazdasági reklámot</strong> is tartalmazhat.</p>' +
      '<p><strong>Kezelt adatok.</strong> A megadott e-mail-cím, a feliratkozás időpontja és a hozzájárulási nyilatkozat szövegének verziószáma. Más személyes adatot (pl. nevet) nem kérünk. A hírlevelekben <strong>nincs követőpixel és nyomkövető hivatkozás</strong>, IP-címet nem rögzítünk, a feliratkozás sütit és helyi tárolást nem használ.</p>' +
      (C.hirlevel && C.hirlevel.welcome ? '<p><strong>Automatikus üzenet.</strong> Feliratkozás után a megadott címre egyszeri, automatikus üdvözlő (visszaigazoló) e-mailt küldünk, amely a feliratkozás megtörténtéről és a leiratkozás módjáról tájékoztat. Ehhez a cím tárolását és a levél kiküldését végző szolgáltatók (Google) a fent leírt módon járnak el; további adatot nem kezelünk.</p>' : '') +
      (C.hirlevel && C.hirlevel.popup && C.hirlevel.popup.enabled ? '<p><strong>Felugró feliratkozási panel.</strong> Az oldal a böngészőben egy beállított idő elteltével felugró panelen is felkínálja a feliratkozást (a telepített alkalmazásban ez a panel nem jelenik meg). A panel időzítéséhez és ahhoz, hogy a bezárása után ne jelenjen meg újra, a böngésző munkamenet-tárolója (<code>sessionStorage</code>, <code>gy_nlp</code> elem: az első megnyitás időpontja és a bezárás ténye) egy technikai értéket tárol; ez nem azonosít, nem követ, és a lap/ablak bezárásakor törlődik. A panelen a feliratkozás ugyanúgy hozzájáruláson alapul, mint az oldal alján.</p>' : '') +
      '<p><strong>Időzített kiküldés.</strong> A hírlevelek az adatkezelő által meghatározott időpontban is kiküldhetők; ez az adatkezelés körét nem változtatja.</p>' +
      '<p><strong>Jogalap.</strong> GDPR 6. cikk (1) bekezdés a) pont – az Ön hozzájárulása, amelyet a feliratkozási űrlap jelölőnégyzetének bejelölésével és a „Feliratkozom” gomb megnyomásával ad meg; gazdasági reklám küldéséhez a gazdasági reklámtevékenység alapvető feltételeiről és egyes korlátairól szóló 2008. évi XLVIII. törvény (Grt.) 6. §-a szerinti előzetes, egyértelmű és kifejezett hozzájárulás. Hírlevelet kizárólag olyan személynek küldünk, aki feliratkozott.</p>' +
      '<p><strong>A hozzájárulás visszavonása, leiratkozás.</strong> Bármikor, indoklás nélkül, ingyenesen: a weboldal Hírlevél paneljén a „Már feliratkozott, és leiratkozna?” hivatkozással, a hírlevél láblécében lévő leiratkozási hivatkozással, vagy e-mailben a Kapcsolat szekcióban megadott címen. Leiratkozáskor az e-mail-címet a hírlevél-listáról azonnal töröljük. A visszavonás nem érinti a visszavonás előtti adatkezelés jogszerűségét (GDPR 7. cikk (3) bekezdés).</p>' +
      '<p><strong>Címzettek, adatfeldolgozók.</strong> <em>Google Ireland Limited / Google LLC</em> – a feliratkozói lista tárolása (Firebase / Cloud Firestore) és a hírlevelek kiküldése (Gmail / Google Workspace). Az adatokhoz az adatkezelő megbízott munkatársai férnek hozzá; a címeket más célra nem használjuk, harmadik félnek nem adjuk át.</p>' +
      '<p><strong>Harmadik országba történő továbbítás.</strong> A Google LLC az Amerikai Egyesült Államokban székhellyel rendelkező vállalat; az adattovábbítás jogalapja az EU–USA adatvédelmi keretrendszer (2023. július 10-i megfelelőségi határozat), ennek hiányában általános szerződési feltételek (GDPR V. fejezet).</p>' +
      '<p><strong>Megőrzés.</strong> A hozzájárulás visszavonásáig (leiratkozásig). A leiratkozás után a címet a listáról töröljük; a már kiküldött levelek példányai csak a hírlevél tartalmát és a címzetteket őrzik a küldő postafiókjában, és az idővel törlődnek.</p>' +
      '<p><strong>Gyermekek.</strong> A feliratkozást 16 év alattiak csak szülői, gondviselői hozzájárulással tehetik meg.</p>' +
      '<p><strong>Az Ön jogai.</strong> Az „Az Ön jogai” pontban felsorolt jogok (tájékoztatás, hozzáférés, helyesbítés, törlés, korlátozás, tiltakozás, adathordozhatóság, a hozzájárulás visszavonása, panasz a NAIH-nál, bírósági jogorvoslat) a hírlevél-adatkezelésre is vonatkoznak.</p>';
    if (mod) mod.parentNode.insertBefore(sec, mod); else el.appendChild(sec);
    while (sec.firstChild) { sec.parentNode.insertBefore(sec.firstChild, sec); } sec.parentNode.removeChild(sec);
    if (mod) mod.textContent = mod.textContent.replace(/^\s*\d+\./, (num + 1) + '.');
    Array.prototype.forEach.call(el.querySelectorAll('table'), function (t) {
      var th = t.querySelector('th'), h = th ? th.textContent.trim() : '';
      if (h === 'Funkció' && C.hirlevel && C.hirlevel.popup && C.hirlevel.popup.enabled) t.insertAdjacentHTML('beforeend', '<tr><td>Felugró hírlevél-panel</td><td>Az első megnyitás időpontja és a panel bezárásának ténye (a panel időzítéséhez, az ismételt megjelenés elkerüléséhez); nem azonosít</td><td>sessionStorage (<code>gy_nlp</code>), a lap/ablak bezárásáig</td></tr>');
if (h === 'Szolgáltató') t.insertAdjacentHTML('beforeend', '<tr><td>Google Ireland Limited / Google LLC (Firebase, Gmail)</td><td>Adatfeldolgozó – a hírlevél-feliratkozók e-mail-címének tárolása és a hírlevelek kiküldése (csak feliratkozás esetén)</td><td>E-mail-cím, feliratkozás időpontja, hozzájárulás-verzió</td></tr>');
    });
    if (W.location.hash === '#hirlevel') { var tg = D.getElementById('hirlevel'); if (tg && tg.scrollIntoView) setTimeout(function () { tg.scrollIntoView(); }, 50); }
  }
  window.gyPrintFile = function (url) {              // fájl nyomtatása: PDF/kép/szöveg rejtett keretből; mobilon és más típusnál megnyitás új lapon
    var ext = String(url).split('?')[0].split('.').pop().toLowerCase(), mob = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    if (mob || !/^(pdf|png|jpe?g|gif|webp|svg|txt)$/.test(ext)) { window.open(url, '_blank', 'noopener'); return; }
    var go = function () { var f = D.createElement('iframe'); f.setAttribute('aria-hidden', 'true'); f.style.cssText = 'position:fixed;left:-9999px;top:0;width:900px;height:1200px;border:0';
    f.onload = function () { setTimeout(function () { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) { window.open(url, '_blank', 'noopener'); } setTimeout(function () { if (f.parentNode) f.parentNode.removeChild(f); }, 90000); }, 500); };
    f.src = url; D.body.appendChild(f); };
    if (!W.fetch) { go(); return; }
    W.fetch(url, { method: 'HEAD', cache: 'no-store' }).then(function (r) { if (r.ok) go(); else W.alert('A fájl jelenleg nem érhető el. Kérjük, próbálja meg később, vagy kérje a gyógyszertárban.'); }).catch(function () { go(); });
  };
  function fileLink(el, it) {
    var lab = str(it.label, 'Letöltés', 40), a = D.createElement('a'); a.className = 'print-btn no-print'; a.href = it.file; a.target = '_blank'; a.rel = 'noopener'; a.setAttribute('download', ''); a.textContent = lab;
    var box = D.createElement('div'); box.className = 'doc-actions no-print'; box.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end';
    if (/\.(pdf|png|jpe?g|gif|webp|svg|txt)$/i.test(it.file)) {
      var pb = D.createElement('button'); pb.type = 'button'; pb.className = 'print-btn no-print';
      pb.innerHTML = D.getElementById('ico-print') ? '<svg class="ico ico-print"><use href="#ico-print"></use></svg> ' : ''; pb.appendChild(D.createTextNode('Nyomtatás'));
      pb.addEventListener('click', function () { window.gyPrintFile(it.file); }); box.appendChild(pb);
    }
    box.appendChild(a);
    var old = el.querySelector('.doc-item .doc-actions') || el.querySelector('.doc-item .print-btn');
    if (old) { old.parentNode.replaceChild(box, old); var sp0 = el.querySelector('.doc-item span'); if (sp0 && it.fname) sp0.textContent = String(it.fname).slice(0, 80); return; }
    var di = el.querySelector('.doc-item');
    if (!di) { di = D.createElement('div'); di.className = 'doc-item'; di.innerHTML = '<span></span>'; el.appendChild(di); }
    var sp = di.querySelector('span'); if (sp && it.fname) sp.textContent = String(it.fname).slice(0, 80);
    di.appendChild(box);
  }
  function applyDocs() {
    var L = C.dokumentumtar, first = D.getElementById('card-naplo'); if (!Array.isArray(L) || !first) return;
    var parent = first.parentNode, tail = null, cs = parent.children;
    for (var i = 0; i < cs.length; i++) if (cs[i].classList.contains('card') && !cs[i].id && !cs[i].classList.contains('eeszt-card')) { tail = cs[i]; break; }
    ['card-naplo', 'card-vercukor', 'card-vernyomas', 'card-mit-hozzak', 'card-idkartya'].concat(C.dokumentumtarV >= 2 ? ['card-eeszt'] : []).forEach(function (b) {
      if (!L.some(function (x) { return x && x.id === b; })) { var e = D.getElementById(b); if (e) e.style.display = 'none'; }
    });
    L.forEach(function (it) {
      if (!it || !/^[A-Za-z0-9_-]{1,40}$/.test(String(it.id || ''))) return;
      var el = D.getElementById(it.id);
      if (!el) { if (it.kind !== 'file') return; el = D.createElement('div'); el.className = 'card'; el.id = it.id; el.innerHTML = '<h2></h2><p></p><div class="doc-item"><span></span></div>'; }
      if (tail) parent.insertBefore(el, tail); else parent.appendChild(el);
      el.style.display = '';
      setText(el.querySelector('h2'), it.title, 100);
      if (it.kind === 'eeszt') {
        var ps = el.querySelectorAll('p'), bs = el.querySelectorAll('.eeszt-btn');
        if (ps[0] && it.intro) ps[0].textContent = str(it.intro, '', 900);
        [[bs[0], it.appLabel, it.appUrl], [bs[1], it.playLabel, it.playUrl]].forEach(function (x) {
          if (!x[0]) return; if (okHref(x[2])) x[0].setAttribute('href', x[2]);
          if (x[1]) { var tn = null; for (var k = x[0].childNodes.length - 1; k >= 0; k--) if (x[0].childNodes[k].nodeType === 3) { tn = x[0].childNodes[k]; break; } if (tn) tn.nodeValue = ' ' + str(x[1], '', 60); }
        });
        var wl = ps[1] && ps[1].querySelector('a'); if (wl) { if (okHref(it.webUrl)) wl.setAttribute('href', it.webUrl); if (it.webLabel) wl.textContent = str(it.webLabel, '', 80); }
        if (ps[2] && it.note) { var sv = ps[2].querySelector('svg'); ps[2].textContent = ''; if (sv) ps[2].appendChild(sv); ps[2].appendChild(D.createTextNode(' ' + str(it.note, '', 700))); }
      } else if (it.kind === 'mit') {
        setText(el.querySelector('p'), it.intro, 300);
        var ul = el.querySelector('ul.checklist'), li0 = ul && ul.querySelector('li'), ic = li0 && li0.querySelector('svg');
        if (ul && Array.isArray(it.items)) { ul.innerHTML = ''; it.items.slice(0, 20).forEach(function (x) { if (typeof x !== 'string' || !x.trim()) return; var li = D.createElement('li'); if (ic) li.appendChild(ic.cloneNode(true)); li.appendChild(D.createTextNode(' ' + x.trim().slice(0, 300))); ul.appendChild(li); }); }
      } else {
        setText(el.querySelector('p'), it.desc, 600);
        if (it.kind === 'file') { var sp = el.querySelector('.doc-item span'); if (sp && it.fname) sp.textContent = String(it.fname).slice(0, 80); }
        if (okPath(it.file)) fileLink(el, it);
      }
    });
  }

  /* ---------- vélemény-kártyára kattintva megnyílik az összes vélemény (ugyanaz a link, mint a gombnál) ---------- */
  function wireReviews() {
    var sl = D.getElementById('testimonial-slider'), b = D.querySelector('[data-gy="vel.osszes"]'), a = b && b.closest ? b.closest('a') : null;
    if (!sl || !a || !a.getAttribute('href')) return;
    var x0 = null;
    sl.style.cursor = 'pointer'; sl.setAttribute('title', 'Összes vélemény megtekintése'); sl.setAttribute('role', 'link'); sl.setAttribute('tabindex', '0');
    sl.addEventListener('keydown', function (e) { if (e.key === 'Enter') W.open(a.href, a.target === '_blank' ? '_blank' : '_self', 'noopener'); });
    sl.addEventListener('pointerdown', function (e) { x0 = e.clientX; });
    sl.addEventListener('click', function (e) {
      if (e.target.closest && e.target.closest('a,button')) return;
      if (x0 !== null && Math.abs(e.clientX - x0) > 12) return;     // húzás/lapozás nem számít kattintásnak
      W.open(a.href, a.target === '_blank' ? '_blank' : '_self', 'noopener');
    });
  }

  /* ---------- nyilvános felület ---------- */
  W.GY = {
    contact: contact, hours: hours, days: DAYS, cookieVersion: W.GY_COOKIE_VER, content: C,
    isOpen: isOpen, nextOpen: nextOpen, hoursCompact: hoursCompact, newsAlert: newsAlert, newsSeen: newsSeen, renderTestimonials: renderTestimonials, hoursText: hoursText, updatePhone: updatePhone, updateStatus: updateStatus,
    buildQr: function (Q) { buildQrCards(Q); }, recipes: recipes, recipeCats: recipeCats, colorings: colorings, renderNews: renderNews, ads: ads, sanitize: sanitize, esc: esc, stats: (C.stats && typeof C.stats === 'object') ? C.stats : null,
    footerContact: function () { return [contact.addressShort, 'Tel.: ' + contact.phone + ' · ' + contact.email, 'gyogyszertarorgovany.hu']; }
  };

  function init() {
    try { applyTexts(); } catch (e) {}
    try { applyCards(); } catch (e) {}
    D.documentElement.classList.add('gy-ready');
    try { footerCredit(); } catch (e) {}
    try { buildNewsletter(); } catch (e) {}
    try { setupNlPopup(); } catch (e) {}
    try { buildQrCards(); } catch (e) {}
    try { applyMenu(); } catch (e) {}
    try { badgeInit(); } catch (e) {}
    try { setupAi(); } catch (e) {}
    try { ['emergency-icon', 'menu-emergency-icon'].forEach(function (id) { var b = D.getElementById(id); if (b) { b.innerHTML = '<span class="gy-uj">Új!</span>'; b.setAttribute('title', 'Új hír!'); } }); } catch (e) {}
    try { applyDocs(); } catch (e) {}
    try { applyIcons(); } catch (e) {}
    try { var st = D.createElement('style'); st.textContent = PULSE + SOONCSS; D.head.appendChild(st); } catch (e) {}
    try { wireReviews(); } catch (e) {}
    try { if (location.hash === '#hirek') setTimeout(function () { var nb = D.getElementById('news-menu-btn'); if (location.hash === '#hirek' && nb) { try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {} nb.click(); } }, 400); } catch (e) {}
    try { renderLegal(); } catch (e) {}
    try { ensureAiLegal(); } catch (e) {}
    try { ensureNlLegal(); } catch (e) {}
    try { ensureQrLegal(); } catch (e) {}
    try { ensureAppLegal(); } catch (e) {}
    try { renderBlog(); } catch (e) {}
    try { renderNews(); extNow(); } catch (e) {}
    try { renderHoursTable(); } catch (e) {}
    try { replaceTexts(D.body); } catch (e) {}
    try { updatePhone(); updateStatus(); } catch (e) {}
  }
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', init); else init();
  W.addEventListener('load', function () { try { replaceTexts(D.body); } catch (e) {} });
  var lastTick = '';
  function tickHours(force) { var k = new Date().toTimeString().slice(0, 5); if (force !== true && k === lastTick) return; lastTick = k; try { updateStatus(); } catch (e) {} try { updatePhone(); } catch (e) {} }
  setInterval(tickHours, 1000);
  ['visibilitychange', 'focus', 'pageshow'].forEach(function (ev) { (ev === 'visibilitychange' ? D : W).addEventListener(ev, function () { tickHours(true); }); });
  /* A tartalomból (admin) vagy a kódból érkező belső „valami.html” hivatkozások tiszta címre cserélése (a KEEP_HTML oldalak kivételével). */
  function cleanHref(h) {
    var m = /^(?:\.\/|\/)?([A-Za-z0-9_-]+)\.html([?#].*)?$/.exec(h || '');
    if (!m || KEEP_HTML[m[1].toLowerCase()]) return h;
    return (m[1].toLowerCase() === 'index' ? '/' : '/' + m[1]) + (m[2] || '');
  }
  function cleanLinks() {
    Array.prototype.forEach.call(D.querySelectorAll('a[href]'), function (a) { var h = a.getAttribute('href'), c = cleanHref(h); if (c !== h) a.setAttribute('href', c); });
  }
  (function () {
    var t = 0, again = function () { clearTimeout(t); t = setTimeout(cleanLinks, 120); };
    function start() { cleanLinks(); if (W.MutationObserver && D.body) new MutationObserver(again).observe(D.body, { childList: true, subtree: true }); }
    if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', start); else start();
  })();
})();

/* Alkalmazás (telepített PWA / Google Play): az új felület (pwa-shell.js) szinkron, már a <head>-ben betöltődik,
   így az oldal első kirajzolása is az alkalmazás-elrendezést mutatja, a régi nézet nem villan fel. A böngészőben nem fut. */
(function () {
  try {
    var W = window, D = document, S = false;
    try { S = W.matchMedia('(display-mode: standalone)').matches || W.navigator.standalone === true; } catch (e) {}
    var F = /[?&]gyapp=1(&|$)/.test(W.location.search);
    try { if (F) W.sessionStorage.setItem('gyapp', '1'); else if (W.sessionStorage.getItem('gyapp') === '1') F = true; } catch (e) {}
    if (!S && !F) return;
    if (D.readyState !== 'loading' || D.body || D.getElementById('gy-shell-js')) return;       // csak amíg az oldal <head>-je épül
    var cs = D.currentScript, base = cs && cs.src ? cs.src.replace(/gy-content\.js.*$/, '') : '/';
    D.write('<script id="gy-shell-js" src="' + base + 'pwa-shell.js?v=1.0.42"><\/script>');
  } catch (e) {}
})();

/* ---------- 2026-12-22: menü rétege, keskeny hirdetés-fejléc, app-látvány ---------- */
(function(){var D=document,s=D.createElement('style'),a='html.gy-app ';
s.textContent='nav{z-index:16000!important}'+
'.gy-ad-head,.gy-adcard .gy-ac-head{white-space:nowrap!important;overflow:hidden;text-overflow:ellipsis;font-size:clamp(8px,2.6vw,11px)!important;letter-spacing:.04em!important;line-height:1.2!important;padding-top:3px!important;padding-bottom:3px!important}.gy-adcard .gy-ac-head{margin-bottom:3px!important}'+
a+'.card:not(.c){--ac:#2e7d32;border-radius:22px!important;background-image:linear-gradient(135deg,color-mix(in srgb,var(--ac) 13%,transparent),transparent 65%)!important;border:1px solid color-mix(in srgb,var(--ac) 30%,transparent)!important;box-shadow:0 8px 22px color-mix(in srgb,var(--ac) 18%,transparent)!important;animation:gyIn .32s ease-out backwards;transition:transform .14s}'+
a+'.card:nth-of-type(5n+2){--ac:#00838f;animation-delay:.04s}'+a+'.card:nth-of-type(5n+3){--ac:#5e45b0;animation-delay:.08s}'+a+'.card:nth-of-type(5n+4){--ac:#c25e00;animation-delay:.12s}'+a+'.card:nth-of-type(5n){--ac:#1565c0;animation-delay:.16s}'+
a+'.card:not(.c) .icon{display:inline-grid;place-items:center;width:58px;height:58px;border-radius:18px;background:var(--ac);color:#fff!important;box-shadow:0 6px 14px color-mix(in srgb,var(--ac) 40%,transparent)}'+a+'.card:not(.c) .icon svg{color:#fff!important}'+
a+'.card:active,'+a+'button:active,'+a+'.gy-dr:active,'+a+'.pw-row:active{transform:scale(.96)}'+
a+'.gy-dr,'+a+'#gy-cabinet{animation:gyIn .3s ease-out backwards}'+
'@keyframes gyIn{from{opacity:0;transform:translateY(12px)}to{opacity:1}}'+
'@media (prefers-reduced-motion:reduce){'+a+'*{animation:none!important;transition:none!important}}';
D.head.appendChild(s)})();

/* ---------- 2026-12-22: az appban a saját oldalak ablakban nyílnak; a hírlevél-hivatkozás a felugrót nyitja ---------- */
(function(){var W=window,D=document,TITLES={szolgaltatasok:'Szolgáltatások',nyitvatartas:'Nyitvatartás','terkep-szekcio':'Térkép',kapcsolat:'Kapcsolat'};
if(W.top!==W){
 /* lebegő ablakon belül megnyitott saját aloldal: az ablakból kilépve, az alkalmazásban nyílik */
 D.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a[href]');if(!a||a.hasAttribute('download')||a.getAttribute('href').charAt(0)==='#')return;
  try{if(!W.parent.document.documentElement.classList.contains('gy-app'))return;var u=new URL(a.href);if(u.origin!==W.location.origin||/\.(pdf|jpe?g|png|webp|zip|docx?)$/i.test(u.pathname)||u.pathname===W.location.pathname)return;e.preventDefault();W.top.location.href=u.href}catch(x){}},true);
 return}
function isNl(u){return u.hash==='#hirlevel'||/\/hirlevel\/?$/.test(u.pathname)||u.searchParams.has('hirlevel')}
function host(h){return h.replace(/^www\./,'')}
function openWin(u,title){var d=D.createElement('dialog'),head=D.createElement('div'),b=D.createElement('b'),x=D.createElement('button'),f=D.createElement('iframe'),id=u.hash.slice(1);
 d.style.cssText='width:100%;max-width:560px;height:88dvh;max-height:88dvh;margin:auto auto 0;padding:0;border:0;border-radius:22px 22px 0 0;overflow:hidden;background:#fff;color:#1d2420';
 head.style.cssText='display:flex;align-items:center;justify-content:space-between;height:52px;padding:0 8px 0 18px;background:#1b6b2a;color:#fff';
 x.type='button';x.textContent='×';x.setAttribute('aria-label','Bezárás');x.style.cssText='width:40px;height:40px;border:0;border-radius:50%;background:#fff3;color:#fff;font-size:24px';
 b.textContent=title;f.title=title;f.style.cssText='display:block;width:100%;height:calc(100% - 52px);border:0';
 f.onload=function(){try{var doc=f.contentDocument;if(doc.title&&!TITLES[id])b.textContent=doc.title.split(/ [|–-] /)[0];
  if(TITLES[id])setTimeout(function(){var s=doc.getElementById(id);if(!s)return;s.style.setProperty('display','block','important');s.querySelectorAll('.rv').forEach(function(n){n.classList.remove('rv')});doc.body.replaceChildren(s);doc.body.style.padding='0'},700)}catch(e){}};
 x.onclick=function(){d.close()};d.onclose=function(){d.remove()};
 head.append(b,x);d.append(head,f);D.body.appendChild(d);f.src=u.href;d.showModal()}
W.addEventListener('click',function(e){
 var a=e.target.closest&&e.target.closest('a[href]');if(!a||e.defaultPrevented||a.hasAttribute('download')||a.target==='_top'||a.closest('.back-btn,.pwa-pill-nav'))return;
 var raw=a.getAttribute('href'),u;try{u=new URL(raw,W.location.href)}catch(x){return}
 if(!/^https?:$/.test(u.protocol))return;
 var same=host(u.host)===host(W.location.host);
 if(isNl(u)&&(same||/gyogyszertarorgovany/.test(u.host))){var sec=D.getElementById('hirlevel');if(sec&&sec.offsetParent&&!D.documentElement.classList.contains('gy-app'))return;if(W.gyNewsletter&&W.gyNewsletter()){e.preventDefault();var open=a.closest('dialog');if(open)open.close();return}}
 if(/^\/(web-gyogyszeresz|jatekok)/.test(W.location.pathname)||a.closest('#web-grid,#game-grid'))return;
 if(!D.documentElement.classList.contains('gy-app')||raw.charAt(0)==='#')return;
 if(!same||/\.pdf$/i.test(u.pathname)){a.target='_blank';a.rel='noopener';return}
 /* ablak csak a főoldal részleteinek (szolgáltatások, térkép…), illetve űrlapból nyitott tájékoztatónak (ne vesszen el a beírt adat) */
 var part=/^\/(index(\.html)?)?$/.test(u.pathname)&&TITLES[u.hash.slice(1)];
 if(!part&&!a.closest('form,#comp,#gyszt-notice,#gyszt-settings-panel')){if(a.target==='_blank'){e.preventDefault();W.location.href=u.href}return}
 e.preventDefault();openWin(u,TITLES[u.hash.slice(1)]||a.textContent.trim().slice(0,40)||'Gondviselés')});
function fromHash(){if(!isNl(new URL(W.location.href)))return;setTimeout(function(){var s=D.getElementById('hirlevel');if(s&&s.closest('#gy-sheet'))return;if(s&&s.offsetParent&&!D.documentElement.classList.contains('gy-app'))s.scrollIntoView({behavior:'smooth'});else W.gyNewsletter&&W.gyNewsletter()},1200)}
if(D.readyState==='complete')fromHash();else W.addEventListener('load',fromHash);W.addEventListener('hashchange',fromHash);
})();

/* kompakt kártyák mobilon: ikon balra, szöveg mellette */
(function(){var s=document.createElement('style'),g='html body :is(#web-grid,#game-grid)',c=g+'>a.card';
var h=document.createElement('style');h.textContent='html body #game-grid>.card.is-hidden{display:none!important}';document.head.appendChild(h);
s.textContent='@media (max-width:768px){'+g+'{display:flex!important;flex-direction:column!important;gap:8px!important}'+
c+'{display:grid!important;grid-template-columns:46px minmax(0,1fr) 20px!important;column-gap:12px!important;row-gap:2px!important;align-items:center!important;align-content:center!important;text-align:left!important;padding:10px 12px!important;margin:0!important;min-height:0!important;height:auto!important;border-radius:18px!important}'+
c+'>.icon{grid-column:1!important;grid-row:1/span 2!important;width:46px!important;height:46px!important;margin:0!important;font-size:22px!important;border-radius:14px!important;display:grid!important;place-items:center!important}'+
c+'>h2{grid-column:2!important;margin:0!important;font-size:15px!important;line-height:1.25!important;text-align:left!important}'+
c+'>p{grid-column:2!important;margin:0!important;font-size:12px!important;line-height:1.3!important;text-align:left!important;display:-webkit-box!important;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}'+
c+'>:is(.card-link,.arrow){grid-column:3!important;grid-row:1/span 2!important;font-size:0!important;margin:0!important;padding:0!important;background:none!important;border:0!important}'+
c+'>:is(.card-link,.arrow) svg{width:16px!important;height:16px!important;font-size:16px}}';
document.head.appendChild(s)})();

/* receptek: a kategória-gombok <nav> elemben vannak, az oldal fejléc-stílusa nem vonatkozhat rá (weboldalon és alkalmazásban is) */
(function () {
  var c = document.createElement('style');
  c.textContent = 'html body nav#recipe-filters{position:static!important;top:auto!important;left:auto!important;width:auto!important;height:auto!important;max-width:560px;margin:18px auto 0!important;padding:0!important;background:transparent!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important;border:0!important;box-shadow:none!important;z-index:auto!important;display:flex!important;flex-wrap:wrap;justify-content:center;gap:8px}html body nav#recipe-filters::after{display:none!important}';
  document.head.appendChild(c);
})();

/* alkalmazás: a játékok ikonjai a receptekéhez hasonló, teli színes hátteret kapnak (kártyánként a kártya színe) */
(function () {
  var c = document.createElement('style');
  c.textContent = 'html.gy-app #view-jatekok .card .icon{background:var(--ac,#2E7D32)!important;color:#fff!important}';
  document.head.appendChild(c);
})();

/* receptoldalak: a morzsamenü <nav> elemben van, nem kaphatja meg a fejléc stílusát */
(function () {
  var c = document.createElement('style');
  c.textContent = 'html body nav.rcrumbs{position:static!important;top:auto!important;left:auto!important;width:auto!important;height:auto!important;display:flex!important;flex-wrap:wrap;justify-content:flex-start!important;align-items:center;padding:10px 16px!important;background:transparent!important;border:0!important;border-radius:0!important;box-shadow:none!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important;z-index:auto!important}html body nav.rcrumbs::before,html body nav.rcrumbs::after{display:none!important}';
  document.head.appendChild(c);
})();
