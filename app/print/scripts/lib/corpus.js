'use strict';
// Loads the entire Velocity White Papers corpus for one locale into a normalized
// in-memory model the renderer consumes. Read-only against the whitepaper source.
//
// The build is driven by data/order.json: every id listed there (in order) is
// included. Adding a paper to order.json + papers.json + a body file is all it
// takes for it to appear in the PDF — no code change.

const fs = require('fs');
const path = require('path');
const { DATA, PAPERS_DIR, PAGES_DIR, readJson } = require('./config');

// Pick the localized value from a {en, fr} pair, falling back to en then to the
// raw value if it is not a locale map.
function loc(val, locale) {
  if (val && typeof val === 'object' && !Array.isArray(val) && ('en' in val || 'fr' in val)) {
    return val[locale] != null ? val[locale] : val.en;
  }
  return val;
}

// A body is a placeholder when it carries no renderable blocks.
function isPlaceholder(body) {
  return !body || !Array.isArray(body.blocks) || body.blocks.filter(
    (b) => b && b.type !== 'tag_row' && b.type !== 'related'
  ).length === 0;
}

function loadCorpus(locale) {
  const site = readJson(path.join(DATA, 'site.json'));
  const order = readJson(path.join(DATA, 'order.json'));
  const inventory = readJson(path.join(DATA, 'papers.json'));
  const byId = new Map(inventory.papers.map((p) => [p.id, p]));

  const ui = site.i18n[locale] || site.i18n[site.default_locale];

  const papers = [];
  for (const id of order.order) {
    const inv = byId.get(id);
    if (!inv) { console.warn(`  (skip) ${id} is in order.json but not papers.json`); continue; }

    // Localized inventory metadata (title/subtitle/abstract live under i18n.fr).
    const i18n = (locale !== 'en' && inv.i18n && inv.i18n[locale]) ? inv.i18n[locale] : {};
    const meta = {
      id: inv.id,
      num: inv.num,
      tier: inv.tier,
      track: inv.track,
      authors: inv.authors || [],
      published: inv.published || null,
      reading_min: inv.reading_min,
      status: inv.status,
      tags: inv.tags || [],
      related: inv.related || [],
      title: i18n.title || inv.title,
      subtitle: i18n.subtitle || inv.subtitle,
      abstract: i18n.abstract || inv.abstract,
    };

    // Per-paper body for this locale (fall back to English if the locale file is
    // absent or empty). Body carries hero_image, sections[], blocks[].
    let body = null;
    let bodyLocale = locale;
    const bodyPath = path.join(PAPERS_DIR, `${id}.${locale}.json`);
    if (fs.existsSync(bodyPath)) body = readJson(bodyPath);
    if (isPlaceholder(body) && locale !== 'en') {
      const enPath = path.join(PAPERS_DIR, `${id}.en.json`);
      if (fs.existsSync(enPath)) { body = readJson(enPath); bodyLocale = 'en'; }
    }

    papers.push({
      ...meta,
      bodyLocale,
      heroImage: body && body.hero_image ? body.hero_image : null,
      blocks: body && Array.isArray(body.blocks) ? body.blocks : [],
      placeholder: isPlaceholder(body),
      url: `https://thevelocitywhitepapers.com/#/paper/${id}`,
    });
  }

  // Build a lightweight lookup the renderer uses for `related` blocks.
  const lookup = new Map(papers.map((p) => [p.id, { num: p.num, title: p.title }]));

  return {
    locale,
    site,
    ui,
    sequenceFormat: (site.sequence_format && site.sequence_format[locale]) || '{i} of {N}',
    title: ui.title,
    tagline: ui.tagline,
    publisher: ui.publisher,
    papers,
    lookup,
    appendices: loadAppendices(locale),
  };
}

function loadAppendices(locale) {
  const out = {};

  const aboutPath = path.join(PAGES_DIR, `about.${locale}.json`);
  if (fs.existsSync(aboutPath)) out.about = readJson(aboutPath);

  const resPath = path.join(PAGES_DIR, `resources.${locale}.json`);
  if (fs.existsSync(resPath)) out.resources = readJson(resPath);

  const reposPath = path.join(DATA, 'repos.json');
  if (fs.existsSync(reposPath)) out.repos = readJson(reposPath);

  return out;
}

module.exports = { loadCorpus, loc, isPlaceholder };
