/* Gondviselés Gyógyszertár – AI asszisztens (virtuális chat)
   - A tudásbázist futás közben, a weboldal NYILVÁNOS fájljaiból építi (content/site.js + az oldalak szövege + az admin által megadott kérdés–válasz lista).
   - A Cloudflare Worker címét az admin adja meg (content/site.js → ai.url). Titkos kulcs a weboldalon sehol nincs: az API-kulcs a Cloudflare Workerben van.
   - Védelmi szűrő: személyes adat (TAJ, e-mail, telefon, bankkártya) és egészségügyi kérdés nem kerül elküldésre.
   - Ha a Worker nem elérhető, vagy nincs megadva: teljes értékű offline kereső válaszol a weboldal tartalma alapján. */
(function () {
  'use strict';
  var W = window, D = document;
  var C = (W.GY && W.GY.content) || W.GY_CONTENT || {}, A = C.ai || {};
  if (!A.enabled || W.GYAI) return;

  /* ---------- segédek ---------- */
  var E = function (t, c, x) { var e = D.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  var $ = function (s, r) { return (r || D).querySelector(s); };
  var n = function (s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim(); };
  var lev = function (a, b) { var d = [], i, j, p, t; for (i = 0; i <= b.length; i++) d.push(i); for (i = 1; i <= a.length; i++) { p = d[0]; d[0] = i; for (j = 1; j <= b.length; j++) { t = d[j]; d[j] = Math.min(d[j] + 1, d[j - 1] + 1, p + (a[i - 1] === b[j - 1] ? 0 : 1)); p = t; } } return d[b.length]; };
  var STOP = { hogy: 1, egy: 1, van: 1, volt: 1, nem: 1, igen: 1, meg: 1, vagy: 1, mint: 1, aki: 1, ami: 1, azt: 1, ezt: 1, hol: 1, mit: 1, mikor: 0 };
  var tok = function (s) { return n(s).split(' ').filter(function (w) { return w.length > 2 && !STOP[w]; }).map(function (w) { return w.slice(0, 5); }); };
  var str = function (v, d, m) { return typeof v === 'string' && v.trim() ? v.trim().slice(0, m || 400) : (d || ''); };
  var G = function () { return W.GY || {}; };
  var okUrl = function (u) { return /^https:\/\/[A-Za-z0-9.-]+(:\d+)?(\/[A-Za-z0-9_.\-\/%?=&]*)?$/.test(String(u || '').trim()); };

  /* ---------- állapot (csak az Ön eszközén, localStorage) ---------- */
  var KEY = 'gy_ai_chat', S = null;
  try { S = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
  S = S && typeof S === 'object' ? S : {}; S.convs = Array.isArray(S.convs) ? S.convs.slice(0, 40) : []; S.cur = S.cur || null; S.ok = S.p === 'cf' ? (S.ok || 0) : 0;   // új szolgáltató: újra kérjük a hozzájárulást
  var save = function () { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
  var WURL = function () { var u = str(A.url, '', 300); return okUrl(u) ? u : ''; };
  var NAME = 'AI asszisztens';

  /* ---------- tudásbázis ---------- */
  var CH = [], QA = [], loaded = {}, loading = false;
  function strip(html) { try { var d = new DOMParser().parseFromString('<body>' + String(html || '') + '</body>', 'text/html'); return (d.body.textContent || '').replace(/\s+/g, ' ').trim(); } catch (e) { return String(html || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(); } }
  function addText(src, url, head, text) {
    text = String(text || '').replace(/\s+/g, ' ').trim(); if (text.length < 25) return;
    var parts = [], cur = '', sents = text.replace(/([.!?])\s+/g, '$1\u0001').split('\u0001');
    sents.forEach(function (s) { if ((cur + ' ' + s).length > 460 && cur) { parts.push(cur); cur = s; } else cur = cur ? cur + ' ' + s : s; });
    if (cur) parts.push(cur);
    parts.forEach(function (p) { CH.push({ s: src, u: url, h: head || '', t: p.slice(0, 700), w: tok((head || '') + ' ' + p + ' ' + (head || '')) }); });
  }
  function fromContent() {
    var g = G(), ct = g.contact || C.contact || {}, hx = '';
    try { var days = ['Vasárnap', 'Hétfő', 'Kedd', 'Szerda', 'Csütörtök', 'Péntek', 'Szombat'], o = [1, 2, 3, 4, 5, 6, 0]; hx = o.map(function (d) { return days[d] + ': ' + g.hoursText(d); }).join('; '); } catch (e) {}
    addText('Elérhetőségek és nyitvatartás', 'index.html#kapcsolat', 'Elérhetőség', 'Gondviselés Gyógyszertár. Telefon: ' + str(ct.phone) + '. Cím: ' + str(ct.address) + '. E-mail: ' + str(ct.email) + '. Nyitvatartás – ' + hx + '.');
    (C.hirek || []).forEach(function (h) { if (h && h.title) addText('Hírek', 'index.html#hirek', h.title, (h.date ? h.date + '. ' : '') + h.title + '. ' + str(h.text, '', 1200)); });
    (C.receptek || []).forEach(function (r) { if (r && r.name) addText('Receptek', 'receptek.html', r.name, r.name + '. ' + str(r.desc) + ' ' + (Array.isArray(r.ingredients) ? 'Hozzávalók: ' + r.ingredients.join(', ') + '.' : '')); });
    (C.blog || []).forEach(function (b) { if (b && b.title) addText('Blog', 'blog-tortenelem.html', b.title, b.title + '. ' + strip(b.body).slice(0, 1500)); });
    (C.dokumentumtar || []).forEach(function (d) { if (d && d.title) addText('Dokumentumtár', 'dokumentumtar.html', d.title, d.title + '. ' + str(d.desc, '', 500)); });
    (C.kartyak && C.kartyak.web || []).concat(C.kartyak && C.kartyak.jatekok || []).forEach(function (k) { if (k && k.title && !k.hidden) addText('Web gyógyszerész / játékok', 'web-gyogyszeresz.html', k.title, k.title + '. ' + str(k.desc, '', 400)); });
    if (C.szovegek && typeof C.szovegek === 'object') addText('Főoldal', 'index.html', 'Főoldali szövegek', Object.keys(C.szovegek).map(function (k) { return str(C.szovegek[k]); }).join(' '));
    ['impresszum', 'adatkezeles'].forEach(function (k) { if (C[k] && C[k].html) addText(k === 'impresszum' ? 'Impresszum' : 'Adatkezelési tájékoztató', k + '.html', k, strip(C[k].html).slice(0, 12000)); });
  }
  function parseQA(t) { var o = []; String(t || '').split('\n').forEach(function (l) { l = l.trim(); if (!l || l[0] === '#') return; var p = l.split('|'); if (p.length < 3) return; o.push({ q: p[0].trim().slice(0, 200), k: p[1].trim().slice(0, 300), a: p.slice(2).join('|').trim().slice(0, 1200) }); }); return o.slice(0, 200); }
  var PAGES = [['index.html', 'Főoldal'], ['web-gyogyszeresz.html', 'Web gyógyszerész'], ['dokumentumtar.html', 'Dokumentumtár'], ['receptek.html', 'Receptek'], ['blog-tortenelem.html', 'Blog és történelem'], ['tortenelmunk-galeria.html', 'Történelmünk galéria'], ['szinezok.html', 'Színezők'], ['impresszum.html', 'Impresszum'], ['adatkezeles.html', 'Adatkezelési tájékoztató']];
  /* kivétel: a tünetkereső és a játékok (egészségügyi jellegű / nem információs tartalom) – az asszisztens ezekből nem válaszol */
  function extract(html, label, url) {
    var d; try { d = new DOMParser().parseFromString(html, 'text/html'); } catch (e) { return; }
    Array.prototype.forEach.call(d.querySelectorAll('script,style,noscript,svg,iframe,canvas,template,img,video,audio,[hidden],.no-print,#gyszt-notice,#gyszt-settings-panel,#gy-ai-root'), function (x) { x.parentNode && x.parentNode.removeChild(x); });
    var head = '', acc = '', seen = {}, anc = '', ANC = { 'akciok-szekcio': 1, szolgaltatasok: 1, jatekok: 1, nyitvatartas: 1, 'terkep-szekcio': 1, kapcsolat: 1 };
    function flush() { if (acc.length > 20) addText(label, url + (anc ? '#' + anc : ''), head, acc); acc = ''; }
    Array.prototype.forEach.call(d.querySelectorAll('h1,h2,h3,h4,p,li,td,th,summary,dd,dt,figcaption'), function (el) {
      var t = (el.textContent || '').replace(/\s+/g, ' ').trim(); if (!t || t.length > 1200) return;
      var an = ''; if (url === 'index.html') { var up = el; while (up && up.nodeType === 1) { if (up.id && ANC[up.id]) { an = up.id; break; } up = up.parentNode; } } if (an !== anc) { flush(); anc = an; }
      if (/^H[1-4]$/.test(el.tagName)) { flush(); head = t.slice(0, 120); acc = t + '. '; return; }
      if (seen[t]) return; seen[t] = 1; acc += t + (/[.!?:]$/.test(t) ? ' ' : '. ');
      if (acc.length > 900) flush();
    });
    flush();
  }
  function loadPages() {
    if (WURL() && !S.ok) return;   // hozzájárulásig nem töltünk be további tartalmat
    if (loading) return; loading = true;
    try { if (navigator.connection && navigator.connection.saveData) return; } catch (e) {}
    var i = 0, here = ((W.location.pathname.split('/').pop() || 'index').replace(/\.html$/i, '') + '.html');
    (function next() {
      if (i >= PAGES.length) return;
      var p = PAGES[i++]; if (loaded[p[0]]) return next();
      loaded[p[0]] = 1;
      if (!W.fetch) return;
      W.fetch(p[0], { cache: 'force-cache', credentials: 'omit' }).then(function (r) { return r.ok && r.headers.get('content-type') && /html/.test(r.headers.get('content-type')) ? r.text() : ''; })
        .then(function (t) { if (t && t.length < 4000000) { extract(t, p[1], p[0]); idfDirty = true; } }).catch(function () {})
        .then(function () { setTimeout(next, 120); });
    })();
  }
  var idf = null, idfDirty = true;
  function buildIdf() {
    var docs = CH.map(function (c) { return c.w; }), df = {}, N = docs.length || 1;
    docs.forEach(function (d) { new Set(d).forEach(function (w) { df[w] = (df[w] || 0) + 1; }); });
    idf = { df: df, N: N }; idfDirty = false;
  }
  function vec(words) { var v = {}; words.forEach(function (w) { v[w] = (v[w] || 0) + Math.log(1 + idf.N / (idf.df[w] || .5)); }); return v; }
  function norm(v) { var s = 0; for (var k in v) s += v[k] * v[k]; return Math.sqrt(s) || 1; }
  function rankCh(q, k) {
    if (idfDirty || !idf) buildIdf();
    var qw = tok(q); if (!qw.length) return [];
    var qv = vec(qw), qn = norm(qv), out = [];
    CH.forEach(function (c) { var v = vec(c.w), d = 0; for (var w in qv) if (v[w]) d += qv[w] * v[w]; if (d > 0) out.push({ c: c, s: d / (qn * norm(v)) }); });
    return out.sort(function (a, b) { return b.s - a.s; }).slice(0, k || 6);
  }
  function rankQA(q) {
    if (!QA.length) return []; var docs = QA.map(function (e) { return tok(e.q + ' ' + e.k + ' ' + e.k); }), df = {}, N = docs.length;
    docs.forEach(function (d) { new Set(d).forEach(function (w) { df[w] = (df[w] || 0) + 1; }); });
    var f = function (ws) { var v = {}; ws.forEach(function (w) { v[w] = (v[w] || 0) + Math.log(1 + N / (df[w] || .5)); }); return v; };
    var qv = f(tok(q)), qn = norm(qv);
    return QA.map(function (e, i) { var v = f(docs[i]), d = 0; for (var w in qv) if (v[w]) d += qv[w] * v[w]; return { e: e, s: d / (qn * norm(v)) }; }).sort(function (a, b) { return b.s - a.s; });
  }


  /* ---------- alap tudás (a weboldal szolgáltatás-fejezete + az üzemeltető megerősített tényei) ---------- */
  var BASEQA = [
    { q: 'Milyen fizetési módokat fogadtok el?', k: 'fizetés, fizet, fizetési mód, készpénz, bankkártya, kártya, egészségpénztár, egészségpénztári kártya, pénztárkártya, kártyával', a: 'Fizethet **készpénzzel**, **bankkártyával** és **egészségpénztári kártyával** is – az **OTP-s kártya kivételével** minden egészségpénztári kártyát elfogadunk. OTP-s egészségpénztári számlára számlát tudunk kiállítani. 💳' },
    { q: 'Milyen szolgáltatásaitok vannak?', k: 'szolgáltatás, szolgáltatások, mit kapható, mivel foglalkoztok, mit nyújtotok, ellátás, kínálat, gyógyszertár szolgáltatás', a: 'Gyógyszertárunk **gyógyszer-**, **gyógyhatású készítmény-** és **gyógyászati segédeszköz-ellátást** nyújt. Dolgozóink legfőbb hivatása a gyógyítás és az egészség megőrzése. 💊\n\n- Fizetés: készpénz, bankkártya, és egészségpénztári kártya (az OTP-s kártya kivételével)\n- Havonta megújuló akciók (a gyógyszertár a Szimpatika hálózat tagja)\n- Online: Web gyógyszerész (tájékoztatók, dokumentumtár, receptek, blog) és ismeretterjesztő játékok\n- A weboldal telepíthető alkalmazásként is' },
    { q: 'Vannak akciók?', k: 'akció, akciók, kedvezmény, ajánlat, szimpatika, olcsó', a: 'Igen! Havonta megújuló **akciókkal** várjuk kedves betegeinket – gyógyszertárunk a **Szimpatika hálózat** tagja. Az aktuális ajánlatok a főoldal akció-szekciójában láthatók. 🏷️' },
    { q: 'Mit találok a Web gyógyszerész oldalon?', k: 'web gyógyszerész, online szolgáltatás, egészségügyi tájékoztató, dokumentumtár, tünetkereső, panaszkereső', a: 'A **Web gyógyszerész** egészségügyi tájékoztató oldal: tünetkereső (panaszkereső), dokumentumtár (vérnyomás-, vércukor- és gyógyszerelési napló, saját egészségügyi kártya, EgészségAblak), receptek, blog és a gyógyszertár története. 🩺' },
    { q: 'Milyen játékaitok vannak?', k: 'játék, játékok, kvíz, teszt, labirintus, színező, gyerek, memória, szórakozás, ismeretterjesztő', a: 'Ismeretterjesztő játékaink: **egészségügyi kvíz**, **gyógynövény-teszt**, **napi kihívás**, **Gyógyszer-labirintus**, **színezők** és egy **nyomtatható memóriajáték** – gyerekeknek és felnőtteknek is. 🎮' },
    { q: 'Telepíthető az oldal alkalmazásként?', k: 'alkalmazás, app, telepít, letölt, telefonra, androidra, iphone, pwa', a: 'Igen, a weboldal telepíthető alkalmazásként a telefonra: használja a menü **„Alkalmazás letöltése”** pontját, ott lépésről lépésre mutatjuk. 📱' }
  ];
  var LINKS = [
    { u: 'index.html#szolgaltatasok', t: 'Szolgáltatásaink', k: 'szolgaltat fizet keszpenz bankkart egeszsegpenztar penztar gyogyhatas segedeszk ellatas szimpati kinalat', i: '💊' },
    { u: 'index.html#akciok-szekcio', t: 'Aktuális akcióink', k: 'akcio kedvezm ajanlat olcso', i: '🏷️' },
    { u: 'index.html#nyitvatartas', t: 'Nyitvatartás', k: 'nyitva nyitvatart ugyelet hanykor hanyig zarva', i: '🕐' },
    { u: 'index.html#kapcsolat', t: 'Kapcsolat', k: 'telefon elerhetos email kapcsolat hivj kossuth', i: '📞' },
    { u: 'index.html#terkep-szekcio', t: 'Térkép – hol találnak meg', k: 'terkep cim megkozel parkol talalhat utvonal kossuth', i: '📍' },
    { u: 'jatekok.html', t: 'Ismeretterjesztő játékok', k: 'jatek kviz teszt szorakoz gyerek ismeretterjeszt napi kihivas', i: '🎮' },
    { u: 'gyogyszer-labirintus.html', t: 'Gyógyszer-labirintus', k: 'labirint pacman', i: '🧩' },
    { u: 'szinezok.html', t: 'Színezők', k: 'szinezo kifest', i: '🎨' },
    { u: 'web-gyogyszeresz.html', t: 'Web gyógyszerész', k: 'web gyogyszeresz online egeszsegugyi tajekoztat', i: '🩺' },
    { u: 'tunetek-kereso.html', t: 'Tünetkereső (panaszkereső)', k: 'tunet panasz tunetkereso panaszkereso betegs rosszul nathas', i: '🔎' },
    { u: 'receptek.html', t: 'Receptek', k: 'receptek fozes sutes sutemeny hozzavalo ebed vacsora ennivalo', i: '🍲' },
    { u: 'dokumentumtar.html', t: 'Dokumentumtár', k: 'dokumentum naplo vernyomas vercukor igazolvany nyomtat letolt egeszsegablak eeszt', i: '📄' },
    { u: 'blog-tortenelem.html', t: 'Blog és történelmünk', k: 'blog torteneted multunk tortenelm tortenet', i: '📰' },
    { u: 'tortenelmunk-galeria.html', t: 'Történelmünk galéria', k: 'galeria fotok regi kepek', i: '🖼️' },
    { u: 'adatkezeles.html', t: 'Adatkezelés és sütik', k: 'adatkezel suti szemelyes adat gdpr adatvedel', i: '🔒' },
    { u: 'impresszum.html', t: 'Impresszum', k: 'impresszum uzemelt', i: 'ℹ️' }
  ];
  function linksFor(q, reply, hl) {
    var qs = n(q).split(' '), rs = n(reply || '').split(' '), out = [], has = function (arr, w) { return arr.some(function (x) { return x.indexOf(w) === 0; }); };
    LINKS.forEach(function (l) { var sc = 0; l.k.split(' ').forEach(function (w) { if (w && has(qs, w)) sc += 2; if (w && has(rs, w)) sc += 0.6; }); if (/receptek|recept/.test(l.k) && l.u === 'receptek.html' && /(venyk|kivalt|erecept|vényköt)/.test(qs.join(' '))) sc = 0; if (sc >= 1.6) out.push({ s: sc, l: l }); });
    out.sort(function (a, b) { return b.s - a.s; });
    var r = out.slice(0, 3).map(function (x) { return { t: x.l.i + ' ' + x.l.t, u: x.l.u }; });
    if (hl) { var add = [['tunetek-kereso.html', '🔎 Tünetkereső (panaszkereső)'], ['web-gyogyszeresz.html', '🩺 Web gyógyszerész'], ['index.html#kapcsolat', '📞 Kapcsolat']]; add.forEach(function (a) { if (!r.some(function (x) { return x.u === a[0]; })) r.push({ t: a[1], u: a[0] }); }); r = r.slice(0, 3); }
    return r;
  }

  /* ---------- védelmi szűrő ---------- */
  var PII = [[/\b\d{3}[\s-]?\d{3}[\s-]?\d{3}\b/, 'TAJ-számot'], [/[\w.+-]+@[\w-]+\.[\w.-]+/, 'e-mail címet'], [/(\+?36|06)[\s\/-]?\(?\d{1,2}\)?[\s\/-]?\d{3}[\s-]?\d{3,4}/, 'telefonszámot'], [/\b(?:\d[ -]?){13,19}\b/, 'bankkártyaszámot']];
  var HT = ['lazam', 'kohog', 'natha', 'allerg', 'gyulla', 'szedul', 'diagno', 'tablet', 'antibi', 'fajdal', 'adagol', 'algopy', 'nurofe', 'advil', 'catafl', 'aspiri', 'parace', 'ibupro', 'tunet', 'betegs', 'hatoany', 'vernyo', 'vercuk', 'cukorbe', 'terhes', 'mellekh', 'szivbet', 'rakos', 'depres', 'szoron', 'hasmen', 'hanyin', 'fejfaj', 'torzs', 'kezel', 'gyogysz', 'vitamin', 'dozis', 'infuz', 'oltas', 'covid', 'terapi', 'szeds'], HX = ['faj', 'laz', 'fajt', 'fajok'];
  var health = function (t) {
    var s = n(t); if (/mit szedjek|mi jo ra|mit vegyek|mit szedhet|mit vegyem|mit igyak|mit tegyek/.test(s)) return true;
    return s.split(' ').some(function (w) { return HX.indexOf(w) > -1 || HT.some(function (x) { return w.length >= x.length - 1 && (w.indexOf(x) === 0 || lev(w.slice(0, x.length), x) <= 1); }); });
  };
  var FORMAL = /\b(on|onok|onnek|kerem|kernek|tudna|segitene|legyen szives|szeretnem|szeretnenk)\b/, INFORMAL = /\b(tudsz|segits|mondd|kerlek|szia|csumi|hali|szeretnek)\b/;
  var formal = function (c, q) { var all = c.msgs.filter(function (m) { return m.r === 'u'; }).map(function (m) { return n(m.t); }).concat([n(q)]).join(' '); return !(INFORMAL.test(all) && !FORMAL.test(all)); };
  var hello = function () { var h = new Date().getHours(); return h < 5 ? 'Jó éjszakát' : h < 10 ? 'Jó reggelt' : h < 18 ? 'Jó napot' : 'Jó estét'; };

  /* ---------- helyi válaszadó ---------- */
  function openNow() { try { return !!G().isOpen(); } catch (e) { return false; } }
  function excAll() {
    var L = (W.GY_CONTENT && W.GY_CONTENT.rendkivuli) || [], d = new Date(), t = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
    var o = L.filter(function (e) { return e && e.from && (e.to || e.from) >= t; }).map(function (e) {
      return e.from + (e.to && e.to !== e.from ? ' – ' + e.to : '') + ': ' + (e.mode === 'zarva' ? 'egész nap zárva' : e.mode === 'egesz' ? 'egész nap nyitva' : (e.slots || []).join(' és ')) + (e.note ? ' (' + e.note + ')' : '');
    });
    return o.length ? '\nRendkívüli nyitvatartás (ezeken a napokon felülírja a heti rendet):\n' + o.join('\n') : '';
  }
  function hoursAll() { try { var days = ['Vasárnap', 'Hétfő', 'Kedd', 'Szerda', 'Csütörtök', 'Péntek', 'Szombat'], o = [1, 2, 3, 4, 5, 6, 0]; return o.map(function (d) { return days[d] + ': ' + G().hoursText(d); }).join('\n') + excAll(); } catch (e) { return ''; } }
  function nextOpenTxt() { try { var x = G().nextOpen(); if (!x) return ''; return x.today ? 'ma ' + x.time : (x.name || '') + (x.date ? ' (' + x.date + ')' : '') + ' ' + x.time; } catch (e) { return ''; } }
  function local(q, f, c) {
    var t = n(q), now = new Date(), ct = G().contact || C.contact || {}, r = null, used = null, link = null;
    if (/koszon|koszi|thx|viszlat/.test(t)) r = 'Szívesen! 😊';
    else if (/^(szia|hello|helo|szervusz|jo napot|jo reggelt|jo estet|csao|hali|udv)/.test(t)) r = hello() + '! Miben segíthetek? 🙂';
    else if (/hany ora|mennyi az ido/.test(t)) r = 'Most ' + now.toLocaleTimeString('hu-HU', { hour: '2-digit', minute: '2-digit' }) + ' van. 🕐';
    else if (/milyen nap|datum|hanyadika/.test(t)) r = 'Ma ' + now.toLocaleDateString('hu-HU', { dateStyle: 'full' }) + ' van. 📅';
    else if (/nyitva|nyitvatart|zarva|mikor nyit|mikor zar|hanyig|hanykor/.test(t)) { var h = hoursAll(); r = (openNow() ? 'Most nyitva vagyunk. ✅' : 'Most zárva vagyunk.' + (nextOpenTxt() ? ' Legközelebbi nyitás: ' + nextOpenTxt() + '.' : '') + ' 🔒') + (h ? '\n\nNyitvatartásunk:\n' + h : ''); }
    else if (/telefon|hivj|hivas|szamotok|elerhetos|email|e mail|\bcim\b|hol vagytok|hol talaltok|hol talalhatlak|hol van a gyogyszertar|merre vagytok/.test(t)) r = 'Gondviselés Gyógyszertár\n📍 ' + str(ct.address) + '\n📞 ' + str(ct.phone) + (ct.email ? '\n✉️ ' + ct.email : '');
    if (r) return { reply: r, followUps: [], l: linksFor(q, r) };
    var qa = rankQA(q); if (qa[0] && qa[0].s > .3) { used = qa[0].e; return { reply: used.a, followUps: qa.slice(1, 4).filter(function (x) { return x.s > .1; }).map(function (x) { return x.e.q; }), l: linksFor(q, used.q + ' ' + used.a) }; }
    var rc = rankCh(q, 4);
    if (rc[0] && rc[0].s > .14) {
      var best = rc[0].c, txt = best.t.length > 380 ? best.t.slice(0, 380).replace(/\s+\S*$/, '') + '…' : best.t;
      var ll = linksFor(q, txt); if (!ll.some(function (x) { return x.u === best.u; })) ll.unshift({ t: '🔗 ' + best.s, u: best.u }); return { reply: 'A weboldalunkon ezt találtam („' + best.s + '”):\n\n' + txt, followUps: [], l: ll.slice(0, 3) };
    }
    return { reply: (f ? 'Erre sajnos nem találok pontos választ a weboldalunkon. Kérdezze gyógyszerészeinket telefonon: ' : 'Erre sajnos nem találok pontos választ a weboldalon. Kérdezd gyógyszerészeinket telefonon: ') + str(ct.phone) + ' 📞', followUps: ['Mikor vagytok nyitva?', 'Hol találtok meg?'] };
  }

  /* ---------- Worker (Cloudflare Workers AI) ---------- */
  function sysPrompt(q, c) {
    var ct = G().contact || C.contact || {}, d = new Date(), rc = rankCh(q, 7), qa = rankQA(q).filter(function (x) { return x.s > .08; }).slice(0, 5);
    var ctx = rc.map(function (x) { return '[Forrás: ' + x.c.s + ' – ' + x.c.u + '] ' + x.c.t; }).join('\n');
    var p = 'Egy magyar gyógyszertár (Gondviselés Gyógyszertár, Orgovány) udvarias, magyarul válaszoló virtuális asszisztense vagy. A weboldalon található információkról tájékoztatsz: nyitvatartás, elérhetőségek, szolgáltatások, hírek, receptek, dokumentumok, a weboldal használata.\n' +
      (str(A.extra, '', 1500) ? 'Az üzemeltető kiegészítő utasítása: ' + str(A.extra, '', 1500) + '\n' : '') +
      'Aktuális idő: ' + d.toLocaleTimeString('hu-HU') + ', ' + d.toLocaleDateString('hu-HU', { dateStyle: 'full' }) + '. A gyógyszertár most ' + (openNow() ? 'NYITVA' : 'ZÁRVA') + (openNow() ? '' : (nextOpenTxt() ? ' (legközelebbi nyitás: ' + nextOpenTxt() + ')' : '')) + '.\n' +
      'Elérhetőség: telefon ' + str(ct.phone) + ', cím ' + str(ct.address) + ', e-mail ' + str(ct.email) + '.\nNyitvatartás:\n' + hoursAll() + '\n' +
      'Megerősített tények: fizetés készpénzzel, bankkártyával és egészségpénztári kártyával lehetséges, az OTP-s egészségpénztári kártya KIVÉTELÉVEL mindegyiket elfogadjuk (OTP-s egészségpénztári számlára számlát kiállítunk, de a kártyát nem fogadjuk el). Szolgáltatások: gyógyszer-, gyógyhatású készítmény- és gyógyászati segédeszköz-ellátás; havi akciók (Szimpatika hálózat); online: Web gyógyszerész (tünetkereső/panaszkereső, dokumentumtár, receptek, blog) és ismeretterjesztő játékok. A szolgáltatásokról kérdezve részletesen, barátságosan mesélj. Az oldal fülei: Akcióink, Szolgáltatások, Híreink, Ismeretterjesztő játékok, Web gyógyszerész, Nyitvatartás, Térkép, Kapcsolat – ha valamelyik releváns, említsd névvel (a böngésző gombként linkeli).\n' +
      'SZABÁLYOK: Weboldalra, nyitvatartásra, árra, szolgáltatásra vonatkozó tényt KIZÁRÓLAG az alábbi forrásokból add meg; ha nincs benne, mondd meg, hogy nem tudod, és javasold a telefonos megkeresést. Soha ne találj ki adatot. ' +
      'Orvosi vagy gyógyszerészi tanácsot, diagnózist, adagolást, gyógyszerajánlást SOHA ne adj: erre kezelőorvoshoz vagy a gyógyszerészhez irányíts. Személyes adatot (név, TAJ, telefon, e-mail, betegség) ne kérj. ' +
      'Alapértelmezetten magázódj, tegezésre tegezz. Röviden, barátságosan, ízléses emojikkal válaszolj. Ha hibáztál, ismerd el. Válaszod KIZÁRÓLAG JSON: {"reply":"...","followUps":["...","...","..."]} (3 várható következő kérdéssel).\n' +
      (qa.length ? 'Tudásbázis (kérdés – válasz):\n' + qa.map(function (x) { return x.e.q + ' – ' + x.e.a; }).join('\n') + '\n' : '') +
      'A weboldal releváns tartalma:\n' + ctx;
    return p.slice(0, 9000);
  }
  function ask(c, q) {
    var u = WURL(); if (!u || !W.fetch || !S.ok) return Promise.resolve(null);   // hozzájárulás nélkül nincs külső küldés
    var ac = W.AbortController ? new AbortController() : null, to = setTimeout(function () { if (ac) ac.abort(); }, 22000);
    var h = c.msgs.filter(function (m) { return m.r === 'u' || m.r === 'a'; }).slice(-12).map(function (m) { return { role: m.r === 'u' ? 'user' : 'model', text: m.t }; });
    return W.fetch(u, { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'omit', referrerPolicy: 'no-referrer', signal: ac ? ac.signal : undefined, body: JSON.stringify({ system: sysPrompt(q, c), history: h, message: q }) })
      .then(function (r) { return r.json().then(function (j) { return { st: r.status, j: j }; }); })
      .then(function (x) { if (x.st === 429) return { limit: true }; var j = x.j; return j && j.reply ? { reply: String(j.reply), followUps: (Array.isArray(j.followUps) ? j.followUps : []).map(String).slice(0, 3) } : null; })
      .catch(function () { return null; }).then(function (v) { clearTimeout(to); return v; });
  }

  /* ---------- felület ---------- */
  var CSS = '#gy-ai-root{--g:#2E7D32;--gd:#1b5e20;--gx:#1b4d3e;--bd:#e3ebe5;font-family:inherit}#gy-ai-root *{box-sizing:border-box}' +
    '#gyai{position:fixed;right:16px;bottom:calc(92px + env(safe-area-inset-bottom,0px));width:min(396px,calc(100vw - 24px));height:min(620px,calc(100dvh - 132px));display:none;flex-direction:column;background:#fff;border-radius:22px;box-shadow:0 24px 60px rgba(16,40,28,.28),0 2px 10px rgba(16,40,28,.12);overflow:hidden;z-index:15001;border:1px solid rgba(46,125,50,.14);opacity:0;transform:translateY(14px) scale(.98);transition:opacity .22s ease,transform .22s ease}' +
    '#gyai.o{display:flex}#gyai.v{opacity:1;transform:none}' +
    '#gyai .hd{display:flex;align-items:center;gap:10px;padding:14px 12px 14px 16px;background:linear-gradient(135deg,#2E7D32 0%,#1b5e20 100%);color:#fff}' +
    '#gyai .av{width:38px;height:38px;border-radius:50%;background:rgba(255,255,255,.18);display:grid;place-items:center;flex:none;backdrop-filter:blur(6px)}' +
    '#gyai .tt{flex:1;min-width:0;line-height:1.2}#gyai .tt b{display:block;font-size:15.5px;font-weight:800;letter-spacing:.01em}#gyai .tt small{display:flex;align-items:center;gap:6px;font-size:12px;opacity:.92}' +
    '#gyai .dot{width:8px;height:8px;border-radius:50%;background:#7CFF8F;box-shadow:0 0 0 0 rgba(124,255,143,.7);animation:gyaiP 2s infinite}@keyframes gyaiP{0%{box-shadow:0 0 0 0 rgba(124,255,143,.65)}70%{box-shadow:0 0 0 7px rgba(124,255,143,0)}100%{box-shadow:0 0 0 0 rgba(124,255,143,0)}}' +
    '#gyai .ib{width:34px;height:34px;border:0;border-radius:50%;background:rgba(255,255,255,.14);color:#fff;cursor:pointer;display:grid;place-items:center;transition:background .15s}#gyai .ib:hover{background:rgba(255,255,255,.28)}' +
    '#gyai .ms{flex:1;overflow:auto;padding:16px 14px 8px;display:flex;flex-direction:column;gap:10px;background:linear-gradient(180deg,#f5faf6 0%,#fff 60%);scroll-behavior:smooth}' +
    '#gyai .m{max-width:86%;padding:10px 14px;border-radius:18px;line-height:1.45;font-size:14.5px;word-wrap:break-word;overflow-wrap:anywhere;animation:gyaiIn .25s ease}@keyframes gyaiIn{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}' +
    '#gyai .m.u{align-self:flex-end;background:linear-gradient(135deg,#2E7D32,#25692a);color:#fff;border-bottom-right-radius:6px;box-shadow:0 4px 12px rgba(46,125,50,.25)}' +
    '#gyai .m.a{align-self:flex-start;background:#fff;color:#334155;border:1px solid var(--bd);border-bottom-left-radius:6px;box-shadow:0 2px 8px rgba(20,50,30,.06)}#gyai .m.a a{color:#1b5e20;font-weight:700;word-break:break-all}' +
    '#gyai .m.w{align-self:center;max-width:94%;background:#fff6e5;color:#7a4a00;border:1px solid #ffe0a8;font-size:13.5px;text-align:center}' +
    '#gyai .m p{margin:0 0 6px}#gyai .m p:last-child{margin:0}#gyai .m ul{margin:4px 0 4px 18px;padding:0}' +
    '#gyai .ty{display:inline-flex;gap:4px;padding:4px 2px}#gyai .ty i{width:7px;height:7px;border-radius:50%;background:#9bb8a0;animation:gyaiT 1.1s infinite}#gyai .ty i:nth-child(2){animation-delay:.15s}#gyai .ty i:nth-child(3){animation-delay:.3s}@keyframes gyaiT{0%,60%,100%{transform:translateY(0);opacity:.5}30%{transform:translateY(-4px);opacity:1}}' +
    '#gyai .lk{display:flex;flex-wrap:wrap;gap:7px;margin:-2px 0 2px}#gyai .lb{display:inline-flex;align-items:center;gap:6px;padding:8px 13px;border-radius:12px;background:linear-gradient(135deg,#2E7D32,#1f9d62);color:#fff!important;font-weight:700!important;font-size:13px;text-decoration:none;box-shadow:0 4px 12px rgba(46,125,50,.28);transition:transform .15s,box-shadow .15s;word-break:normal!important}#gyai .lb:after{content:"\\2192";font-weight:800}#gyai .lb:hover{transform:translateY(-1px);box-shadow:0 7px 16px rgba(46,125,50,.36)}#gyai .fu{display:flex;flex-wrap:wrap;gap:7px;margin:-2px 0 2px}#gyai .fu button{border:1px solid rgba(46,125,50,.4);background:#fff;color:#1b5e20;border-radius:999px;padding:6px 12px;cursor:pointer;font:inherit;font-size:13px;font-weight:600;transition:all .15s}#gyai .fu button:hover{background:#2E7D32;color:#fff}' +
    '#gyai form{display:flex;gap:8px;padding:10px 12px 8px;background:#fff;border-top:1px solid var(--bd)}#gyai input[type=text]{flex:1;min-width:0;padding:12px 16px;border-radius:999px;border:1.5px solid #d6e2d9;background:#f7faf8;font:inherit;font-size:16px;color:#334155;outline:none;transition:border .15s,box-shadow .15s}#gyai input[type=text]:focus{border-color:#2E7D32;box-shadow:0 0 0 3px rgba(46,125,50,.15);background:#fff}' +
    '#gyai .sd{width:44px;height:44px;border:0;border-radius:50%;background:linear-gradient(135deg,#2E7D32,#1b5e20);color:#fff;cursor:pointer;display:grid;place-items:center;box-shadow:0 4px 12px rgba(46,125,50,.35);flex:none;transition:transform .15s}#gyai .sd:hover{transform:scale(1.06)}#gyai .sd:disabled{opacity:.5;cursor:default;transform:none}' +
    '#gyai .ft{padding:0 14px 10px;font-size:11.5px;color:#8a949e;text-align:center;background:#fff;line-height:1.35}#gyai .ft a{color:#5f7d68}' +
    '#gyai .cs{position:absolute;inset:66px 0 0 0;background:#fff;display:none;flex-direction:column;z-index:3}#gyai .cs.o{display:flex}' +
    '#gyai .cs .top{padding:12px 14px;display:flex;gap:8px;border-bottom:1px solid var(--bd)}#gyai .cs .top button{flex:1;padding:10px 12px;border-radius:12px;border:1.5px solid #cfe0d3;background:#f4faf5;color:#1b5e20;font:inherit;font-weight:700;font-size:13.5px;cursor:pointer}#gyai .cs .top button.dg{flex:none;color:#b3261e;border-color:#f0cfcc;background:#fff6f5}' +
    '#gyai .cs ul{list-style:none;margin:0;padding:8px 10px;overflow:auto;flex:1}#gyai .cs li{display:flex;align-items:center;gap:6px;border-radius:12px;padding:2px}#gyai .cs li.on{background:#eef7ef}#gyai .cs li button.t{flex:1;min-width:0;text-align:left;border:0;background:none;padding:10px;cursor:pointer;font:inherit;color:#334155;border-radius:10px}#gyai .cs li button.t b{display:block;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#gyai .cs li button.t small{color:#8a949e;font-size:11.5px}' +
    '#gyai .cs li button.x{border:0;background:none;color:#b3261e;cursor:pointer;width:36px;height:36px;border-radius:50%;display:grid;place-items:center;flex:none}#gyai .cs li button.x:hover{background:#fdecea}' +
    '#gyai .ok{padding:14px;border-top:1px solid var(--bd);background:#f4faf5;font-size:13px;color:#334155;line-height:1.45}#gyai .ok b{color:#1b4d3e}#gyai .ok button{margin-top:10px;width:100%;padding:12px;border:0;border-radius:12px;background:linear-gradient(135deg,#2E7D32,#1b5e20);color:#fff;font:inherit;font-weight:800;cursor:pointer}#gyai .ok a{color:#1b5e20;font-weight:700}' +
    '@media (max-width:520px){#gyai{right:8px;left:8px;width:auto;bottom:calc(84px + env(safe-area-inset-bottom,0px));height:min(78dvh,640px)}}@media (prefers-reduced-motion:reduce){#gyai,#gyai *{animation:none!important;transition:none!important}}';
  var SVG = {
    bot: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="7" width="16" height="12" rx="4"/><path d="M12 7V4M9 12h.01M15 12h.01M9.5 15.5c1.5 1 3.5 1 5 0"/></svg>',
    list: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h10"/></svg>',
    x: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    send: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    del: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/></svg>'
  };
  var root, box, ms, inp, sendBtn, cs, okBox;
  function cur() { for (var i = 0; i < S.convs.length; i++) if (S.convs[i].id === S.cur) return S.convs[i]; return null; }
  function greet() { var w = str(A.welcome, '', 300) || 'Kérdezhet a nyitvatartásról, elérhetőségeinkről, szolgáltatásainkról és a weboldal tartalmáról.'; return { r: 'a', t: hello() + '! ' + w + ' 💊', f: ['Mikor vagytok nyitva?', 'Hol találtok meg?'] }; }
  function newConv() { var c = { id: Date.now(), title: 'Új beszélgetés', msgs: [greet()] }; S.convs.unshift(c); S.convs = S.convs.slice(0, 40); S.cur = c.id; save(); return c; }
  function rich(el, text) {
    String(text).split(/\n{2,}/).forEach(function (blk) {
      var lines = blk.split('\n'), ul = null, p = null;
      lines.forEach(function (ln) {
        var b = /^\s*[-•*]\s+(.*)$/.exec(ln);
        if (b) { if (!ul) { ul = E('ul'); el.appendChild(ul); } var li = E('li'); inline(li, b[1]); ul.appendChild(li); p = null; }
        else { ul = null; if (!p) { p = E('p'); el.appendChild(p); } else p.appendChild(D.createElement('br')); inline(p, ln); }
      });
    });
  }
  function inline(el, t) {
    var re = /(\*\*[^*]+\*\*|https:\/\/[^\s<>"')]+|\b[a-z0-9\-]+\.html(?:#[a-z0-9\-]+)?)/gi, last = 0, m;
    while ((m = re.exec(t))) {
      if (m.index > last) el.appendChild(D.createTextNode(t.slice(last, m.index)));
      var s = m[0];
      if (s.slice(0, 2) === '**') { el.appendChild(E('strong', '', s.slice(2, -2))); }
      else { var a = E('a', '', s.replace(/^https:\/\//, '')); a.href = s; if (/^https:/.test(s)) { a.target = '_blank'; a.rel = 'noopener noreferrer'; } el.appendChild(a); }
      last = m.index + s.length;
    }
    if (last < t.length) el.appendChild(D.createTextNode(t.slice(last)));
  }
  function render() {
    var c = cur(); if (!c) c = newConv();
    ms.textContent = '';
    c.msgs.forEach(function (m, i) {
      var b = E('div', 'm ' + m.r);
      if (m.r === 'p') { b.className = 'm a'; var t = E('span', 'ty'); t.appendChild(E('i')); t.appendChild(E('i')); t.appendChild(E('i')); b.appendChild(t); }
      else rich(b, m.t);
      ms.appendChild(b);
      if (m.l && m.l.length) { var lk = E('div', 'lk'); m.l.slice(0, 3).forEach(function (x) { if (!/^[a-z0-9\-]+\.html(#[a-z0-9\-]+)?$/i.test(x.u)) return; var a = E('a', 'lb', x.t); a.href = x.u; a.addEventListener('click', function () { var pg = ((W.location.pathname.split('/').pop() || 'index').replace(/\.html$/i, '') + '.html'); if (x.u.split('#')[0] === pg || (pg === '' && x.u.indexOf('index.html') === 0)) close(); }); lk.appendChild(a); }); ms.appendChild(lk); }
      if (i === c.msgs.length - 1 && m.f && m.f.length && (!WURL() || S.ok)) { var f = E('div', 'fu'); m.f.slice(0, 3).forEach(function (q) { var x = E('button', '', q); x.type = 'button'; x.onclick = function () { send(q); }; f.appendChild(x); }); ms.appendChild(f); }
    });
    ms.scrollTop = ms.scrollHeight;
    var needOk = !!WURL() && !S.ok;
    okBox.style.display = needOk ? 'block' : 'none'; $('form', box).style.display = needOk ? 'none' : 'flex';
  }
  function list() {
    cs.textContent = '';
    var top = E('div', 'top'), nb = E('button', '', '＋ Új beszélgetés'), da = E('button', 'dg', 'Összes törlése'); nb.type = da.type = 'button';
    nb.onclick = function () { newConv(); cs.classList.remove('o'); render(); };
    da.onclick = function () { if (W.confirm('Biztosan törli az összes beszélgetést ezen az eszközön?')) { S.convs = []; S.cur = null; newConv(); cs.classList.remove('o'); render(); } };
    top.appendChild(nb); top.appendChild(da); cs.appendChild(top);
    var ul = E('ul');
    S.convs.forEach(function (c) {
      var li = E('li', c.id === S.cur ? 'on' : ''), t = E('button', 't'), b = E('b', '', c.title), sm = E('small', '', new Date(c.id).toLocaleString('hu-HU', { dateStyle: 'medium', timeStyle: 'short' }) + ' · ' + c.msgs.filter(function (m) { return m.r === 'u'; }).length + ' kérdés');
      t.type = 'button'; t.appendChild(b); t.appendChild(sm); t.onclick = function () { S.cur = c.id; save(); cs.classList.remove('o'); render(); };
      var x = E('button', 'x'); x.type = 'button'; x.innerHTML = SVG.del; x.setAttribute('aria-label', 'Beszélgetés törlése: ' + c.title); x.title = 'Beszélgetés törlése';
      x.onclick = function (e) { e.stopPropagation(); if (!W.confirm('Törli ezt a beszélgetést?\n„' + c.title + '”')) return; S.convs = S.convs.filter(function (k) { return k.id !== c.id; }); if (S.cur === c.id) { S.cur = S.convs[0] ? S.convs[0].id : null; if (!S.cur) newConv(); } save(); list(); render(); };
      li.appendChild(t); li.appendChild(x); ul.appendChild(li);
    });
    cs.appendChild(ul);
  }
  var busy = false;
  function consentOk() { return !WURL() || !!S.ok; }
  function send(q) {
    q = String(q || '').trim(); if (!q || busy) return;
    if (!consentOk()) { render(); return; }   /* hozzájárulás nélkül semmilyen üzenet nem indulhat (gombról sem) */ var c = cur() || newConv(); inp.value = '';
    for (var i = 0; i < PII.length; i++) if (PII[i][0].test(q)) { c.msgs.push({ r: 'w', t: '⚠️ A szövegben ' + PII[i][1] + ' látok. Kérem, ne adjon meg személyes adatot: az üzenetet nem küldtem el.' }); save(); render(); return; }
    var f = formal(c, q);
    if (health(q)) { c.msgs.push({ r: 'u', t: q }); c.msgs.push({ r: 'a', t: 'Megértem, hogy fontos kérdés, de betegségekről, tünetekről, gyógyszerekről és adagolásról nem adhatok tájékoztatást. 🩺 ' + (f ? 'Kérdezze meg' : 'Kérdezd meg') + ' kezelőorvosát vagy gyógyszerészeinket – ők személyre szabottan tudnak segíteni.' + (str((G().contact || C.contact || {}).phone) ? ' Telefon: ' + str((G().contact || C.contact).phone) + '.' : ''), f: ['Mikor vagytok nyitva?'], l: linksFor(q, '', true) }); save(); render(); return; }
    if (c.title === 'Új beszélgetés') c.title = q.slice(0, 32);
    var before = { msgs: c.msgs.slice() }; c.msgs.push({ r: 'u', t: q }, { r: 'p', t: '' }); busy = true; sendBtn.disabled = true; render();
    var go = WURL() ? ask(before, q) : Promise.resolve(null);
    go.then(function (a) {
      var note = '';
      if (a && a.limit) { note = '⏳ Most sok a kérés, ezért egyszerűbb (offline) válasszal segítek. '; a = null; }
      if (!a) a = local(q, f, c); if (note) a.reply = note + a.reply;
      c.msgs = c.msgs.filter(function (m) { return m.r !== 'p'; }); c.msgs.push({ r: 'a', t: a.reply, f: a.followUps, l: a.l || linksFor(q, a.reply) }); save(); busy = false; sendBtn.disabled = false; render(); inp.focus();
    });
  }
  function build() {
    if (root) return;
    var st = D.createElement('style'); st.textContent = CSS; D.head.appendChild(st);
    root = E('div'); root.id = 'gy-ai-root';
    box = E('div'); box.id = 'gyai'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', NAME); box.setAttribute('aria-modal', 'false');
    box.innerHTML = '<div class="hd"><div class="av">' + SVG.bot + '</div><div class="tt"><b>' + NAME + '</b><small><span class="dot"></span>Gondviselés Gyógyszertár · mindig elérhető</small></div><button class="ib" id="gyai-l" type="button" aria-label="Beszélgetések" title="Beszélgetések">' + SVG.list + '</button><button class="ib" id="gyai-x" type="button" aria-label="Bezárás" title="Bezárás">' + SVG.x + '</button></div>' +
      '<div class="cs" id="gyai-cs"></div><div class="ms" id="gyai-ms" aria-live="polite"></div>' +
      '<div class="ok" id="gyai-ok" style="display:none"><b>Mielőtt elkezdi:</b> az AI asszisztens mesterséges intelligenciával működik, <b>tévedhet</b>: a válaszai hibásak, pontatlanok vagy hiányosak lehetnek, ezért a fontos információkat (pl. nyitvatartás, elérhetőség) kérjük, ellenőrizze, és a válaszai nem helyettesítik az orvos vagy a gyógyszerész tanácsát. Az Ön üzenete, a beszélgetés utolsó üzenetei és a weboldalról kivont szövegrészek a Cloudflare szerverére kerülnek feldolgozásra (Workers AI), az Európai Gazdasági Térségen kívülre is. <b>Kérjük, ne írjon be személyes vagy egészségügyi adatot.</b> A Cloudflare a beküldött tartalmat nem használja modelltanításra. A beszélgetéseket csak az Ön eszköze őrzi, bármikor törölheti. <a href="adatkezeles.html#ai-asszisztens" target="_blank" rel="noopener">Részletek az adatkezelési tájékoztatóban</a>.<button type="button" id="gyai-ok-b">Értem, elfogadom, és folytatom</button></div>' +
      '<form autocomplete="off"><input type="text" maxlength="500" placeholder="Írja ide a kérdését…" aria-label="Kérdés"><button class="sd" type="submit" aria-label="Küldés">' + SVG.send + '</button></form>' +
      '<div class="ft">AI-válasz: tájékoztató jellegű, nem orvosi tanács. Ne adjon meg személyes adatot.</div>';
    root.appendChild(box); D.body.appendChild(root);
    ms = $('#gyai-ms', box); cs = $('#gyai-cs', box); okBox = $('#gyai-ok', box); inp = $('input', box); sendBtn = $('.sd', box);
    $('#gyai-x', box).onclick = close; $('#gyai-l', box).onclick = function () { if (cs.classList.contains('o')) cs.classList.remove('o'); else { list(); cs.classList.add('o'); } };
    $('#gyai-ok-b', box).onclick = function () { S.ok = Date.now(); S.p = 'cf'; save(); render(); setTimeout(function () { inp.focus(); }, 50); setTimeout(loadPages, 300); };
    $('form', box).onsubmit = function (e) { e.preventDefault(); send(inp.value); };
    D.addEventListener('keydown', function (e) { if (e.key === 'Escape' && box.classList.contains('o')) close(); });
    var nr = (C.receptek || []).length; if (nr) BASEQA.push({ q: 'Hol találok recepteket?', k: 'recept, receptek, főzés, sütés, étel, hozzávaló, ebéd, vacsora', a: 'A **Receptek** oldalunkon ' + nr + ' recept található – nézzen be, és válogasson! 🍲' });
    QA = parseQA(A.qa).concat(BASEQA); fromContent();
  }
  function open() {
    build(); box.classList.add('o'); setTimeout(function () { box.classList.add('v'); }, 10);
    var p = D.getElementById('quick-phone-panel'); if (p) p.classList.remove('is-open');
    W.GYAI.isOpen = true; render(); setTimeout(function () { if (inp && inp.offsetParent) inp.focus(); }, 260); setTimeout(loadPages, 700);
    try { if (W.gysztStat) W.gysztStat('ai_chat_open'); } catch (e) {}
    try { W.dispatchEvent(new CustomEvent('gyai-open')); } catch (e) {}
  }
  function close() { if (!box) return; box.classList.remove('v'); setTimeout(function () { box.classList.remove('o'); }, 200); W.GYAI.isOpen = false; try { W.dispatchEvent(new CustomEvent('gyai-close')); } catch (e) {} }
  W.GYAI = { open: open, close: close, toggle: function () { if (box && box.classList.contains('o')) close(); else open(); }, isOpen: false };
  try { W.dispatchEvent(new CustomEvent('gyai-ready')); } catch (e) {}
})();
