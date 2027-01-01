/* Gondviselés Gyógyszertár – QR-játék (qrjatek.html)
   - A játékokat az admin hozza létre; a közzétett adatok a qr/ mappában vannak (qr/index.js + qr/<azonosító>.json + qr/img/).
   - Személyes adat nincs: a haladás és a részvétel ténye csak a készüléken (localStorage: gy_qr_s_*, gy_qr_done_*) van.
   - A játék végén egy véletlen, egyszer használatos kód (QR) készül; ennek csak a pontszáma kerül a Firestore-ba (qr_claims), név/IP nélkül.
   - A helyes válaszok kivonatként (SHA-256) vannak a nyilvános fájlban, így nem olvashatók ki közvetlenül. */
(function () {
  'use strict';
  var D = document, W = window;
  var IDX = W.GY_QR || { games: [] };
  var root = D.getElementById('qj'); if (!root) return;
  var E = function (t, c, x) { var e = D.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  var $ = function (s, r) { return (r || D).querySelector(s); };
  var MAXTRY_TEXT = 5;
  var G = null, ST = null, SKEY = '', DKEY = '', view = '', curTask = null, rulesBtn = null;

  /* ---------- segédek ---------- */
  function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim(); }
  function sha(t) {
    if (!(W.crypto && W.crypto.subtle)) return Promise.reject(new Error('nocrypto'));
    return W.crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)).then(function (b) { return Array.prototype.map.call(new Uint8Array(b), function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); });
  }
  function rnd() { var a = new Uint8Array(16); W.crypto.getRandomValues(a); return Array.prototype.map.call(a, function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); }
  function lsGet(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  function lsDel(k) { try { localStorage.removeItem(k); } catch (e) {} }
  function clear(el) { while (el.firstChild) el.removeChild(el.firstChild); return el; }
  function para(el, t) { String(t || '').split(/\n{2,}/).forEach(function (p) { if (!p.trim()) return; var x = E('p'); p.split('\n').forEach(function (l, i) { if (i) x.appendChild(D.createElement('br')); x.appendChild(D.createTextNode(l)); }); el.appendChild(x); }); }
  function okPath(p) { return /^[A-Za-z0-9_\-.\/]+$/.test(String(p || '')) && p.indexOf('..') < 0; }
  function findGame(id) { for (var i = 0; i < IDX.games.length; i++) if (IDX.games[i].id === id) return IDX.games[i]; return null; }
  function fb() { var f = IDX.fb; return f && f.projectId && f.apiKey ? f : null; }
  function fsUrl(col, id) { var f = fb(); return 'https://firestore.googleapis.com/v1/projects/' + encodeURIComponent(f.projectId) + '/databases/(default)/documents/' + col + (id ? '/' + encodeURIComponent(id) : ''); }
  function save() { if (ST) lsSet(SKEY, ST); }

  /* ---------- keret, szabály-ablak ---------- */
  var stage = E('div', 'qj-stage'); root.appendChild(stage);
  function setView(v) { view = v; root.setAttribute('data-view', v); W.scrollTo(0, 0); }
  function head(title, sub) { var h = E('div', 'qj-head'); h.appendChild(E('div', 'qj-kicker', 'QR-játék')); h.appendChild(E('h1', '', title)); if (sub) h.appendChild(E('p', 'qj-sub', sub)); return h; }
  function btn(label, cls, fn) { var b = E('button', 'qj-btn ' + (cls || ''), label); b.type = 'button'; if (fn) b.addEventListener('click', fn); return b; }
  function note(t, cls) { var n = E('div', 'qj-note ' + (cls || ''), t); return n; }

  var DEFAULT_RULES = 'A játék lényege: a gyógyszertárban és a weboldalon elrejtett QR-kódok mögött kérdések, feladatok várnak.\n\nHogyan játssz?\n• Olvasd be a játék indító QR-kódját, vagy add meg a 6 jegyű kódját – így lépsz be a játékba.\n• Olvass be egy feladat-QR-kódot a beépített olvasóval vagy a telefon kamerájával: megjelenik a kérdés.\n• Válaszolj a kérdésre: begépelheted a választ, vagy kiválaszthatod a helyes gombot.\n• Helytelen válasz esetén újra próbálkozhatsz (szöveges válasznál legfeljebb 5-ször, a választógombos feladatnál legfeljebb annyiszor, ahány válaszlehetőség van). A feladatot ki is hagyhatod.\n\nPontozás:\n• Minden helyesen megoldott feladat pontot ér.\n• Minél többször próbálkoztál egy feladatnál, annál több hibapontot kapsz – a hibapontból minél kevesebb, annál jobb.\n• A végén a pontokból levonjuk a hibapontokat: ez az összesített pontszámod.\n\nA játék végén kapott QR-kódot mutasd meg a gyógyszertárban: a munkatárs beolvassa, és egyszer érvényesíti. Ugyanazon a készüléken a játékot csak a munkatárs jóváhagyásával lehet újra játszani.';
  function openRules() {
    var m = $('#qj-rules'); if (m) { m.hidden = false; return; }
    m = E('div', 'qj-modal'); m.id = 'qj-rules'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true');
    var box = E('div', 'qj-modal-box'); var x = E('button', 'qj-x', '×'); x.type = 'button'; x.setAttribute('aria-label', 'Bezárás'); x.onclick = function () { m.hidden = true; };
    box.appendChild(x); box.appendChild(E('h2', '', 'Játékszabályok')); para(box, (G && G.rules) || DEFAULT_RULES);
    m.appendChild(box); m.addEventListener('click', function (e) { if (e.target === m) m.hidden = true; }); D.body.appendChild(m);
  }
  function showRulesBtn(on) {
    if (!rulesBtn) { rulesBtn = E('button', 'qj-fab', '? Szabály'); rulesBtn.type = 'button'; rulesBtn.setAttribute('aria-label', 'Játékszabályok megnyitása'); rulesBtn.onclick = openRules; D.body.appendChild(rulesBtn); }
    rulesBtn.hidden = !on;
  }
  D.addEventListener('keydown', function (e) { if (e.key === 'Escape') { var m = $('#qj-rules'); if (m) m.hidden = true; var l = $('#qj-lb'); if (l) l.remove(); var s = $('#qj-scan'); if (s) closeScan(); } });

  /* ---------- játék betöltése, állapot ---------- */
  function loadGame(id) {
    var meta = findGame(id); if (!meta) return Promise.reject(new Error('nincs'));
    return W.fetch('qr/' + encodeURIComponent(id) + '.json?v=' + encodeURIComponent(IDX.rev || ''), { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error('nincs'); return r.json(); }).then(function (j) {
      G = j; G.id = id; G.active = meta.active !== false; SKEY = 'gy_qr_s_' + id; DKEY = 'gy_qr_done_' + id;
      ST = lsGet(SKEY); if (!ST || typeof ST !== 'object') ST = { entered: false, started: false, tasks: {}, finished: false };
      return G;
    });
  }
  function tstate(tid) { if (!ST.tasks[tid]) ST.tasks[tid] = { st: 'new', att: 0, wr: [], found: false }; return ST.tasks[tid]; }
  function maxTry(t) { return t.type === 'choice' ? Math.max(1, (t.ch || []).length) : MAXTRY_TEXT; }
  function totals() {
    var p = 0, f = 0, ok = 0, done = 0;
    G.tasks.forEach(function (t) { var s = tstate(t.id); if (s.st === 'ok') { p += (t.points | 0); f += s.att; ok++; } if (s.st === 'ok' || s.st === 'fail' || s.st === 'skip') done++; });
    return { points: p, frag: f, net: p - f, ok: ok, done: done, all: G.tasks.length };
  }

  /* ---------- belépés (kód / QR) ---------- */
  function codeBoxes(onDone) {
    var wrap = E('div', 'qj-code'), boxes = [];
    for (var i = 0; i < 6; i++) { (function (i) { var b = E('input', 'qj-digit'); b.type = 'text'; b.inputMode = 'numeric'; b.maxLength = 1; b.autocomplete = 'off'; b.setAttribute('aria-label', (i + 1) + '. számjegy');
      b.addEventListener('input', function () { b.value = b.value.replace(/\D/g, '').slice(0, 1); if (b.value && boxes[i + 1]) boxes[i + 1].focus(); chk(); });
      b.addEventListener('keydown', function (e) { if (e.key === 'Backspace' && !b.value && boxes[i - 1]) { boxes[i - 1].focus(); } });
      b.addEventListener('paste', function (e) { var t = ((e.clipboardData || W.clipboardData).getData('text') || '').replace(/\D/g, '').slice(0, 6); if (!t) return; e.preventDefault(); t.split('').forEach(function (c, k) { boxes[k].value = c; }); (boxes[Math.min(5, t.length)] || boxes[5]).focus(); chk(); });
      boxes.push(b); wrap.appendChild(b); })(i); }
    function chk() { var v = boxes.map(function (b) { return b.value; }).join(''); if (v.length === 6) onDone(v); }
    wrap.getValue = function () { return boxes.map(function (b) { return b.value; }).join(''); };
    wrap.reset = function () { boxes.forEach(function (b) { b.value = ''; }); boxes[0].focus(); };
    return wrap;
  }
  function viewEntry(msg, only) {
    setView('entry'); showRulesBtn(false); G = null; ST = null;
    var s = clear(stage), meta = only ? findGame(only) : null;
    s.appendChild(head(meta ? meta.title : 'Lépj be a játékba', meta ? (meta.desc || '') : 'Add meg a játék 6 jegyű kódját, vagy olvasd be az indító QR-kódot.'));
    var card = E('div', 'qj-card qj-center');
    if (msg) card.appendChild(note(msg, 'warn'));
    card.appendChild(E('div', 'qj-label', '6 jegyű játékkód'));
    var cb = codeBoxes(function (v) { tryCode(v, cb, card); }); card.appendChild(cb);
    var row = E('div', 'qj-row'); row.appendChild(btn('📷 Beolvasás kamerával', 'primary', function () { startScan(onScan); })); card.appendChild(row);
    card.appendChild(E('p', 'qj-muted', 'A kód a gyógyszertárban kihelyezett játékismertetőn, vagy az indító QR-kód mellett található.'));
    s.appendChild(card);
    var list = (IDX.games || []).filter(function (g) { return g.card && g.active !== false; });
    if (!meta && list.length) { var l = E('div', 'qj-card'); l.appendChild(E('h2', '', 'Nyilvános játékok')); list.forEach(function (g) { var a = E('a', 'qj-link'); a.href = '/qrjatek?e=' + encodeURIComponent(g.id); a.appendChild(E('b', '', g.title)); if (g.desc) a.appendChild(E('small', '', g.desc)); l.appendChild(a); }); s.appendChild(l); }
  }
  function tryCode(v, cb, card) {
    sha('gyqr|' + v).then(function (h) {
      var g = null; (IDX.games || []).forEach(function (x) { if (x.ch === h) g = x; });
      if (!g) { cb.reset(); var old = $('.qj-note', card); if (old) old.remove(); card.insertBefore(note('Ezzel a kóddal nem találunk játékot. Ellenőrizd a számokat, és próbáld újra.', 'warn'), card.firstChild); return; }
      openGame(g.id, null, true);
    }).catch(function () { viewEntry('A kód ellenőrzéséhez biztonságos (https) kapcsolat és modern böngésző szükséges.'); });
  }

  /* ---------- játék megnyitása ---------- */
  function openGame(id, taskId, viaStart) {
    return loadGame(id).then(function () {
      if (!G.active) return viewMsg('Ez a játék jelenleg nem elérhető', 'A játék átmenetileg szünetel. Nézz vissza később!');
      var done = lsGet(DKEY);
      if (done && done.token && !ST.entered) return viewLocked(done);
      if (done && done.token) return viewLocked(done);
      if (viaStart) { ST.entered = true; save(); }
      if (taskId) {
        var t = byId(taskId); if (!t) return viewMsg('Ismeretlen feladat', 'Ez a feladat-kód nem tartozik a játékhoz.');
        if (!ST.entered && !G.allowDirect && !G.seq) return viewEntry('Ehhez a játékhoz előbb az indító QR-kódot kell beolvasnod, vagy meg kell adnod a 6 jegyű játékkódot.', id);
        if (!ST.entered) { ST.entered = true; save(); }
        if (!ST.started) { ST.started = true; save(); }
        tstate(taskId).found = true; save(); return viewTask(taskId);
      }
      return ST.started ? viewPlay() : viewLobby();
    }).catch(function () { viewMsg('A játék nem tölthető be', 'Ellenőrizd az internetkapcsolatot, és próbáld újra. Ha a gond nem szűnik, szólj a gyógyszertár munkatársának.'); });
  }
  function byId(tid) { for (var i = 0; i < G.tasks.length; i++) if (G.tasks[i].id === tid) return G.tasks[i]; return null; }
  function viewMsg(t, m) { setView('msg'); showRulesBtn(false); var s = clear(stage); s.appendChild(head(t)); var c = E('div', 'qj-card qj-center'); c.appendChild(E('p', '', m)); c.appendChild(btn('Vissza a kezdőlapra', 'primary', function () { viewEntry(); })); s.appendChild(c); }

  /* „egyesével” mód (G.seq): a feladatok QR nélkül, sorban is megnyithatók */
  function nextPending(fromId) {
    var i0 = fromId ? G.tasks.indexOf(byId(fromId)) : -1, n = G.tasks.length;
    for (var k = 1; k <= n; k++) { var t = G.tasks[(i0 + k) % n]; if (t.id !== fromId && tstate(t.id).st === 'new') return t; }
    return null;
  }

  function viewLobby() {
    setView('lobby'); showRulesBtn(true);
    var s = clear(stage); s.appendChild(head(G.title, G.desc));
    var c = E('div', 'qj-card');
    c.appendChild(E('h2', '', G.tasks.length + ' feladat vár rád'));
    var ul = E('ul', 'qj-list'); [G.seq ? 'Egyesével végigmehetsz a feladatokon – nem kell mindegyikhez külön QR-kódot beolvasnod.' : 'Olvasd be a feladat-QR-kódokat – megjelenik a kérdés.', 'Rossz válasz után újra próbálkozhatsz, de a feladatot ki is hagyhatod.', 'A végén kapott QR-kóddal érvényesítheted az eredményed a gyógyszertárban.'].forEach(function (x) { ul.appendChild(E('li', '', x)); }); c.appendChild(ul);
    c.appendChild(note('Adatvédelem: a haladásodat és azt, hogy részt vettél, csak a készüléked böngészőjében tároljuk (a játék működéséhez és a szabályos részvétel ellenőrzéséhez). Nevet, e-mail-címet nem kérünk. Részletek: Adatkezelési tájékoztató.', 'info'));
    var row = E('div', 'qj-row'); row.appendChild(btn('Játék indítása', 'primary big', function () { ST.started = true; ST.t0 = Date.now(); save(); var nx = G.seq ? nextPending(null) : null; if (nx) viewTask(nx.id); else viewPlay(); })); row.appendChild(btn('Szabályok', '', openRules)); c.appendChild(row);
    s.appendChild(c);
  }

  function viewLocked(done) {
    setView('locked'); showRulesBtn(false);
    var s = clear(stage); s.appendChild(head(G.title, 'Már részt vettél ezen a játékon'));
    var c = E('div', 'qj-card qj-center');
    c.appendChild(E('p', '', 'Ezen a készüléken ebben a játékban már részt vettél. Újrajátszáshoz a gyógyszertári munkatárs jóváhagyása szükséges: mutasd meg neki a korábbi eredmény-kódodat, és kérd az újrajátszás engedélyezését.'));
    var msg = E('div', 'qj-msg'); c.appendChild(msg);
    var row = E('div', 'qj-row');
    row.appendChild(btn('Ellenőrzés: jóváhagyták?', 'primary', function () {
      msg.textContent = 'Ellenőrzés…'; if (!fb()) { msg.textContent = 'Az ellenőrzés most nem lehetséges.'; return; }
      W.fetch(fsUrl('qr_replay', done.token) + '?key=' + encodeURIComponent(fb().apiKey), { cache: 'no-store', referrerPolicy: 'no-referrer' }).then(function (r) {
        if (r.ok) { lsDel(DKEY); lsDel(SKEY); loadGame(G.id).then(function () { ST.entered = true; save(); viewLobby(); }); }
        else if (r.status === 404 || r.status === 403) msg.textContent = 'Az újrajátszást még nem engedélyezték.'; else msg.textContent = 'Az ellenőrzés most nem sikerült. Próbáld újra később.';
      }).catch(function () { msg.textContent = 'Nincs kapcsolat. Próbáld újra később.'; });
    }));
    if (done.res) row.appendChild(btn('Korábbi eredmény-kód mutatása', '', function () { ST = ST || {}; viewDone(done.res, done.token); }));
    c.appendChild(row); s.appendChild(c);
  }

  function viewPlay() {
    setView('play'); showRulesBtn(true);
    var s = clear(stage), t = totals(); s.appendChild(head(G.title, G.seq ? 'Haladj végig a feladatokon egyesével!' : 'Keresd meg és olvasd be a feladatok QR-kódjait!'));
    var bar = E('div', 'qj-card qj-bar');
    var st = E('div', 'qj-stat'); st.appendChild(E('b', '', t.done + ' / ' + t.all)); st.appendChild(E('small', '', 'feladat kész')); bar.appendChild(st);
    var st2 = E('div', 'qj-stat'); st2.appendChild(E('b', '', String(t.net))); st2.appendChild(E('small', '', 'pont eddig')); bar.appendChild(st2);
    s.appendChild(bar);
    var pb = E('div', 'qj-prog'); var fill = E('i'); fill.style.width = (t.all ? Math.round(100 * t.done / t.all) : 0) + '%'; pb.appendChild(fill); s.appendChild(pb);
    var c = E('div', 'qj-card'); c.appendChild(E('h2', '', 'Feladatok'));
    var grid = E('div', 'qj-chips');
    G.tasks.forEach(function (tk, i) {
      var ts = tstate(tk.id), cls = 'qj-chip', lab = (i + 1) + '.';
      if (ts.st === 'ok') cls += ' ok'; else if (ts.st === 'fail') cls += ' fail'; else if (ts.st === 'skip') cls += ' skip'; else if (ts.found || G.seq) cls += ' open'; else cls += ' lock';
      var b = E('button', cls); b.type = 'button'; b.appendChild(E('span', 'n', lab)); b.appendChild(E('span', 's', ts.st === 'ok' ? '✓' : ts.st === 'fail' ? '✗' : ts.st === 'skip' ? '↷' : (ts.found || G.seq) ? '•' : '🔒'));
      b.setAttribute('aria-label', (i + 1) + '. feladat' + (ts.found || ts.st !== 'new' ? '' : ' (még nem találtad meg)'));
      b.onclick = function () { if (G.seq || ts.found || ts.st !== 'new') viewTask(tk.id); else toastMsg('Ezt a feladatot még nem találtad meg – keresd meg a QR-kódját!'); };
      grid.appendChild(b);
    });
    c.appendChild(grid);
    var row = E('div', 'qj-row'); var nx0 = G.seq ? nextPending(null) : null;
    if (nx0) row.appendChild(btn('Következő feladat', 'primary big', function () { viewTask(nx0.id); }));
    if (!G.seq) row.appendChild(btn('📷 Feladat beolvasása', 'primary big', function () { startScan(onScan); }));
    row.appendChild(btn('Játék befejezése', '', function () { if (t.done < t.all && !W.confirm('Még nem oldottál meg minden feladatot. Biztosan befejezed a játékot? A hátralévő feladatok 0 pontot érnek.')) return; finish(); }));
    c.appendChild(row); s.appendChild(c);
    if (t.done >= t.all && t.all) { setTimeout(function () { if (view === 'play') finish(); }, 600); }
  }
  var tmo; function toastMsg(m) { var t = $('#qj-toast'); if (!t) { t = E('div', 'qj-toast'); t.id = 'qj-toast'; D.body.appendChild(t); } t.textContent = m; t.className = 'qj-toast on'; clearTimeout(tmo); tmo = setTimeout(function () { t.className = 'qj-toast'; }, 3200); }

  /* ---------- feladat ---------- */
  function carousel(imgs, zoom) {
    var wrap = E('div', 'qj-car'), track = E('div', 'qj-track'), dots = E('div', 'qj-dots');
    imgs.forEach(function (p, i) { if (!okPath(p)) return; var im = E('img'); im.src = p + (IDX.rev ? '?v=' + encodeURIComponent(IDX.rev) : ''); im.alt = ''; im.loading = 'lazy'; im.draggable = false; if (zoom) { im.className = 'zoomable'; im.addEventListener('click', function () { lightbox(im.src); }); } var f = E('div', 'qj-slide'); f.appendChild(im); track.appendChild(f); dots.appendChild(E('i', i ? '' : 'on')); });
    wrap.appendChild(track);
    var n = track.children.length;
    if (n > 1) {
      var prev = E('button', 'qj-arr l', '‹'), next = E('button', 'qj-arr r', '›'); prev.type = next.type = 'button'; prev.setAttribute('aria-label', 'Előző kép'); next.setAttribute('aria-label', 'Következő kép');
      var go = function (d) { var w = track.clientWidth; track.scrollBy({ left: d * w, behavior: 'smooth' }); };
      prev.onclick = function () { go(-1); }; next.onclick = function () { go(1); };
      track.addEventListener('scroll', function () { var i = Math.round(track.scrollLeft / Math.max(1, track.clientWidth)); Array.prototype.forEach.call(dots.children, function (d, k) { d.className = k === i ? 'on' : ''; }); });
      wrap.appendChild(prev); wrap.appendChild(next); wrap.appendChild(dots);
    }
    return n ? wrap : null;
  }
  function lightbox(src) {
    var l = E('div', 'qj-lb'); l.id = 'qj-lb'; var box = E('div', 'qj-lb-in'); var im = E('img'); im.src = src; im.alt = ''; var big = false;
    im.onclick = function (e) { e.stopPropagation(); big = !big; im.className = big ? 'big' : ''; };
    var x = E('button', 'qj-x', '×'); x.type = 'button'; x.setAttribute('aria-label', 'Bezárás'); x.onclick = function () { l.remove(); };
    box.appendChild(im); l.appendChild(box); l.appendChild(x); l.appendChild(E('div', 'qj-lb-hint', 'Koppints a képre a nagyításhoz / kicsinyítéshez'));
    l.addEventListener('click', function (e) { if (e.target === l || e.target === box) l.remove(); }); D.body.appendChild(l);
  }
  function viewTask(tid) {
    var t = byId(tid); if (!t) return viewPlay(); curTask = tid; setView('task'); showRulesBtn(true);
    var ts = tstate(tid), idx = G.tasks.indexOf(t) + 1, s = clear(stage);
    if (G.seq && !ts.found) { ts.found = true; save(); }
    s.appendChild(head((t.title || (idx + '. feladat')), idx + '. feladat · ' + (t.points | 0) + ' pont'));
    var c = E('div', 'qj-card');
    var car = carousel(t.imgs || [], !!t.zoom); if (car) c.appendChild(car);
    var q = E('div', 'qj-q'); para(q, t.text); c.appendChild(q);
    var max = maxTry(t), left = max - ts.att, fbk = E('div', 'qj-fbk'); fbk.setAttribute('aria-live', 'polite');
    if (ts.st === 'ok') { fbk.className = 'qj-fbk ok'; fbk.textContent = '✓ Helyes válasz! ' + (t.points | 0) + ' pont, ' + ts.att + ' hibapont.'; c.appendChild(fbk); }
    else if (ts.st === 'fail') { fbk.className = 'qj-fbk bad'; fbk.textContent = 'Ennél a feladatnál elfogytak a próbálkozásaid.'; c.appendChild(fbk); }
    else if (ts.st === 'skip') { fbk.className = 'qj-fbk'; fbk.textContent = 'Kihagytad ezt a feladatot. Még megpróbálhatod!'; c.appendChild(fbk); }
    var active = ts.st === 'new' || ts.st === 'skip';
    if (active) {
      c.appendChild(E('div', 'qj-try', 'Hátralévő próbálkozás: ' + left + ' / ' + max));
      if (t.type === 'choice') {
        var opts = E('div', 'qj-opts');
        (t.ch || []).forEach(function (o, i) { var b = E('button', 'qj-opt', o.t); b.type = 'button'; var wrong = ts.wr.indexOf(i) >= 0; if (wrong) { b.disabled = true; b.className += ' wrong'; }
          b.onclick = function () { answerChoice(t, i, b, fbk); }; opts.appendChild(b); }); c.appendChild(opts);
      } else {
        var f = E('form', 'qj-form'); f.setAttribute('novalidate', ''); var inp = E('input'); inp.type = 'text'; inp.maxLength = 200; inp.autocomplete = 'off'; inp.placeholder = 'Írd ide a választ…'; inp.setAttribute('aria-label', 'Válasz');
        var go = E('button', 'qj-btn primary', 'Ellenőrzés'); go.type = 'submit'; f.appendChild(inp); f.appendChild(go);
        f.addEventListener('submit', function (e) { e.preventDefault(); answerText(t, inp.value, fbk, inp); }); c.appendChild(f);
        if (ts.wr.length) fbk.textContent = 'Eddigi próbálkozásaid: ' + ts.wr.join(', ');
      }
      c.appendChild(fbk);
    }
    var row = E('div', 'qj-row');
    var nxt = G.seq ? nextPending(tid) : null;
    if (active) row.appendChild(btn('Kihagyom', '', function () { if (ts.st !== 'skip') { ts.st = 'skip'; save(); } var n2 = G.seq ? nextPending(tid) : null; if (n2) viewTask(n2.id); else viewPlay(); }));
    if (!active && nxt) row.appendChild(btn('Következő feladat', 'primary', function () { viewTask(nxt.id); }));
    row.appendChild(btn(active ? 'Vissza a feladatokhoz' : (nxt ? 'Feladatok listája' : 'Tovább'), active || nxt ? '' : 'primary', function () { viewPlay(); }));
    c.appendChild(row); s.appendChild(c);
  }
  function solved(t, ts) { ts.st = 'ok'; save(); viewTask(t.id); setTimeout(function () { var tt = totals(); if (tt.done >= tt.all) { toastMsg('Minden feladatot megoldottál! 🎉'); } }, 150); }
  function failed(t, ts) { ts.st = 'fail'; save(); viewTask(t.id); }
  function answerChoice(t, i, b, fbk) {
    var ts = tstate(t.id); if (ts.st === 'ok' || ts.st === 'fail') return;
    sha(G.salt + '|' + t.id + '|' + i + '|1').then(function (h) {
      ts.att++; var good = h === t.ch[i].h;
      if (good) return solved(t, ts);
      ts.wr.push(i); ts.st = ts.st === 'skip' ? 'skip' : 'new'; save();
      if (ts.att >= maxTry(t)) return failed(t, ts);
      viewTask(t.id); var f = $('.qj-fbk'); if (f) { f.className = 'qj-fbk bad'; f.textContent = 'Nem ez a helyes válasz. Próbáld újra!'; }
    });
  }
  function answerText(t, val, fbk, inp) {
    var ts = tstate(t.id); if (ts.st === 'ok' || ts.st === 'fail') return;
    var a = norm(val); if (!a) { fbk.className = 'qj-fbk bad'; fbk.textContent = 'Írj be egy választ!'; return; }
    var words = a.split(' '), cand = [], mx = t.kwm || 1;
    for (var n = 1; n <= Math.min(mx, words.length); n++) for (var i = 0; i + n <= words.length; i++) cand.push(words.slice(i, i + n).join(' '));
    Promise.all(cand.map(function (c) { return sha(G.salt + '|' + c); })).then(function (hs) {
      ts.att++; var good = hs.some(function (h) { return (t.kw || []).indexOf(h) >= 0; });
      if (good) return solved(t, ts);
      ts.wr.push(String(val).trim().slice(0, 40)); save();
      if (ts.att >= maxTry(t)) return failed(t, ts);
      viewTask(t.id); var f = $('.qj-fbk'); if (f) { f.className = 'qj-fbk bad'; f.textContent = 'Ez nem a helyes válasz. Próbáld újra!'; } var i2 = $('.qj-form input'); if (i2) i2.focus();
    });
  }

  /* ---------- befejezés, eredmény-QR ---------- */
  function finish() {
    var t = totals(), E0 = G.end || {}, pass = t.net >= (G.minScore | 0);
    var res = { p: t.points, f: t.frag, n: t.net, ok: pass, c: t.ok, a: t.all };
    ST.finished = true; ST.res = res; save();
    registerClaim(res).then(function (tok) { lsSet(DKEY, { token: tok, ts: Date.now(), res: res }); try { viewDone(res, tok); } catch (e) { if (W.console) console.error(e); } }, function (err) { viewRetry(res, err); });
  }
  function registerClaim(res) {
    if (!fb()) return Promise.reject(new Error('nofb'));
    var tok = (ST.token && /^[a-f0-9]{32}$/.test(ST.token)) ? ST.token : rnd(); ST.token = tok; save();
    var body = { fields: { g: { stringValue: G.id }, gt: { stringValue: String(G.title || '').slice(0, 80) }, p: { integerValue: String(res.p) }, f: { integerValue: String(res.f) }, n: { integerValue: String(res.n) }, ok: { booleanValue: !!res.ok }, tc: { integerValue: String(res.c) }, ts: { timestampValue: new Date().toISOString() }, used: { booleanValue: false } } };
    return W.fetch(fsUrl('qr_claims') + '?documentId=' + tok + '&key=' + encodeURIComponent(fb().apiKey), { method: 'POST', cache: 'no-store', referrerPolicy: 'no-referrer', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then(function (r) { if (r.ok || r.status === 409) return tok; throw new Error('http' + r.status); });
  }
  function viewRetry(res, err) {
    setView('retry'); showRulesBtn(false); var s = clear(stage); s.appendChild(head('Majdnem kész!', 'Az eredmény-kódod még nem készült el'));
    var code = String((err && err.message) || 'ismeretlen'), c = E('div', 'qj-card qj-center');
    var perm = /http40[13]|nofb/.test(code);
    c.appendChild(E('p', '', perm ? 'Az eredményed rögzítése most a szerver beállításai miatt nem sikerült. A válaszaid megmaradtak a készülékeden – szólj a gyógyszertár munkatársának, és próbáld újra később.' : 'Az eredményed rögzítéséhez internetkapcsolat kell. A válaszaid megmaradtak a készülékeden. Próbáld újra, ha van kapcsolat.'));
    c.appendChild(btn('Újrapróbálom', 'primary big', function () { finish(); }));
    c.appendChild(E('p', 'qj-muted', 'Hibakód: ' + code.replace(/[^a-z0-9 _.:-]/gi, '').slice(0, 40)));
    s.appendChild(c);
  }
  function qrSvg(text) { try { var q = W.qrcode(0, 'M'); q.addData(text, 'Byte'); q.make(); var n = q.getModuleCount(), cell = 8, sz = (n + 8) * cell; var svg = q.createSvgTag({ cellSize: cell, margin: 4 * cell, scalable: true }); return svg; } catch (e) { return ''; } }
  function viewDone(res, tok) {
    setView('done'); showRulesBtn(false);
    var s = clear(stage), E0 = (G && G.end) || {}, pass = !!res.ok;
    var hd = E('div', 'qj-head qj-done ' + (pass ? 'pass' : 'nopass')); hd.appendChild(E('div', 'qj-kicker', pass ? 'Gratulálunk!' : 'Köszönjük a részvételt'));
    s.appendChild(hd);
    var c = E('div', 'qj-card qj-center');
    if (E0.img && okPath(E0.img)) { var im = E('img', 'qj-endimg'); im.src = E0.img + (IDX.rev ? '?v=' + encodeURIComponent(IDX.rev) : ''); im.alt = ''; im.style.width = Math.max(10, Math.min(100, E0.imgSize || 60)) + '%'; c.appendChild(im); }
    c.appendChild(E('h2', '', pass ? (E0.okTitle || 'Gratulálunk, szép munka!') : (E0.noTitle || 'Köszönjük, hogy játszottál!')));
    para(c, pass ? (E0.okText || 'Elérted a szükséges pontszámot. Mutasd meg az alábbi QR-kódot a gyógyszertárban!') : (E0.noText || 'Most nem érted el a szükséges pontszámot, de egy következő alkalommal biztosan sikerül!'));
    var sc = E('div', 'qj-score');
    [['Pont', res.p], ['Hibapont', '−' + res.f], ['Összesített pontszám', res.n]].forEach(function (x, i) { var b = E('div', 'qj-sc' + (i === 2 ? ' tot' : '')); b.appendChild(E('b', '', String(x[1]))); b.appendChild(E('small', '', x[0])); sc.appendChild(b); });
    c.appendChild(sc);
    var base = W.location.href.replace(/[?#].*$/, '');
    var box = E('div', 'qj-qr'); box.innerHTML = qrSvg(base + '?v=' + tok); c.appendChild(box);
    c.appendChild(E('p', 'qj-muted', 'Ez az eredmény-kód egyszer használható: a gyógyszertári munkatárs beolvassa és érvényesíti. Ne oszd meg másokkal, és ne zárd be az oldalt, amíg be nem mutattad!'));
    c.appendChild(btn('Vissza a játékokhoz', '', function () { (W.gyOpen || function (u) { W.location.href = u; })('/jatekok'); }));
    s.appendChild(c); if (pass) confetti();
  }
  function confetti() {
    var cv = E('canvas', 'qj-confetti'); var x = cv.getContext && cv.getContext('2d'); if (!x) return; D.body.appendChild(cv); var w = cv.width = W.innerWidth, h = cv.height = W.innerHeight, P = [], cols = ['#2E7D32', '#7CFF8F', '#365a7d', '#ffd54f', '#ff6f91'];
    for (var i = 0; i < 90; i++) P.push({ x: Math.random() * w, y: -20 - Math.random() * h * .5, r: 4 + Math.random() * 5, v: 2 + Math.random() * 3, s: Math.random() * 2 - 1, c: cols[i % cols.length] });
    var t0 = Date.now(); (function f() { x.clearRect(0, 0, w, h); P.forEach(function (p) { p.y += p.v; p.x += p.s; x.fillStyle = p.c; x.fillRect(p.x, p.y, p.r, p.r * 1.6); }); if (Date.now() - t0 < 3600) requestAnimationFrame(f); else cv.remove(); })();
  }

  /* ---------- QR-olvasó (helyi, jsQR / BarcodeDetector) ---------- */
  var scanStream = null, scanRaf = 0, scanCb = null;
  function closeScan() { cancelAnimationFrame(scanRaf); if (scanStream) { scanStream.getTracks().forEach(function (t) { t.stop(); }); scanStream = null; } var m = $('#qj-scan'); if (m) m.remove(); }
  function loadScanLib() { return new Promise(function (ok, no) { if (W.jsQR) return ok(); var s = D.createElement('script'); s.src = 'qr-scan.min.js?v=1'; s.onload = ok; s.onerror = no; D.head.appendChild(s); }); }
  function startScan(cb) {
    scanCb = cb; closeScan();
    var m = E('div', 'qj-modal qj-scan'); m.id = 'qj-scan'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true');
    var box = E('div', 'qj-modal-box'); var x = E('button', 'qj-x', '×'); x.type = 'button'; x.setAttribute('aria-label', 'Bezárás'); x.onclick = closeScan; box.appendChild(x);
    box.appendChild(E('h2', '', 'QR-kód beolvasása')); var vw = E('div', 'qj-video'); var v = E('video'); v.setAttribute('playsinline', ''); v.muted = true; vw.appendChild(v); vw.appendChild(E('div', 'qj-frame')); box.appendChild(vw);
    var msg = E('p', 'qj-muted', 'Tartsd a QR-kódot a keretbe. A kép nem kerül ki a készülékről.'); box.appendChild(msg);
    var up = E('label', 'qj-btn', 'Kép feltöltése'); var fi = E('input'); fi.type = 'file'; fi.accept = 'image/*'; fi.hidden = true; up.appendChild(fi); box.appendChild(up);
    m.appendChild(box); D.body.appendChild(m);
    function done(txt) { closeScan(); scanCb && scanCb(txt); }
    fi.onchange = function () { var f = fi.files && fi.files[0]; if (!f) return; loadScanLib().then(function () { var im = new Image(); im.onload = function () { var c = D.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; var cx = c.getContext('2d'); cx.drawImage(im, 0, 0); var d = cx.getImageData(0, 0, c.width, c.height), r = W.jsQR(d.data, d.width, d.height); if (r && r.data) done(r.data); else msg.textContent = 'Nem találtam QR-kódot a képen.'; }; im.src = URL.createObjectURL(f); }); };
    if (!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia)) { msg.textContent = 'A kamera ezen a készüléken / böngészőben nem érhető el. Használd a „Kép feltöltése” gombot, vagy add meg a 6 jegyű kódot.'; return; }
    navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false }).then(function (st) {
      scanStream = st; v.srcObject = st; v.play();
      var bd = null; try { if (W.BarcodeDetector) bd = new W.BarcodeDetector({ formats: ['qr_code'] }); } catch (e) {}
      var c = D.createElement('canvas'), cx = c.getContext('2d', { willReadFrequently: true });
      var ready = bd ? Promise.resolve() : loadScanLib();
      ready.then(function () {
        (function tick() {
          if (!scanStream) return;
          if (v.readyState >= 2 && v.videoWidth) {
            if (bd) { bd.detect(v).then(function (r) { if (r && r[0] && r[0].rawValue) done(r[0].rawValue); else scanRaf = requestAnimationFrame(tick); }).catch(function () { scanRaf = requestAnimationFrame(tick); }); return; }
            var sc = Math.min(1, 640 / v.videoWidth); c.width = Math.round(v.videoWidth * sc); c.height = Math.round(v.videoHeight * sc); cx.drawImage(v, 0, 0, c.width, c.height);
            var d = cx.getImageData(0, 0, c.width, c.height), r2 = W.jsQR(d.data, d.width, d.height, { inversionAttempts: 'dontInvert' }); if (r2 && r2.data) return done(r2.data);
          }
          scanRaf = requestAnimationFrame(tick);
        })();
      }).catch(function () { msg.textContent = 'Az olvasó betöltése nem sikerült.'; });
    }).catch(function () { msg.textContent = 'A kamera használatát nem engedélyezted. Engedélyezd a böngésző beállításaiban, vagy használd a „Kép feltöltése” gombot, illetve add meg a 6 jegyű kódot.'; });
  }
  function parseCode(txt) {
    txt = String(txt || '').trim(); if (/^\d{6}$/.test(txt)) return { s: txt };
    var q = ''; try { q = new URL(txt, W.location.href).search; } catch (e) { var i = txt.indexOf('?'); q = i >= 0 ? txt.slice(i) : ''; }
    var p = new URLSearchParams(q); return { s: p.get('s'), g: p.get('g'), t: p.get('t'), v: p.get('v'), e: p.get('e') };
  }
  function onScan(txt) { var c = parseCode(txt); route(c, true); }

  /* ---------- útvonalválasztás ---------- */
  function route(c, inPage) {
    if (c.v) { setView('v'); showRulesBtn(false); var s = clear(stage); s.appendChild(head('Eredmény-kód', 'Ez a kód a gyógyszertári pultnál érvényesíthető')); var cc = E('div', 'qj-card qj-center'); cc.appendChild(E('p', '', 'Ezt az eredmény-kódot a gyógyszertár munkatársa az admin felületen olvassa be. A beolvasás után a kód érvénytelenné válik.')); cc.appendChild(btn('Vissza a játékokhoz', 'primary', function () { (W.gyOpen || function (u) { W.location.href = u; })('/jatekok'); })); s.appendChild(cc); return; }
    if (c.s && /^\d{6}$/.test(c.s)) return sha('gyqr|' + c.s).then(function (h) { var g = null; (IDX.games || []).forEach(function (x) { if (x.ch === h) g = x; }); if (!g) return viewEntry('Ezzel a kóddal nem találunk játékot.'); openGame(g.id, null, true); }).catch(function () { viewEntry('A kód ellenőrzése nem sikerült.'); });
    if (c.g && findGame(c.g)) return openGame(c.g, c.t || null, false);
    if (c.e && findGame(c.e)) return viewEntry('', c.e);
    viewEntry(c.g || c.s || c.t ? 'Ez a kód nem ismert, vagy a játék már nem elérhető.' : '');
  }
  var qs = new URLSearchParams(W.location.search);
  var first = { s: qs.get('s'), g: qs.get('g'), t: qs.get('t'), v: qs.get('v'), e: qs.get('e') };
  if (W.history && W.history.replaceState && (first.s || first.g || first.t || first.v || first.e)) { try { W.history.replaceState(null, '', W.location.pathname); } catch (e) {} }
  route(first);
})();
