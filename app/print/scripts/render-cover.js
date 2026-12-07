'use strict';
// Renders the Blurb wrap-around hardcover (front + spine + back as one spread) to
// a print-ready PDF, one file per locale, at the exact blurb-specification size.
// Usage: node scripts/render-cover.js [--locale=en|fr]
//   Proof a candidate: COVER_ART=<image> VOLUME=2 PAPERS_FROM=23 PAPERS_TO=38 \
//     node scripts/render-cover.js --locale=en --tag=<name>   → output/cover-proofs/
//   VOLUME=1 YEAR=2026 to override the volume number / spine year.

const fs = require('fs');
const path = require('path');
const { ROOT, OUT_DIR, DATA, readJson, fileUrl } = require('./lib/config');
const { loadCorpus } = require('./lib/corpus');
const { buildCoverHtml } = require('./lib/cover-html');
const { blurbCover } = require('./lib/print-profile');

// Per-locale spine widths are DATA-DRIVEN (they change with page count): read from
// cover-spines.json, overridable per locale by env. The build requires a value — it
// will not guess a spine.
let SPINES = {};
try { SPINES = readJson(path.join(ROOT, 'cover-spines.json')); } catch (e) { SPINES = {}; }

function writablePath(preferred) {
  const tryLock = (p) => {
    try { fs.closeSync(fs.openSync(p, 'a')); return true; } catch (e) { return e.code !== 'EBUSY' && e.code !== 'EPERM'; }
  };
  if (!fs.existsSync(preferred) || tryLock(preferred)) return preferred;
  const ext = path.extname(preferred);
  const base = preferred.slice(0, -ext.length);
  for (let i = 1; i < 50; i++) {
    const alt = `${base}-${i}${ext}`;
    if (!fs.existsSync(alt) || tryLock(alt)) {
      console.warn(`  (note) ${path.basename(preferred)} is locked; writing ${path.basename(alt)}`);
      return alt;
    }
  }
  return preferred;
}

function localesToRender(arg) {
  if (arg) return [arg];
  const site = readJson(path.join(DATA, 'site.json'));
  return (site.locales || [{ code: 'en' }]).map((l) => l.code);
}

async function renderLocale(browser, locale, opts) {
  // Per-locale values: env override → cover-spines.json → (error if no spine).
  const L = locale.toUpperCase();
  const cfg = (SPINES && SPINES[locale]) || {};
  const val = (env, key) => process.env[`${env}_${L}`] || process.env[env] || (cfg[key] != null ? String(cfg[key]) : undefined);
  const spineW = val('SPINE_W', 'spineW');
  const coverW = val('COVER_W', 'coverW');
  const coverH = val('COVER_H', 'coverH');
  if (!spineW && !coverW) {
    throw new Error(`No spine width for "${locale}". Add {"${locale}": {"spineW": <inches>}} to cover-spines.json `
      + `(Blurb's "Gutter / Spine" width for your page count) or set SPINE_W_${L}=<inches>.`);
  }
  const cover = blurbCover({ coverW, coverH, spineW });
  const corpus = loadCorpus(locale);
  const html = buildCoverHtml(corpus, cover, opts);
  // A proof (--tag=<name>, usually with COVER_ART) writes to output/cover-proofs/ and
  // never touches the real cover PDFs.
  const outDir = opts.tag ? path.join(OUT_DIR, 'cover-proofs') : OUT_DIR;
  if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });
  const stem = opts.tag ? `cover-proof.${opts.tag}.${locale}` : `velocity-whitepapers.${locale}.cover`;
  const htmlPath = path.join(outDir, opts.tag ? `_${stem}.html` : `_cover.${locale}.html`);
  fs.writeFileSync(htmlPath, html);
  console.log(`  [${locale}] spine ${cover.spineW}in → spread ${cover.mediaW.toFixed(3)}×${cover.mediaH}in, HTML -> ${path.relative(process.cwd(), htmlPath)}`);

  const page = await browser.newPage();
  try {
    await page.goto(fileUrl(htmlPath), { waitUntil: 'load', timeout: 60000 });
    try { await page.evaluate(() => (document.fonts ? document.fonts.ready : Promise.resolve())); } catch (e) {}
    await new Promise((r) => setTimeout(r, 600));
    const target = writablePath(path.join(outDir, `${stem}.pdf`));
    if (opts.tag) {
      // A picture of the whole spread, for looking at on a screen.
      await page.setViewport({ width: Math.round(cover.mediaW * 96), height: Math.round(cover.mediaH * 96), deviceScaleFactor: 1.5 });
      await page.screenshot({ path: path.join(outDir, `${stem}.png`) });
    }
    await page.pdf({ path: target, printBackground: true, preferCSSPageSize: true, displayHeaderFooter: false });
    // Force the exact spread size in points (Chromium's page.pdf is off by a fraction).
    try {
      const { PDFDocument } = require('pdf-lib');
      const doc = await PDFDocument.load(fs.readFileSync(target));
      doc.getPages().forEach((p) => p.setSize(cover.mediaW * 72, cover.mediaH * 72));
      fs.writeFileSync(target, await doc.save());
    } catch (e) { console.warn('  (note) cover size normalize skipped:', e.message); }
    const kb = Math.round(fs.statSync(target).size / 1024);
    console.log(`  [${locale}] COVER -> ${path.relative(process.cwd(), target)} (${kb} KB)`);
  } finally {
    await page.close();
  }
}

async function main() {
  const args = process.argv.slice(2);
  const localeArg = (args.find((a) => a.startsWith('--locale=')) || '').split('=')[1] || '';
  const opts = { volume: process.env.VOLUME || '1', year: process.env.YEAR || String(new Date().getFullYear()) };
  // Proofing options: COVER_ART=<image path>, PAPERS_FROM / PAPERS_TO, COVER_SHIFT_LEFT_CM, --tag=<name>.
  if (process.env.COVER_ART) opts.art = path.resolve(process.env.COVER_ART);
  if (process.env.PAPERS_FROM) opts.papersFrom = process.env.PAPERS_FROM;
  if (process.env.PAPERS_TO) opts.papersTo = process.env.PAPERS_TO;
  if (process.env.COVER_SHIFT_LEFT_CM) opts.shiftLeftCm = process.env.COVER_SHIFT_LEFT_CM;
  opts.tag = (args.find((a) => a.startsWith('--tag=')) || '').split('=')[1] || '';

  if (!fs.existsSync(OUT_DIR)) fs.mkdirSync(OUT_DIR, { recursive: true });
  const locales = localesToRender(localeArg);
  console.log(`Rendering Blurb hardcover (Vol ${opts.volume}, ${opts.year}) for: ${locales.join(', ')}`);

  const puppeteer = require('puppeteer');
  const browser = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox', '--allow-file-access-from-files'] });
  try {
    for (const l of locales) await renderLocale(browser, l, opts);
  } finally {
    await browser.close();
  }
  console.log('Done.');
}

main().catch((e) => { console.error('Cover render failed:', e); process.exit(1); });
