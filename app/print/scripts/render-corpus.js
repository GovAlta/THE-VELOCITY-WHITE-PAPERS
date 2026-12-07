'use strict';
// Renders the Velocity White Papers corpus to PDF, one file per locale.
// Usage: node scripts/render-corpus.js [--locale=en|fr] [--profile=digital|press] [--html-only]
//   no --locale  -> renders every locale in site.json
//   --profile=press -> oversized sheet with bleed + crop marks for perfect binding
//                      (writes …<locale>.press.pdf; the digital PDF is untouched)

const fs = require('fs');
const path = require('path');
const { OUT_DIR, DATA, readJson, fileUrl } = require('./lib/config');
const { loadCorpus } = require('./lib/corpus');
const { buildCorpusHtml } = require('./lib/corpus-html');
const { getProfile } = require('./lib/print-profile');

// Edition label for the cover/credits (e.g. "June 2026"). Override with EDITION.
function editionLabel() {
  if (process.env.EDITION) return process.env.EDITION;
  const months = ['January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'];
  const d = new Date();
  return `${months[d.getMonth()]} ${d.getFullYear()}`;
}

// A writable path; if `preferred` is locked (open in a viewer) fall back to -1, -2 …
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

// Finalize a print PDF: (1) force every page's MediaBox to the profile's EXACT size
// in PDF points — Chromium's page.pdf is off by ~0.12pt on width, which strict print
// validators (Blurb) reject; (2) pad one blank leaf if the count is odd (perfect
// binding needs an even leaf count).
async function finalizePrintPdf(pdfPath, profile) {
  const { PDFDocument } = require('pdf-lib');
  const doc = await PDFDocument.load(fs.readFileSync(pdfPath));
  const [mw, mh] = profile.mediaSize.split(/\s+/).map(parseLen); // px
  const tw = mw * 72 / 96, th = mh * 72 / 96;                    // exact target points
  let n = doc.getPageCount();
  let padded = false;
  if (profile.evenPages && n % 2 === 1) {
    const [leaf] = await doc.copyPages(doc, [n - 1]);
    doc.addPage(leaf); n++; padded = true;
  }
  doc.getPages().forEach((p) => p.setSize(tw, th));
  fs.writeFileSync(pdfPath, await doc.save());
  return { pages: n, padded, w: tw / 72, h: th / 72 };
}

// Resolve a CSS length (in/mm/pt/px) to pixels at 96dpi.
function parseLen(s) {
  const m = /([\d.]+)\s*(in|mm|pt|px)?/.exec(String(s));
  if (!m) return 0;
  const v = parseFloat(m[1]);
  return m[2] === 'mm' ? v * 96 / 25.4 : m[2] === 'pt' ? v * 96 / 72 : m[2] === 'in' ? v * 96 : v;
}

// The flowing content box (px) of a profile: page size minus its margins. Used to
// measure layout at the true print width and to know the per-page content height.
function contentBox(profile) {
  const [mw, mh] = profile.mediaSize.split(/\s+/).map(parseLen);
  const m = profile.pageMargin.split(/\s+/).map(parseLen);   // T R B L
  const T = m[0], R = m[1] != null ? m[1] : T, B = m[2] != null ? m[2] : T, L = m[3] != null ? m[3] : R;
  return { W: mw - L - R, H: mh - T - B };
}

// Density pass: simulate pagination per paper body and, when an image figure would
// bump to the next page leaving a gap, shrink its image just enough (down to FLOOR)
// to pop it onto the prior page. The figure stays break-inside:avoid, so the image
// and its title/caption never split regardless of the chosen scale. Returns count.
function densifyFigures(page, H) {
  const FLOOR = Number(process.env.DENSIFY_FLOOR) || 0.85;  // max ~15% reduction
  return page.evaluate((H, FLOOR) => {
    const PAD = 6;
    const fullH = (el) => {
      const r = el.getBoundingClientRect(); const cs = getComputedStyle(el);
      return r.height + (parseFloat(cs.marginTop) || 0) + (parseFloat(cs.marginBottom) || 0);
    };
    const keepSel = '.fig-img,.keystat,.pullquote,.embed,.related,.tag-row,.section-head';
    let applied = 0;
    document.querySelectorAll('.paper-body').forEach((body) => {
      let cursor = 0;
      for (const block of body.children) {
        if (block.classList && block.classList.contains('rt')) continue;
        const h = fullH(block);
        if (block.classList && block.classList.contains('fig-img')) {
          if (cursor + h > H) {                       // would bump to next page
            const avail = H - cursor;
            const img = block.querySelector('img');
            if (img) {
              const ih = img.getBoundingClientRect().height;
              const nonImg = h - ih;                  // header + caption + margins
              const neededIh = avail - PAD - nonImg;
              const f = neededIh / ih;
              if (f >= FLOOR && f < 0.995 && neededIh > 0) {
                const contW = block.getBoundingClientRect().width;
                const curW = img.getBoundingClientRect().width;
                img.style.width = ((curW * f / contW) * 100).toFixed(2) + '%';
                img.style.maxHeight = 'none';
                applied++;
                cursor += nonImg + ih * f;            // now fits on this page
                continue;
              }
            }
            cursor = h;                               // bumped to a fresh page
          } else {
            cursor += h;
          }
        } else if (block.matches && block.matches(keepSel)) {
          cursor = (cursor + h > H) ? h : cursor + h; // unbreakable block
        } else {
          cursor += h;                                // breakable block (text/table/steps)
          if (cursor > H) cursor = cursor % H;
        }
      }
    });
    return applied;
  }, H, FLOOR);
}

async function renderLocale(browser, locale, edition, htmlOnly, profile) {
  const corpus = loadCorpus(locale);
  const html = buildCorpusHtml(corpus, { edition, profile });
  const htmlPath = path.join(OUT_DIR, `_corpus.${locale}${profile.suffix}.html`);
  fs.writeFileSync(htmlPath, html);
  console.log(`  [${locale}] ${corpus.papers.length} papers (${profile.name}), HTML -> ${path.relative(process.cwd(), htmlPath)}`);
  if (htmlOnly) return;

  const page = await browser.newPage();
  try {
    // Measure at the true print content width so on-screen layout matches the PDF.
    const { W, H } = contentBox(profile);
    await page.setViewport({ width: Math.round(W), height: 1400, deviceScaleFactor: 1 });
    await page.goto(fileUrl(htmlPath), { waitUntil: 'load', timeout: 120000 });
    try { await page.evaluate(() => (document.fonts ? document.fonts.ready : Promise.resolve())); } catch (e) {}
    await new Promise((r) => setTimeout(r, 800));
    if (process.env.DENSIFY !== '0') {
      try {
        const n = await densifyFigures(page, H);
        if (n) { console.log(`  [${locale}] densified ${n} image figure(s)`); await new Promise((r) => setTimeout(r, 200)); }
      } catch (e) { console.warn('  (note) density pass skipped:', e.message); }
    }
    const target = writablePath(path.join(OUT_DIR, `velocity-whitepapers.${locale}${profile.suffix}.pdf`));
    await page.pdf({
      path: target,
      printBackground: true,
      preferCSSPageSize: true,
      displayHeaderFooter: false,
      timeout: 180000,
    });
    if (profile.evenPages) {
      try {
        const r = await finalizePrintPdf(target, profile);
        console.log(`  [${locale}] finalized -> ${r.pages} pages @ ${r.w.toFixed(3)}×${r.h.toFixed(3)}in${r.padded ? ' (padded blank for even count)' : ''}`);
      } catch (e) { console.warn('  (note) finalize skipped:', e.message); }
    }
    const kb = Math.round(fs.statSync(target).size / 1024);
    console.log(`  [${locale}] PDF  -> ${path.relative(process.cwd(), target)} (${kb} KB)`);
  } finally {
    await page.close();
  }
}

async function main() {
  const args = process.argv.slice(2);
  const localeArg = (args.find((a) => a.startsWith('--locale=')) || '').split('=')[1] || '';
  const profileArg = (args.find((a) => a.startsWith('--profile=')) || '').split('=')[1] || 'digital';
  const htmlOnly = args.includes('--html-only');
  const edition = editionLabel();
  const profile = getProfile(profileArg);

  if (!fs.existsSync(OUT_DIR)) fs.mkdirSync(OUT_DIR, { recursive: true });
  const locales = localesToRender(localeArg);
  console.log(`Rendering corpus for: ${locales.join(', ')} (edition: ${edition}, profile: ${profile.name})`);

  let browser = null;
  if (!htmlOnly) {
    const puppeteer = require('puppeteer');
    browser = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox', '--allow-file-access-from-files'] });
  }
  try {
    for (const l of locales) await renderLocale(browser, l, edition, htmlOnly, profile);
  } finally {
    if (browser) await browser.close();
  }
  console.log('Done.');
}

main().catch((e) => { console.error('Render failed:', e); process.exit(1); });
