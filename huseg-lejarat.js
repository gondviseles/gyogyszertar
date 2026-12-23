/* Pontlejárat: minden jóváírás a saját napjától X nap múlva jár le; minden levonás a legkorábban lejáróból fogy. */
const NAP = 864e5, HET = 7 * NAP;
export function tetelek(logs, hist = []) {
  const days = t => hist.reduce((d, h) => t >= h.from ? h.days : d, 730);
  const all = logs.map(x => ({ ...x, at: x.at?.toMillis?.() ?? Date.now() })).sort((a, b) => a.at - b.at || b.delta - a.delta);
  for (const x of all) {
    if (x.delta > 0) { x.left = x.delta; x.lost = 0; x.exp = (Math.floor((x.at + 36e5) / NAP) + days(x.at) + 1) * NAP - 36e5 - 1; continue; }
    let need = -x.delta;
    for (const l of all.filter(l => l.left > 0 && l.at <= x.at).sort((a, b) => a.exp - b.exp)) {
      const n = Math.min(need, l.left); l.left -= n; need -= n; if (x.id.startsWith('lej-')) l.lost += n; if (!need) break;
    }
  }
  return all;
}
export const lejartPont = (all, now = Date.now()) => all.reduce((s, x) => s + (x.left > 0 && x.exp < now ? x.left : 0), 0);
const nap = t => new Date(t - 72e5).toLocaleDateString('hu-HU', { timeZone: 'Europe/Budapest' });
const css = document.createElement('style');
css.textContent = '.lj-w summary,.lj-w .lj{color:#c62828}.lj-o summary{color:#8a918c}.lj{font-weight:700;margin-left:6px}';
document.head.append(css);
export function mutat(box, docs, hist) {
  const now = Date.now(), list = tetelek(docs.map(d => ({ id: d.id, ...d.data() })), hist).reverse();
  box.textContent = list.length ? '' : 'Még nincs pontmozgás.';
  for (const x of list) {
    const gone = x.exp < now && (x.left > 0 || x.lost > 0);
    if (gone && now - x.exp > 14 * NAP) continue;
    const d = document.createElement('details'), s = document.createElement('summary'), p = document.createElement('p');
    s.textContent = nap(x.at + 72e5) + ' · ' + (x.delta > 0 ? '+' : '') + x.delta + ' pont';
    const tag = t => { const m = document.createElement('span'); m.className = 'lj'; m.textContent = t; s.append(m); };
    const sorok = [x.note || ''];
    if (x.delta > 0) {
      if (gone) { d.className = 'lj-o'; tag('Lejárt'); sorok.push('Lejárt: ' + nap(x.exp)); }
      else if (!x.left) sorok.push('Ezt a tételt már felhasználta.');
      else { sorok.push('Még felhasználható: ' + x.left + ' pont', 'Lejár: ' + nap(x.exp)); if (x.exp - now <= HET) { d.className = 'lj-w'; tag('Hamarosan lejár'); } }
    }
    p.textContent = sorok.filter(Boolean).join('\n'); p.style.whiteSpace = 'pre-line';
    d.append(s, p); box.append(d);
  }
}
