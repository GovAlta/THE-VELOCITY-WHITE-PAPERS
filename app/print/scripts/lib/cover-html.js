'use strict';
// Builds the Blurb wrap-around hardcover spread (back cover | spine | front cover)
// for one locale, at the exact dimensions from blurb-specification. One flowing
// page, full-bleed, NO crop marks (Blurb trims and adds the ISBN/barcode itself).
// Reuses the design tokens and the Alberta branding so the cover matches the book.

const { col } = require('./tokens');
const { esc, inlineText } = require('./inline');
const { imgUrl, brandingUrl, fontFaceCss } = require('./config');
const { inch } = require('./print-profile');

const C = {
  navy: col('abBlue.800'),
  navyDeep: col('abBlue.deep'),
  sky: col('abBlue.400'),
  sky100: col('abBlue.100'),
  sky200: col('abBlue.200'),
  white: col('grey.white'),
  onDark: col('text.onDark'),
};
const FONT = require('./tokens').T.font.sansStack;
const MONO = require('./tokens').T.font.mono;

function esca(s) { return esc(String(s == null ? '' : s)); }

// "Volume N · Papers 1 to 21" (localized).
// opts.papersFrom / opts.papersTo give the range for a later volume (Volume Two
// is Papers 23 to 38); by default the range is 1 to the number of papers built.
function volumeLabel(corpus, volume, opts = {}) {
  const from = opts.papersFrom || 1;
  const to = opts.papersTo || corpus.papers.length;
  return corpus.locale === 'fr'
    ? `Volume ${volume} · Livres blancs ${from} à ${to}`
    : `Volume ${volume} · Papers ${from} to ${to}`;
}

function buildCoverHtml(corpus, cover, opts = {}) {
  const year = String(opts.year || new Date().getFullYear());
  const volume = String(opts.volume || '1');
  const OUT = 0.556;          // bleed (0.306) + safe (0.25) inset from an outer/bleeding edge
  const FOLD = 0.5 + 1 / 2.54; // fold-edge (spine) inset + 1cm extra clearance from the hardcover hinge
  // opts.shiftLeftCm moves every front-cover layer that sits over the art (wordmark,
  // accent bar, volume line, title, tagline, year) left by that many centimetres.
  const SHIFT = Number(opts.shiftLeftCm || 0) / 2.54;
  // Print covers source their art from public/images/covers/<locale>/ (preferring the
  // upscaled hero), independent of the paper hero images used inside the book.
  // opts.art (a file path) swaps in other cover art, for proofing a candidate.
  const hero = opts.art ? require('url').pathToFileURL(opts.art).href : imgUrl(`public/images/covers/${corpus.locale}/hero.jpg`);
  const title = corpus.site.i18n[corpus.locale].hero ? corpus.site.i18n[corpus.locale].hero.title : esca(corpus.title);
  // Spine type scales with the spine width so it stays inside a thin or thick spine.
  const clamp = (lo, v, hi) => Math.max(lo, Math.min(hi, v));
  const spineTitlePt = Math.round(clamp(11, cover.spineW * 72 * 0.28, 22) * 10) / 10;
  const spineMetaPt = Math.round(clamp(8, spineTitlePt * 0.6, 13) * 10) / 10;

  const styles = `
    * { box-sizing:border-box; }
    @page { size:${cover.mediaSize}; margin:0; }
    html,body { margin:0; padding:0; }
    body { font-family:${FONT}; -webkit-print-color-adjust:exact; print-color-adjust:exact; }
    .spread { position:relative; width:${inch(cover.mediaW)}; height:${inch(cover.mediaH)}; background:${C.navy}; overflow:hidden; }
    .panel { position:absolute; top:0; height:100%; overflow:hidden; }
    .back  { left:0; width:${inch(cover.backW)}; background:${C.navy}; }
    .spine { left:${inch(cover.spineLeft)}; width:${inch(cover.spineW)}; background:${C.navy}; }
    .front { left:${inch(cover.frontLeft)}; width:${inch(cover.frontW)}; background:${C.navy}; }
    .front .bg { position:absolute; inset:0; width:100%; height:100%; object-fit:cover; }
    .front .scrim { position:absolute; inset:0;
      background:linear-gradient(180deg, rgba(0,44,78,0.35) 0%, rgba(0,44,78,0.30) 40%, rgba(0,44,78,0.92) 100%); }
    .front .content { position:absolute; inset:${inch(OUT)} ${inch(OUT + SHIFT)} ${inch(OUT)} ${inch(FOLD - SHIFT)};
      display:flex; flex-direction:column; justify-content:space-between; color:${C.onDark}; }
    .plate { display:inline-block; background:${C.white}; border-radius:6px; padding:12px 16px; }
    .plate img { height:34px; display:block; }
    .accent { width:84px; height:10px; background:${C.sky}; border-radius:2px; margin-bottom:20px; }
    .eyebrow { font-family:${MONO}; font-size:13pt; letter-spacing:0.14em; text-transform:uppercase; color:${C.sky200}; margin-bottom:14px; }
    .title { font-size:52pt; line-height:1.03; font-weight:800; letter-spacing:-0.02em; margin:0; }
    .title em { font-style:normal; color:${C.sky200}; }
    .tagline { font-size:14pt; line-height:1.4; color:${C.sky100}; font-weight:400; margin:18px 0 0; max-width:6in; }
    .year { font-family:${MONO}; font-size:12pt; letter-spacing:0.1em; color:${C.sky200}; margin-top:22px; }
    /* Spine: rotated title centred, year at the bottom. */
    .spine .rot { position:absolute; left:50%; top:50%;
      width:${inch(cover.mediaH)}; height:${inch(cover.spineW)};
      transform:translate(-50%,-50%) rotate(90deg); }
    .spine .smid { position:absolute; left:50%; top:50%; transform:translate(-50%,-50%);
      white-space:nowrap; display:flex; align-items:baseline; gap:18px; }
    .spine .stitle { color:${C.onDark}; font-size:${spineTitlePt}pt; font-weight:700; letter-spacing:0.01em; }
    .spine .svol { font-family:${MONO}; font-size:${spineMetaPt}pt; letter-spacing:0.08em; text-transform:uppercase; color:${C.sky200}; }
    .spine .syear { position:absolute; right:${inch(OUT)}; top:50%; transform:translateY(-50%);
      font-family:${MONO}; font-size:${spineMetaPt}pt; letter-spacing:0.12em; color:${C.sky200}; }
    /* Back: white Alberta signature centred. Blurb adds the ISBN/barcode itself. */
    .back .sig { position:absolute; left:50%; top:50%; transform:translate(-50%,-50%); width:3.6in; }
    .back .sig img { width:100%; display:block; }
  `;

  const front = `<div class="panel front">
    ${hero ? `<img class="bg" src="${hero}" alt="">` : ''}
    <div class="scrim"></div>
    <div class="content">
      <div><span class="plate"><img src="${brandingUrl('alberta-wordmark.png')}" alt="Government of Alberta"></span></div>
      <div>
        <div class="accent"></div>
        <div class="eyebrow">${esca(volumeLabel(corpus, volume, opts))}</div>
        <h1 class="title">${title}</h1>
        <p class="tagline">${esca(corpus.tagline)}</p>
        <div class="year">${esca(year)}</div>
      </div>
    </div>
  </div>`;

  const spine = `<div class="panel spine">
    <div class="rot">
      <div class="smid"><span class="stitle">${esca(inlineText(corpus.title))}</span><span class="svol">Vol. ${esca(volume)}</span></div>
      <div class="syear">${esca(year)}</div>
    </div>
  </div>`;

  const back = `<div class="panel back">
    <div class="sig"><img src="${brandingUrl('alberta-signature-white.png')}" alt="Government of Alberta"></div>
  </div>`;

  return `<!doctype html><html lang="${corpus.locale}"><head><meta charset="utf-8">
    <title>${esca(inlineText(corpus.title))} — cover</title>
    <style>${fontFaceCss()}</style>
    <style>${styles}</style>
  </head><body><div class="spread">${back}${spine}${front}</div></body></html>`;
}

module.exports = { buildCoverHtml };
