'use strict';
// Renders the whole corpus (one locale) to a single flowing HTML document that
// Chromium paginates into US-Letter pages. Cover and per-paper divider pages are
// full-bleed and forced onto their own sheets; body content flows. All colour,
// type and spacing come from the design tokens — no style literals here.

const { T, col, type, px } = require('./tokens');
const { esc, inlineText } = require('./inline');
const { mdSpans, mdParagraphs } = require('./md-inline');
const { imgUrl, brandingUrl, fontFaceCss } = require('./config');
const { getProfile, inch } = require('./print-profile');

// ---- token shorthands ---------------------------------------------------
const C = {
  navy: col('abBlue.800'),
  navyDeep: col('abBlue.deep'),
  primary: col('brandPrimary'),
  sky: col('abBlue.400'),
  sky200: col('abBlue.200'),
  sky100: col('abBlue.100'),
  wash: col('abBlue.50'),
  body: col('text.body'),
  muted: col('text.muted'),
  heading: col('text.headingNavy'),
  onDark: col('text.onDark'),
  borderSubtle: col('border.subtle'),
  borderDefault: col('border.default'),
  grey100: col('grey.100'),
  grey50: col('grey.50'),
  white: col('grey.white'),
  link: col('link.print'),
  scrim: T.imagery.scrim,
};
const pt = (role) => type(role).printPt;        // print font size in pt
const sp = (n) => T.spacing['space' + n];        // spacing scale in px
const FONT = T.font.sansStack;
const MONO = T.font.mono;

function esca(s) { return esc(String(s == null ? '' : s)); }

// ---- global stylesheet ---------------------------------------------------
function styles(profile) {
  const marksCss = cornerMarksCss(profile); // crop marks on flowing pages (press)
  return `
  @page {
    size: ${profile.mediaSize};
    margin: ${profile.pageMargin};
    @top-left  { content: string(corpusTitle); font-family:${FONT}; font-size:8pt; color:${C.muted}; letter-spacing:0.04em; }
    @top-right { content: string(paperTitle);  font-family:${FONT}; font-size:8pt; color:${C.muted}; letter-spacing:0.04em; }
    @bottom-center { content: counter(page); font-family:${FONT}; font-size:8.5pt; color:${C.muted}; }
    ${marksCss}
  }
  @page bleed { margin: ${profile.bleedMargin};
    @top-left{content:none} @top-right{content:none} @bottom-center{content:none}
    @top-left-corner{content:none} @top-right-corner{content:none}
    @bottom-left-corner{content:none} @bottom-right-corner{content:none} }
  @page :first { @top-left{content:none} @top-right{content:none} @bottom-center{content:none} }

  * { box-sizing: border-box; }
  html, body { margin:0; padding:0; }
  /* Crop marks on full-bleed pages: drawn as an in-element overlay (those pages have
     no page margin for margin-boxes); flowing pages use the @page corner boxes above. */
  .bleed .marks { position:absolute; inset:0; z-index:5; pointer-events:none; }
  .bleed .marks i { position:absolute; background:#000; }
  body {
    font-family:${FONT}; color:${C.body};
    font-size:${pt('body')}pt; line-height:${type('body').lineHeight};
    orphans:2; widows:2;
    -webkit-print-color-adjust:exact; print-color-adjust:exact;
  }
  a { color:${C.link}; }
  .rt { display:block; string-set: paperTitle content(text); height:0; overflow:hidden; visibility:hidden; }

  /* Full-bleed sheets (cover + paper dividers). The element fills the whole sheet
     as a white slug frame; the inner .art box is inset by the slug so it fills the
     bleed box (trim + bleed), leaving the slug clear for crop marks. In the digital
     profile the slug is 0, so .art fills the sheet exactly as before. */
  .bleed { page:bleed; break-before:page; break-after:page;
    position:relative; width:${profile.sheetW}; height:${profile.sheetH}; overflow:hidden;
    background:${C.white}; }
  .bleed .art { position:absolute; inset:${profile.slug}; overflow:hidden;
    background:${C.navy}; color:${C.onDark}; }
  .bleed .pad { position:absolute; inset:0; padding:64px; display:flex; flex-direction:column; }
  .bleed .bg { position:absolute; inset:0; width:100%; height:100%; object-fit:cover; }
  .bleed .scrim { position:absolute; inset:0;
    background:linear-gradient(180deg, rgba(0,44,78,0.45) 0%, rgba(0,44,78,0.35) 40%, rgba(0,44,78,0.92) 100%); }
  .plate { display:inline-block; background:${C.white}; border-radius:${T.radius.control}px; padding:11px 15px; }
  .plate img { height:30px; display:block; }
  .accent { width:64px; height:8px; background:${C.sky}; border-radius:2px; }

  /* Cover */
  .cover-title { font-size:46pt; line-height:1.04; font-weight:800; letter-spacing:-0.02em; margin:0; }
  .cover-title em { font-style:normal; color:${C.sky200}; }
  .cover-sub { font-size:13pt; line-height:1.4; color:${C.sky100}; max-width:6in; font-weight:400; }
  .cover-meta { font-family:${MONO}; font-size:9pt; letter-spacing:0.08em; color:${C.sky200}; text-transform:uppercase; }

  /* Divider */
  .divider-eyebrow { font-family:${MONO}; font-size:9pt; letter-spacing:0.14em; text-transform:uppercase; color:${C.sky200}; }
  .divider-title { font-size:34pt; line-height:1.05; font-weight:800; letter-spacing:-0.02em; margin:8px 0 0; }
  .divider-sub { font-size:13pt; line-height:1.4; font-weight:600; color:${C.sky100}; margin-top:10px; max-width:6.4in; }
  .divider-meta { font-family:${MONO}; font-size:8pt; letter-spacing:0.08em; text-transform:uppercase; color:${C.sky200};
    border-top:1px solid rgba(255,255,255,0.3); padding-top:12px; margin-top:18px; }
  .divider-abstract { font-size:10.5pt; line-height:1.5; color:${C.onDark}; margin-top:14px; max-width:6.4in; opacity:0.92; }

  /* Section / contents pages */
  .section-page { break-before:page; }
  .toc h2, .appendix h1, .section-title { color:${C.heading}; }
  .toc-h { font-size:${pt('h1')}pt; font-weight:800; letter-spacing:-0.02em; color:${C.heading}; margin:0 0 6px; }
  .toc-rule { height:8px; width:64px; background:${C.sky}; border-radius:2px; margin:0 0 22px; }
  .toc-row { display:flex; align-items:baseline; gap:8px; margin:0 0 9px; break-inside:avoid; }
  .toc-num { font-family:${MONO}; font-size:9pt; color:${C.primary}; min-width:26px; }
  .toc-label { font-size:11pt; color:${C.heading}; font-weight:700; }
  .toc-tier { font-family:${MONO}; font-size:7.5pt; letter-spacing:0.06em; text-transform:uppercase; color:${C.muted}; }
  .toc-dots { flex:1; border-bottom:1.5px dotted ${C.borderDefault}; transform:translateY(-3px); }
  .toc-group { font-family:${MONO}; font-size:8pt; letter-spacing:0.1em; text-transform:uppercase; color:${C.muted};
    margin:20px 0 10px; }

  /* Body typography */
  .paper-body { }
  .lead { font-size:${pt('lead')}pt; line-height:${type('lead').lineHeight}; font-weight:600; color:${C.heading}; margin:0 0 14px; }
  p { margin:0 0 ${pt('body')}pt; text-align:justify; hyphens:auto; orphans:2; widows:2; }
  .lead { break-after:avoid; }
  .dropcap::first-letter { float:left; font-size:3.2em; line-height:0.82; font-weight:800; color:${C.navy};
    padding:2px 8px 0 0; }
  /* Headings stay with the text that follows them (block, not flex, so Chromium
     honours break-after:avoid reliably and never orphans a heading at a page foot). */
  .section-head { break-after:avoid; break-inside:avoid; margin:20px 0 8px; }
  .section-head .n { font-family:${MONO}; font-size:10pt; font-weight:600; color:${C.primary}; margin-right:10px; }
  .section-head .t { font-size:${pt('h2')}pt; font-weight:700; color:${C.heading}; letter-spacing:-0.01em; }

  /* keystat */
  .keystat { break-inside:avoid; background:${C.wash}; border-left:5px solid ${C.sky};
    border-radius:${T.radius.card}px; padding:16px 20px; margin:14px 0; }
  .keystat .label { font-family:${MONO}; font-size:8pt; letter-spacing:0.1em; text-transform:uppercase; color:${C.primary}; }
  .keystat .value { font-size:30pt; font-weight:800; color:${C.navy}; line-height:1.05; margin:4px 0 6px; letter-spacing:-0.01em; }
  .keystat .kbody { font-size:10pt; line-height:1.45; color:${C.body}; margin:0; text-align:left; }

  /* pullquote (inline) */
  .pullquote { break-inside:avoid; margin:18px 0; padding:4px 0 4px 18px; border-left:4px solid ${C.sky}; }
  .pullquote .q { font-size:16pt; line-height:1.3; font-weight:700; color:${C.navy}; letter-spacing:-0.01em; }
  .pullquote .cite { font-family:${MONO}; font-size:8pt; letter-spacing:0.06em; text-transform:uppercase; color:${C.muted}; margin-top:8px; }

  /* figure */
  .figure { break-inside:avoid; margin:16px 0; }
  /* List ("step-flow") figures may break across pages between steps, like tables,
     so a tall one doesn't bump whole to the next page leaving a near-empty page. */
  .figure-steps { break-inside:auto; }
  .figure .fhead { margin-bottom:6px; break-after:avoid; }
  .figure .fno { font-family:${MONO}; font-size:8pt; letter-spacing:0.08em; color:${C.primary}; }
  .figure .ftitle { font-size:10.5pt; font-weight:700; color:${C.heading}; }
  .figure img { display:block; width:100%; max-height:6.6in; object-fit:contain;
    border:1px solid ${C.borderSubtle}; border-radius:${T.radius.small}px; background:${C.grey50}; }
  .figure .fcap { font-size:9pt; line-height:1.4; color:${C.muted}; margin-top:6px; text-align:left; }
  .figure .fsrc { font-size:7.5pt; color:${C.muted}; margin-top:3px; }
  /* Image figures: scaled to 75% and centred to leave more room for text. */
  .fig-img { text-align:center; }
  .fig-img img { width:75%; max-height:5.6in; margin:0 auto; }
  .fig-img .fhead, .fig-img .fcap, .fig-img .fsrc { text-align:center; }
  .fig-img .fcap { margin-left:auto; margin-right:auto; max-width:75%; }
  .placeholder { display:flex; align-items:center; justify-content:center; min-height:1.6in;
    border:1px dashed ${C.borderDefault}; border-radius:${T.radius.small}px; color:${C.muted};
    font-family:${MONO}; font-size:8pt; letter-spacing:0.06em; text-transform:uppercase; background:${C.grey50}; }

  /* step-flow */
  .steps { margin:14px 0; }
  .step { display:flex; gap:12px; margin-bottom:10px; break-inside:avoid; }
  .step .num { flex:none; width:24px; height:24px; border-radius:50%; background:${C.sky};
    color:${C.navyDeep}; font-weight:800; font-size:10pt; display:flex; align-items:center; justify-content:center; }
  .step .st { font-size:10.5pt; font-weight:700; color:${C.heading}; }
  .step .sd { font-size:9.5pt; line-height:1.4; color:${C.body}; text-align:left; }

  /* interactive / video fallback */
  .embed { break-inside:avoid; margin:16px 0; border:1px dashed ${C.borderDefault};
    border-radius:${T.radius.card}px; padding:16px 18px; background:${C.grey50}; }
  .embed .ey { font-family:${MONO}; font-size:8pt; letter-spacing:0.1em; text-transform:uppercase; color:${C.primary}; }
  .embed .et { font-size:11pt; font-weight:700; color:${C.heading}; margin:4px 0; }
  .embed .ec { font-size:9.5pt; line-height:1.45; color:${C.body}; text-align:left; }
  .embed .el { font-size:8.5pt; color:${C.link}; margin-top:6px; word-break:break-all; }

  /* table */
  table { width:100%; border-collapse:collapse; margin:14px 0; font-size:9pt; }
  thead { display:table-header-group; }           /* repeat header if a table spans pages */
  tr { break-inside:avoid; }                       /* never split a row across a page break */
  caption { caption-side:top; text-align:left; }
  /* A table title is a one-line header; keep it with the table that follows it. */
  .tbl-title { font-size:10.5pt; font-weight:700; color:${C.heading}; margin:14px 0 6px; break-after:avoid; break-inside:avoid; }
  th { background:${C.navy}; color:${C.onDark}; font-size:8.5pt; font-weight:700; text-align:left;
    padding:7px 9px; border:1px solid ${C.navy}; }
  td { padding:6px 9px; border:1px solid ${C.borderSubtle}; vertical-align:top; line-height:1.35; text-align:left; }
  tbody tr:nth-child(even) td { background:${C.grey100}; }
  .tbl-cap { font-size:9pt; color:${C.muted}; margin-top:5px; }
  .tbl-src { font-family:${MONO}; font-size:7.5pt; color:${C.muted}; margin-top:2px; }

  /* tags + related */
  .tag-row { margin:16px 0; display:flex; flex-wrap:wrap; gap:6px; }
  .tag { font-family:${MONO}; font-size:7.5pt; letter-spacing:0.06em; text-transform:uppercase; color:${C.primary};
    background:${C.wash}; border-radius:999px; padding:3px 9px; }
  .related { break-inside:avoid; margin:18px 0 0; border-top:1px solid ${C.borderSubtle}; padding-top:12px; }
  .related .rh { font-family:${MONO}; font-size:8pt; letter-spacing:0.1em; text-transform:uppercase; color:${C.muted}; margin-bottom:8px; }
  .related .ri { font-size:10pt; color:${C.heading}; margin-bottom:5px; }
  .related .ri .rn { font-family:${MONO}; font-size:8.5pt; color:${C.primary}; margin-right:8px; }

  /* appendix */
  .appendix { break-before:page; }
  .appendix .ax-eyebrow { font-family:${MONO}; font-size:8pt; letter-spacing:0.14em; text-transform:uppercase; color:${C.primary}; }
  .appendix h1 { font-size:${pt('h1')}pt; font-weight:800; letter-spacing:-0.02em; color:${C.heading}; margin:6px 0 4px; }
  .appendix .ax-lede { font-size:${pt('lead')}pt; line-height:1.45; color:${C.heading}; font-weight:600; margin:8px 0 16px; }
  .appendix h2 { font-size:${pt('h2')}pt; font-weight:700; color:${C.heading}; margin:18px 0 4px; break-after:avoid; }
  .appendix .ax-meta { font-family:${MONO}; font-size:8pt; letter-spacing:0.08em; text-transform:uppercase; color:${C.muted}; margin-bottom:8px; }
  .repo { break-inside:avoid; border-left:4px solid ${C.primary}; padding:4px 0 4px 14px; margin:12px 0; }
  .repo .rn { font-family:${MONO}; font-size:10pt; font-weight:700; color:${C.navy}; }
  .repo .rs { font-family:${MONO}; font-size:7.5pt; text-transform:uppercase; letter-spacing:0.06em; color:${C.muted}; margin-left:8px; }
  .repo .rd { font-size:9.5pt; line-height:1.4; color:${C.body}; margin:4px 0; text-align:left; }
  .repo .ru { font-size:8pt; color:${C.link}; word-break:break-all; }
  .res-group { margin:14px 0; break-inside:avoid; }
  .res-item { margin:8px 0; }
  .res-item .rt2 { font-size:10pt; font-weight:700; color:${C.heading}; }
  .res-item .rd2 { font-size:9pt; line-height:1.4; color:${C.body}; text-align:left; }
  .res-item .ru2 { font-size:8pt; color:${C.link}; word-break:break-all; }
  .ax-images { display:grid; grid-template-columns:1fr 1fr; gap:8px; margin:10px 0; break-inside:avoid; }
  .ax-images img { width:100%; height:1.7in; object-fit:cover; border-radius:${T.radius.small}px; border:1px solid ${C.borderSubtle}; }
  .ax-cap { font-size:8.5pt; color:${C.muted}; margin-top:4px; }
  `;
}

// ---- front matter --------------------------------------------------------
function renderCover(corpus, edition, profile) {
  // Use the dedicated print-cover art (public/images/covers/<locale>/, upscaled hero
  // preferred) rather than defaulting to the first paper's hero.
  const heroUrl = imgUrl(`public/images/covers/${corpus.locale}/hero.jpg`);
  const bg = heroUrl ? `<img class="bg" src="${heroUrl}" alt=""><div class="scrim"></div>` : '';
  const n = corpus.papers.length;
  const papersWord = (corpus.ui.ui && corpus.ui.ui.papers_word) || 'papers';
  return `<section class="bleed"><div class="art">
    ${bg}
    <div class="pad" style="justify-content:space-between;">
      <div><span class="rt" style="string-set:corpusTitle content(text);">${esca(inlineText(corpus.title))}</span>
        <span class="plate"><img src="${brandingUrl('alberta-wordmark.png')}" alt="Government of Alberta"></span></div>
      <div>
        <div class="accent" style="margin-bottom:18px;"></div>
        <h1 class="cover-title">${corpus.site.i18n[corpus.locale].hero ? corpus.site.i18n[corpus.locale].hero.title : esca(corpus.title)}</h1>
        <p class="cover-sub" style="margin-top:16px;">${esca(corpus.tagline)}</p>
        <p class="cover-meta" style="margin-top:24px;">${n} ${esca(papersWord)} &middot; ${esca(edition)}</p>
      </div>
    </div>
  </div>${bleedMarksHtml(profile)}</section>`;
}

function renderCredits(corpus, edition, profile) {
  const pubShort = corpus.ui.publisher_short || '';
  return `<section class="bleed"><div class="art" style="background:${C.white}; color:${C.body};">
    <span class="rt" style="string-set:corpusTitle content(text);">${esca(inlineText(corpus.title))}</span>
    <div class="pad" style="justify-content:space-between;">
      <div><img src="${brandingUrl('alberta-wordmark.png')}" alt="Government of Alberta" style="height:30px; display:block;"></div>
      <div>
        <div class="accent" style="margin-bottom:16px;"></div>
        <p style="font-size:13pt; font-weight:700; color:${C.heading}; margin:0 0 4px;">${esca(inlineText(corpus.title))}</p>
        <p style="font-size:10pt; color:${C.muted}; margin:0 0 18px; max-width:5.6in;">${esca(corpus.tagline)}</p>
        <p style="font-family:${MONO}; font-size:8.5pt; line-height:1.7; color:${C.muted}; letter-spacing:0.04em;">
          ${esca(corpus.publisher)}<br>
          ${esca(edition)} &middot; ${esca(pubShort)}<br>
          thevelocitywhitepapers.com<br>
          Open source &middot; MIT License
        </p>
      </div>
    </div>
  </div>${bleedMarksHtml(profile)}</section>`;
}

function renderToc(corpus) {
  const ui = corpus.ui;
  const heading = (ui.ui && ui.ui.contents) || 'Contents';
  const tierLabels = (ui.ui && ui.ui.tier_labels) || {};
  let rows = '';
  let lastTrack = null;
  for (const p of corpus.papers) {
    if (p.track && p.track !== lastTrack) {
      rows += `<div class="toc-group">${esca(p.track)}</div>`;
      lastTrack = p.track;
    }
    const tier = tierLabels[p.tier] || p.tier || '';
    rows += `<div class="toc-row">
      <span class="toc-num">${esca(p.num)}</span>
      <span class="toc-label">${esca(p.title)}</span>
      <span class="toc-dots"></span>
      <span class="toc-tier">${esca(tier)}</span>
    </div>`;
  }
  // Appendices
  const ax = corpus.appendices || {};
  const axRows = [];
  if (ax.about) axRows.push(appendixTitle(corpus, 'about'));
  if (ax.repos) axRows.push(appendixTitle(corpus, 'repos'));
  if (ax.resources) axRows.push(appendixTitle(corpus, 'resources'));
  let axHtml = '';
  if (axRows.length) {
    axHtml += `<div class="toc-group">${corpus.locale === 'fr' ? 'Annexes' : 'Appendices'}</div>`;
    for (const t of axRows) {
      axHtml += `<div class="toc-row"><span class="toc-num">&middot;</span><span class="toc-label">${esca(t)}</span><span class="toc-dots"></span></div>`;
    }
  }
  return `<section class="section-page toc">
    <span class="rt">${esca(heading)}</span>
    <div class="toc-h">${esca(heading)}</div>
    <div class="toc-rule"></div>
    ${rows}${axHtml}
  </section>`;
}

function appendixTitle(corpus, key) {
  const fr = corpus.locale === 'fr';
  if (key === 'about') {
    const a = corpus.appendices.about;
    return inlineText([a.title_lead, a.title_em].filter(Boolean).join(' ')) || (fr ? 'À propos' : 'About');
  }
  if (key === 'repos') {
    const pg = corpus.appendices.repos.page || {};
    const lead = pg.title_lead ? (pg.title_lead[corpus.locale] || pg.title_lead.en) : '';
    const em = pg.title_em ? (pg.title_em[corpus.locale] || pg.title_em.en) : '';
    return ([lead, em].filter(Boolean).join(' ').trim()) || (fr ? 'Dépôts' : 'Repositories');
  }
  if (key === 'resources') {
    const pg = corpus.appendices.resources.page || {};
    return ([pg.title_lead, pg.title_em].filter(Boolean).join(' ').trim()) || (fr ? 'Ressources' : 'Resources');
  }
  return key;
}

// ---- paper divider + body -----------------------------------------------
function renderDivider(corpus, p, profile) {
  const ui = corpus.ui.ui || {};
  const tier = (ui.tier_labels && ui.tier_labels[p.tier]) || p.tier || '';
  // A paper may carry a portrait chapter cover (chapter.jpg beside hero.jpg), composed
  // for this page; the landscape hero is the fallback and loses its sides to the crop.
  const chapterArt = p.heroImage && imgUrl(p.heroImage.src.replace(/[^/]+\.jpg$/, 'chapter.jpg'));
  const hero = chapterArt || (p.heroImage && imgUrl(p.heroImage.src));
  const bg = hero ? `<img class="bg"${chapterArt ? ' style="object-position:50% 0"' : ''} src="${hero}" alt="${esca(p.heroImage.alt || '')}"><div class="scrim"></div>`
                  : `<div class="scrim" style="background:linear-gradient(160deg,${C.navy},${C.navyDeep});"></div>`;
  const metaBits = [];
  if (p.track) metaBits.push(esca(p.track));
  if (p.reading_min) metaBits.push(`${p.reading_min} ${esca(ui.min || 'min')}`);
  if (p.published) metaBits.push(esca(p.published));
  const authors = (p.authors || []).map(esca).join(' &middot; ');
  return `<section class="bleed"><div class="art">
    ${bg}
    <div class="pad" style="justify-content:flex-end;">
      <div class="divider-eyebrow">${corpus.locale === 'fr' ? 'Livre blanc' : 'Paper'} ${esca(p.num)} &middot; ${esca(tier)}</div>
      <h2 class="divider-title">${esca(p.title)}</h2>
      ${p.subtitle ? `<p class="divider-sub">${esca(p.subtitle)}</p>` : ''}
      <div class="divider-meta">${metaBits.join(' &nbsp;·&nbsp; ')}</div>
      ${authors ? `<div class="divider-meta" style="border-top:none;padding-top:4px;margin-top:4px;">${authors}</div>` : ''}
      ${p.abstract ? `<p class="divider-abstract">${esca(p.abstract)}</p>` : ''}
    </div>
  </div>${bleedMarksHtml(profile)}</section>`;
}

function renderPaper(corpus, p) {
  let html = `<section class="paper-body">
    <div class="rt">${esca(p.title)}</div>`;
  if (p.placeholder && p.bodyLocale !== corpus.locale) {
    html += `<p class="lead">${esca(corpus.locale === 'fr'
      ? 'La traduction française de ce livre blanc est à venir. Le résumé ci-dessus en présente le contenu.'
      : 'A full translation of this paper is forthcoming. The abstract above summarizes its content.')}</p>`;
  }
  for (const b of p.blocks) html += renderBlock(corpus, p, b);
  html += `</section>`;
  return html;
}

function renderBlock(corpus, p, b) {
  switch (b.type) {
    case 'dropcap_paragraph':
      return `<p class="dropcap">${mdSpans(b.text)}</p>`;
    case 'paragraph':
      return mdParagraphs(b.text);
    case 'section_heading':
      return `<div class="section-head">${b.n ? `<span class="n">${esca(b.n)}</span>` : ''}<span class="t">${esca(b.title)}</span></div>`;
    case 'keystat':
      return `<div class="keystat">
        ${b.label ? `<div class="label">${esca(b.label)}</div>` : ''}
        ${b.value ? `<div class="value">${esca(b.value)}</div>` : ''}
        ${b.body ? `<p class="kbody">${mdSpans(b.body)}</p>` : ''}</div>`;
    case 'pullquote':
      return `<div class="pullquote"><div class="q">${esca(b.text)}</div>${b.cite ? `<div class="cite">${esca(b.cite)}</div>` : ''}</div>`;
    case 'figure':
      return renderFigure(corpus, p, b);
    case 'youtube':
      return renderVideo(corpus, b);
    case 'table':
      return renderTable(b);
    case 'tag_row':
      return renderTags(b);
    case 'related':
      return renderRelated(corpus, p);
    default:
      return '';
  }
}

function figHead(b) {
  if (!b.fno && !b.title) return '';
  return `<div class="fhead">${b.fno ? `<span class="fno">${esca(b.fno)}</span> ` : ''}${b.title ? `<span class="ftitle">${esca(b.title)}</span>` : ''}</div>`;
}

function renderFigure(corpus, p, b) {
  // Chart figures: step-flow renders; canvas:/sim: become a static fallback.
  if (b.chart && b.chart.kind === 'step-flow') {
    const steps = (b.chart.steps || []).map((s, i) => `<div class="step">
      <div class="num">${i + 1}</div>
      <div><div class="st">${esca(s.title)}</div>${s.desc ? `<div class="sd">${esca(s.desc)}</div>` : ''}</div>
    </div>`).join('');
    return `<div class="figure figure-steps">${figHead(b)}<div class="steps">${steps}</div>${b.caption ? `<div class="fcap">${esca(b.caption)}</div>` : ''}</div>`;
  }
  if (b.chart && b.chart.kind) {
    return `<div class="embed">
      <div class="ey">${corpus.locale === 'fr' ? 'Figure interactive' : 'Interactive figure'}</div>
      <div class="et">${esca(b.title || (corpus.locale === 'fr' ? 'Visualisation interactive' : 'Interactive visualization'))}</div>
      ${b.caption ? `<div class="ec">${esca(b.caption)}</div>` : ''}
      <div class="el">${corpus.locale === 'fr' ? 'Version interactive en ligne : ' : 'View the interactive version online: '}${esca(p.url)}</div>
    </div>`;
  }
  // Image figure (scaled to 75% and centred).
  const src = b.image && imgUrl(b.image.src);
  const media = src
    ? `<img src="${src}" alt="${esca((b.image && b.image.alt) || b.title || '')}">`
    : `<div class="placeholder">${corpus.locale === 'fr' ? 'Image non disponible' : 'Image unavailable'}</div>`;
  return `<div class="figure fig-img">${figHead(b)}${media}
    ${b.caption ? `<div class="fcap">${esca(b.caption)}</div>` : ''}
    ${b.source ? `<div class="fsrc">${esca(b.source)}</div>` : ''}</div>`;
}

function renderVideo(corpus, b) {
  return `<div class="embed">
    <div class="ey">${corpus.locale === 'fr' ? 'Vidéo' : 'Video'}</div>
    ${b.title ? `<div class="et">${esca(b.title)}</div>` : ''}
    ${b.caption ? `<div class="ec">${esca(b.caption || b.alt || '')}</div>` : ''}
    <div class="el">${esca(b.url)}</div>
  </div>`;
}

function renderTable(b) {
  const cols = b.columns || [];
  const head = `<tr>${cols.map((c) => `<th>${esca(inlineText(c))}</th>`).join('')}</tr>`;
  const rows = (b.rows || []).map((r) =>
    `<tr>${r.map((cell) => `<td>${mdSpans(inlineText(cell))}</td>`).join('')}</tr>`).join('');
  return `${b.title ? `<div class="tbl-title">${esca(b.title)}</div>` : ''}
    <table><thead>${head}</thead><tbody>${rows}</tbody></table>
    ${b.caption ? `<div class="tbl-cap">${esca(b.caption)}</div>` : ''}
    ${b.source ? `<div class="tbl-src">${esca(b.source)}</div>` : ''}`;
}

function renderTags(b) {
  if (!b.tags || !b.tags.length) return '';
  return `<div class="tag-row">${b.tags.map((t) => `<span class="tag">${esca(t)}</span>`).join('')}</div>`;
}

function renderRelated(corpus, p) {
  const ids = (p.related || []).filter((id) => corpus.lookup.has(id));
  if (!ids.length) return '';
  const ui = corpus.ui.ui || {};
  const head = ui.read_next || (corpus.locale === 'fr' ? 'À lire ensuite' : 'Read next');
  const items = ids.map((id) => {
    const r = corpus.lookup.get(id);
    return `<div class="ri"><span class="rn">${esca(r.num)}</span>${esca(r.title)}</div>`;
  }).join('');
  return `<div class="related"><div class="rh">${esca(head)}</div>${items}</div>`;
}

// ---- appendices ----------------------------------------------------------
function renderAbout(corpus) {
  const a = corpus.appendices.about;
  if (!a) return '';
  const fr = corpus.locale === 'fr';
  let html = `<section class="appendix"><span class="rt">${esca(appendixTitle(corpus, 'about'))}</span>
    ${a.eyebrow ? `<div class="ax-eyebrow">${esca(a.eyebrow)}</div>` : ''}
    <h1>${esca([a.title_lead, a.title_em].filter(Boolean).join(' '))}</h1>
    ${a.lede ? `<p class="ax-lede">${mdSpans(a.lede)}</p>` : ''}`;
  const sectionKeys = ['created', 'tools', 'platform', 'use', 'living'];
  for (const k of sectionKeys) {
    const s = a[k];
    if (!s) continue;
    html += `<h2>${esca(s.heading)}</h2>`;
    if (s.meta) html += `<div class="ax-meta">${esca(s.meta)}</div>`;
    for (const para of (s.paras || [])) html += mdParagraphs(para);
    if (s.images && s.images.length) {
      const imgs = s.images.map((im) => { const u = imgUrl(im.src); return u ? `<img src="${u}" alt="${esca(im.alt || '')}">` : ''; }).join('');
      if (imgs) html += `<div class="ax-images">${imgs}</div>`;
      if (s.images_caption) html += `<div class="ax-cap">${esca(s.images_caption)}</div>`;
    }
  }
  if (a.disclaimer) html += `<h2>${fr ? 'Avis' : 'Disclaimer'}</h2>${mdParagraphs(a.disclaimer)}`;
  html += `</section>`;
  return html;
}

function renderRepos(corpus) {
  const data = corpus.appendices.repos;
  if (!data) return '';
  const L = corpus.locale;
  const pg = data.page || {};
  const lede = pg.lede ? (pg.lede[L] || pg.lede.en) : '';
  const catLabel = new Map((data.categories || []).map((c) => [c.id, (c.label && (c.label[L] || c.label.en)) || c.id]));
  const live = pg.live ? (pg.live[L] || pg.live.en) : 'Live';
  const soon = pg.soon ? (pg.soon[L] || pg.soon.en) : '';
  let html = `<section class="appendix"><span class="rt">${esca(appendixTitle(corpus, 'repos'))}</span>
    ${pg.eyebrow ? `<div class="ax-eyebrow">${esca(pg.eyebrow[L] || pg.eyebrow.en)}</div>` : ''}
    <h1>${esca(appendixTitle(corpus, 'repos'))}</h1>
    ${lede ? `<p class="ax-lede">${esca(lede)}</p>` : ''}`;
  // Group by category, in declared category order.
  for (const cat of (data.categories || [])) {
    const repos = (data.repos || []).filter((r) => r.category === cat.id);
    if (!repos.length) continue;
    html += `<h2>${esca(catLabel.get(cat.id))}</h2>`;
    const note = cat.note ? (cat.note[L] || cat.note.en) : '';
    if (note) html += `<div class="ax-meta">${esca(note)}</div>`;
    for (const r of repos) {
      const desc = r.description ? (r.description[L] || r.description.en) : '';
      const status = r.available ? live : soon;
      html += `<div class="repo">
        <div><span class="rn">${esca(r.name)}</span>${status ? `<span class="rs">${esca(status)}</span>` : ''}</div>
        ${desc ? `<div class="rd">${esca(desc)}</div>` : ''}
        ${r.url ? `<div class="ru">${esca(r.url)}</div>` : ''}
      </div>`;
    }
  }
  html += `</section>`;
  return html;
}

function renderResources(corpus) {
  const data = corpus.appendices.resources;
  if (!data) return '';
  const pg = data.page || {};
  let html = `<section class="appendix"><span class="rt">${esca(appendixTitle(corpus, 'resources'))}</span>
    ${pg.eyebrow ? `<div class="ax-eyebrow">${esca(pg.eyebrow)}</div>` : ''}
    <h1>${esca(appendixTitle(corpus, 'resources'))}</h1>
    ${pg.lede ? `<p class="ax-lede">${esca(pg.lede)}</p>` : ''}`;
  for (const g of (data.groups || [])) {
    html += `<div class="res-group"><h2>${esca(g.heading)}</h2>`;
    for (const it of (g.items || [])) {
      html += `<div class="res-item">
        <div class="rt2">${esca(it.title)}</div>
        ${it.desc ? `<div class="rd2">${esca(it.desc)}</div>` : ''}
        ${it.href ? `<div class="ru2">${esca(it.href)}</div>` : ''}
      </div>`;
    }
    html += `</div>`;
  }
  html += `</section>`;
  return html;
}

// Crop marks for FULL-BLEED pages: 8 ticks (two per trim corner) drawn as an
// absolute overlay inside the .bleed sheet, at media coordinates. Bleed pages have
// no page margin, so margin-box marks can't be used there.
function bleedMarksHtml(profile) {
  if (!profile.marks) return '';
  const { mediaW, mediaH, outer, markOffset: mo, markLength: ml } = profile.marks;
  const L = outer, R = mediaW - outer, T = outer, B = mediaH - outer; // trim edges
  const v = (x, y) => `<i style="left:${inch(x)};top:${inch(y)};width:1px;height:${inch(ml)};"></i>`;
  const h = (x, y) => `<i style="left:${inch(x)};top:${inch(y)};height:1px;width:${inch(ml)};"></i>`;
  const marks = [
    v(L, T - mo - ml), h(L - mo - ml, T),   // top-left
    v(R, T - mo - ml), h(R + mo, T),         // top-right
    v(L, B + mo),      h(L - mo - ml, B),    // bottom-left
    v(R, B + mo),      h(R + mo, B),         // bottom-right
  ].join('');
  return `<div class="marks">${marks}</div>`;
}

// A blank full-bleed leaf (white) with crop marks — used to pad the press interior
// at the start and end (endpapers / keeping the bound page count correct).
function renderBlank(profile) {
  return `<section class="bleed"><div class="art" style="background:${C.white};"></div>${bleedMarksHtml(profile)}</section>`;
}

// Crop marks for FLOWING pages: each @page corner margin box carries an SVG image
// (via `content: url(...)`) sized to the box, with the two trim ticks drawn at the
// trim corner. Margin-box image content renders thin and repeats on every page
// (unlike margin-box backgrounds, which Chromium fills solid, or position:fixed,
// which only paints the first page here).
function cornerMarksCss(profile) {
  if (!profile.marks) return '';
  const PX = 96;
  const { outer, markOffset: mo, markLength: ml, topMargin: TM, botMargin: BM, sideMargin: SM } = profile.marks;
  const o = outer * PX, mop = mo * PX, mlp = ml * PX, sm = SM * PX, tm = TM * PX, bm = BM * PX;
  const r = (n) => Math.round(n * 100) / 100;
  const line = (x1, y1, x2, y2) => `%3Cline x1='${r(x1)}' y1='${r(y1)}' x2='${r(x2)}' y2='${r(y2)}' stroke='black' stroke-width='1'/%3E`;
  const svg = (w, h, lines) => `url("data:image/svg+xml;utf8,%3Csvg xmlns='http://www.w3.org/2000/svg' width='${r(w)}' height='${r(h)}'%3E${lines}%3C/svg%3E")`;
  const trx = sm - o, bly = bm - o; // trim-right / trim-bottom within their boxes
  const tl = svg(sm, tm, line(o, 0, o, mlp) + line(0, o, mlp, o));
  const tr = svg(sm, tm, line(trx, 0, trx, mlp) + line(trx + mop, o, trx + mop + mlp, o));
  const bl = svg(sm, bm, line(o, bly + mop, o, bly + mop + mlp) + line(0, bly, mlp, bly));
  const br = svg(sm, bm, line(trx, bly + mop, trx, bly + mop + mlp) + line(trx + mop, bly, trx + mop + mlp, bly));
  return `@top-left-corner{content:${tl};} @top-right-corner{content:${tr};} @bottom-left-corner{content:${bl};} @bottom-right-corner{content:${br};}`;
}

// ---- document ------------------------------------------------------------
function buildCorpusHtml(corpus, opts = {}) {
  const edition = opts.edition || '';
  const profile = opts.profile || getProfile('digital');
  const fontsLink = `<style>${fontFaceCss()}</style>`;

  const blanks = profile.blankPad === true ? 1 : (Number(profile.blankPad) || 0);
  let body = '';
  for (let i = 0; i < blanks; i++) body += renderBlank(profile);   // leading endpapers
  if (!profile.dropCovers) body += renderCover(corpus, edition, profile);
  body += renderCredits(corpus, edition, profile);
  body += renderToc(corpus);
  for (const p of corpus.papers) {
    body += renderDivider(corpus, p, profile);
    body += renderPaper(corpus, p);
  }
  body += renderAbout(corpus);
  body += renderRepos(corpus);
  body += renderResources(corpus);
  for (let i = 0; i < blanks; i++) body += renderBlank(profile);   // trailing endpapers

  return `<!doctype html><html lang="${corpus.locale}"><head><meta charset="utf-8">
    <title>${esca(inlineText(corpus.title))}</title>
    ${fontsLink}
    <style>${styles(profile)}</style>
  </head><body>${body}</body></html>`;
}

module.exports = { buildCorpusHtml };
