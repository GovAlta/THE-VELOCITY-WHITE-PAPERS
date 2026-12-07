'use strict';
// Rasterizes pages of a built corpus PDF to PNGs so layout and page breaks can be
// inspected consistently. Needs the dev dependency `pdf-to-png-converter`.
//
// Usage:
//   node scripts/preview-pages.js en 1-12 40 200-210     # specific pages/ranges
//   node scripts/preview-pages.js fr --every=15          # every 15th page
//   node scripts/preview-pages.js en --all               # every page (slow)
// Output: output/preview/<locale>-NNN.png

const fs = require('fs');
const path = require('path');
const { OUT_DIR } = require('./lib/config');

function parseRanges(args) {
  const pages = new Set();
  for (const a of args) {
    const m = /^(\d+)-(\d+)$/.exec(a);
    if (m) { for (let i = +m[1]; i <= +m[2]; i++) pages.add(i); }
    else if (/^\d+$/.test(a)) pages.add(+a);
  }
  return [...pages].sort((x, y) => x - y);
}

async function main() {
  const argv = process.argv.slice(2);
  const locale = (argv[0] && !argv[0].startsWith('--')) ? argv[0] : 'en';
  const rest = argv.filter((a) => a !== locale);
  const pdfPath = path.join(OUT_DIR, `velocity-whitepapers.${locale}.pdf`);
  if (!fs.existsSync(pdfPath)) { console.error(`No PDF at ${pdfPath} — run npm run build first.`); process.exit(1); }

  let pdfToPng;
  try { ({ pdfToPng } = require('pdf-to-png-converter')); }
  catch (e) { console.error('Missing dev dependency. Run:  npm i -D pdf-to-png-converter'); process.exit(1); }

  const { PDFDocument } = require('pdf-lib');
  const buf = fs.readFileSync(pdfPath);
  const total = (await PDFDocument.load(buf, { updateMetadata: false })).getPageCount();

  let pages;
  const every = (rest.find((a) => a.startsWith('--every=')) || '').split('=')[1];
  if (rest.includes('--all')) pages = Array.from({ length: total }, (_, i) => i + 1);
  else if (every) { pages = []; for (let i = 1; i <= total; i += +every) pages.push(i); }
  else pages = parseRanges(rest);
  if (!pages.length) pages = [1, 2, 3];

  const outFolder = path.join(OUT_DIR, 'preview');
  fs.mkdirSync(outFolder, { recursive: true });
  // pdf-to-png-converter refuses to overwrite; clear prior PNGs for this locale.
  for (const f of fs.readdirSync(outFolder)) if (f.startsWith(`${locale}-`)) fs.unlinkSync(path.join(outFolder, f));

  console.log(`Rendering ${pages.length} page(s) of ${path.basename(pdfPath)} (of ${total}) -> ${path.relative(process.cwd(), outFolder)}`);
  await pdfToPng(pdfPath, {
    outputFolder: outFolder,
    outputFileMaskFunc: (p) => `${locale}-${String(p).padStart(3, '0')}.png`,
    pagesToProcess: pages,
    viewportScale: Number(process.env.PREVIEW_SCALE) || 1.4,
  });
  console.log('Done.');
}

main().catch((e) => { console.error(e.message || e); process.exit(1); });
