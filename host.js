/* Tárhelyszolgáltató a jogi szövegekben. Az admin Beállítások > Tárhely kapcsolója a host.json fájlt írja; ha nincs ilyen, GitHub Pages. */
(function () {
  'use strict';
  var PAIRS = [
    ['GitHub, Inc. (GitHub Pages szolgáltatás), 88 Colin P. Kelly Jr. Street,', 'Cloudflare, Inc. (Cloudflare Pages szolgáltatás), 101 Townsend Street,'],
    ['a GitHub Pages szolgáltatás szolgálja ki (üzemeltető: GitHub, Inc., 88 Colin P. Kelly Jr. Street,', 'a Cloudflare Pages szolgáltatás szolgálja ki (üzemeltető: Cloudflare, Inc., 101 Townsend Street,'],
    ['a GitHub, Inc. nyilvános Adatvédelmi Nyilatkozata (docs.github.com)', 'a Cloudflare, Inc. nyilvános Adatvédelmi Nyilatkozata (cloudflare.com/privacypolicy)'],
    ['saját tárhelyére (GitHub Pages)', 'saját tárhelyére (Cloudflare Pages)'],
    ['A GitHub, Inc. és a Google LLC', 'A Cloudflare, Inc., a GitHub, Inc. és a Google LLC']
  ];
  function apply() {
    var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), n;
    while ((n = w.nextNode())) {
      var t = n.nodeValue.replace(/\s+/g, ' '), changed = false;
      PAIRS.forEach(function (p) { if (t.indexOf(p[0]) !== -1 && t.indexOf(p[1]) === -1) { t = t.replace(p[0], p[1]); changed = true; } });
      if (changed) n.nodeValue = t;
    }
    // adatfeldolgozói táblázat: a tárhelyszolgáltató sora, mellette a forráskód-tárolás (GitHub)
    Array.prototype.forEach.call(document.querySelectorAll('td'), function (td) {
      var next = td.nextElementSibling, row = td.parentNode;
      if (td.textContent.trim() !== 'GitHub, Inc.' || !next || next.textContent.trim() !== 'Tárhelyszolgáltató') return;
      var copy = row.cloneNode(true);
      copy.children[1].textContent = 'Forráskód-tárolás és a tartalom közzététele';
      if (copy.children[2]) copy.children[2].textContent = 'Az üzemeltető közzétételi adatai; látogatói adat nem';
      td.textContent = 'Cloudflare, Inc.';
      row.parentNode.insertBefore(copy, row.nextSibling);
    });
  }
  fetch('/host.json', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (h) {
    if (!h || h.provider !== 'cloudflare') return;
    var run = function () { apply(); setTimeout(apply, 800); };
    if (document.readyState === 'complete') run(); else window.addEventListener('load', run);
  }).catch(function () {});
})();
