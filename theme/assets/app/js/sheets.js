// Things to print: monster stickers, the starter sheet for offices, trading cards, weekly posters and the results page.
// Everything is drawn in this browser. build() gives the pages as HTML (the preview on screen), print() puts the same
// pages in #pf-print, a child of <body>, and opens the print window. Always black on white paper, whatever the app's look.
//
//   kind      options {format: 'A4' | 'Letter', ...}
//   stickers  only monsters this player has caught (12 a page)
//   starter   twelve common monsters, for an office that starts fresh
//   cards     trading cards of caught monsters, nine a page (Fighter Pack)
//   poster    {team, link, week: {number, title, about, monster, name}}
//   result    {team, weeks: [{number, name, monster, hits, won, shown}], people}
import { MONSTERS, MONSTER_BY_ID, CORE_MONSTERS, RARITIES, RARITY_ORDER, HABITATS, tierFor } from './data.js?v=5';
import { monsterSVG } from './monster-art.js?v=5';
import { esc, fmtNum } from './ui.js?v=5';

const PAPER = { A4: [210, 297], Letter: [215.9, 279.4] };
const chunk = (list, n) => Array.from({ length: Math.ceil(list.length / n) }, (_, i) => list.slice(i * n, i * n + n));
const caughtList = (d) => MONSTERS.filter((m) => d.caught[m.id]).sort((a, b) => RARITY_ORDER.indexOf(b.rarity) - RARITY_ORDER.indexOf(a.rarity));

const page = (format, cls, body) => {
  const [w, h] = PAPER[format];
  return `<section class="pfs-page ${cls}" style="width:${w}mm;height:${h}mm">${body}</section>`;
};
const foot = (d, text) => `<p class="pfs-foot">${esc(text)} · ${esc(d.origin)}</p>`;

function stickerPages(format, list, d, title, note) {
  return chunk(list, 12).map((set) => page(format, 'pfs-stickers', `<h1>${esc(title)}</h1><p class="pfs-note">${esc(note)}</p>
    <div class="pfs-grid12">${set.map((m) => `<figure><div class="pfs-cut">${monsterSVG(m)}</div><figcaption>${esc(m.name)}</figcaption></figure>`).join('')}</div>
    ${foot(d, 'PoundFighter')}`)).join('');
}

function cardPages(format, list, d) {
  return chunk(list, 9).map((set) => page(format, 'pfs-cards', `<div class="pfs-grid9">${set.map((m) => {
    const rar = RARITIES[m.rarity], n = d.caught[m.id] || 0, tier = tierFor(n);
    return `<article class="pfs-card pfs-${m.rarity}"><header><b>${esc(m.name)}</b></header>
      <div class="pfs-art">${monsterSVG(m)}</div>
      <p class="pfs-kind">${esc(rar.name)} · ${esc(HABITATS[m.habitat].name)}</p>
      <p class="pfs-flavor">${esc(m.flavor || '')}</p>
      <footer><span>Caught ${n === 1 ? 'once' : `${fmtNum(n)} times`}</span><span>${esc((tier && tier.name) || '')}</span></footer></article>`;
  }).join('')}</div>${foot(d, 'Cut along the lines')}`)).join('');
}

function poster(format, o, d) {
  const w = o.week || {}, m = MONSTER_BY_ID[w.monster] || CORE_MONSTERS[0];
  return page(format, 'pfs-poster', `<h1>${esc(w.name || m.name)}</h1>
    <p class="pfs-lead">has moved in${o.team ? ` with ${esc(o.team)}` : ''}.</p>
    <div class="pfs-big">${monsterSVG(m)}</div>
    <h2>Week ${Number(w.number) || 1}: ${esc(w.title || '')}</h2>
    <p class="pfs-about">${esc(w.about || '')}</p>
    <p class="pfs-about">One short move is one hit. Seated, standing or low impact, and rest days count too.</p>
    <p class="pfs-link">${esc(String(o.link || d.origin).replace(/^https?:\/\//, ''))}</p>
    <p class="pfs-small">Joining is up to you. A nickname is enough. Nobody sees who does what, only team totals exist.</p>`);
}

function result(format, o, d) {
  const weeks = o.weeks || [], hits = weeks.reduce((n, w) => n + (w.hits || 0), 0);
  return page(format, 'pfs-poster pfs-result', `<h1>${esc(o.team || 'Our team')}</h1>
    <p class="pfs-lead">${hits ? `landed ${fmtNum(hits)} hits together` : 'took on four monsters together'}</p>
    <div class="pfs-four">${weeks.map((w) => `<figure>${monsterSVG(MONSTER_BY_ID[w.monster] || CORE_MONSTERS[0])}<figcaption><b>${esc(w.name)}</b><span>${w.won ? 'Sent home' : 'Wandered off'}</span><span>${w.shown ? `${fmtNum(w.hits)} hits` : 'Too few people for a total'}</span></figcaption></figure>`).join('')}</div>
    <h2>Thank you to everyone who joined in, and to everyone who cheered.</h2>
    <p class="pfs-small">These are team totals. Nobody's own figures exist outside their own device and account.</p>${foot(d, 'PoundFighter')}`);
}

/** {html, pages, count} */
export function make(kind, o, d) {
  const format = PAPER[o.format] ? o.format : 'A4';
  const mine = caughtList(d);
  let html = '', count = 0;
  if (kind === 'starter') {
    const list = CORE_MONSTERS.filter((m) => m.rarity === 'common').slice(0, 12);
    count = list.length;
    html = stickerPages(format, list, d, 'Monster starter sheet', 'Print on sticker paper, or cut out and tape. For lunch boxes, laptops and the fridge.');
  } else if (kind === 'stickers') {
    count = mine.length;
    html = stickerPages(format, mine, d, 'Caught by me', 'Print on sticker paper, or cut out and tape.');
  } else if (kind === 'cards') {
    count = mine.length;
    html = cardPages(format, mine, d);
  } else if (kind === 'poster') html = poster(format, o, d), count = 1;
  else if (kind === 'result') html = result(format, o, d), count = 1;
  return { html, count, pages: (html.match(/class="pfs-page/g) || []).length };
}

export const build = (kind, o, d) => JSON.stringify(make(kind, o, d));

export function print(kind, o, d) {
  const { html, pages } = make(kind, o, d);
  if (!pages) return 0;
  const old = document.getElementById('pf-print');
  if (old) old.remove();
  const [w, h] = PAPER[PAPER[o.format] ? o.format : 'A4'];
  const host = document.createElement('div');
  host.id = 'pf-print';
  host.innerHTML = `<style>@page{size:${w}mm ${h}mm;margin:0}</style>${html}`;
  document.body.appendChild(host);
  document.documentElement.classList.add('pf-printing');
  const done = () => { document.documentElement.classList.remove('pf-printing'); host.remove(); removeEventListener('afterprint', done); };
  addEventListener('afterprint', done);
  if (window.__pfPrintHold) { window.__pfPrint = done; return pages; } // tests make their own PDF
  setTimeout(() => window.print(), 60);
  return pages;
}
