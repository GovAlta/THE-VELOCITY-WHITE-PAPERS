#!/usr/bin/env node
/* draw-dot-ratio.mjs — draw a "share of a population" dot figure with exact counts.

   An image model cannot be trusted to count, so a figure whose whole point is a
   ratio is drawn by code. Each panel is a grid of exactly 1,000 dots (25 x 40);
   the rust dots are counted, not estimated. House palette from image-style.json.

   Usage:
     node scripts/draw-dot-ratio.mjs --out public/images/<id>/en/<slot>.jpg \
       --panel "TODAY 0.1%|30 PEOPLE|1" --panel "GOAL 1%|300 PEOPLE|10" --panel "VISION 10%|3,000 PEOPLE|100" \
       [--note "EACH DOT IS 30 PUBLIC SERVANTS"]
   A panel is "label|sublabel|rust dots out of 1,000". Writes the JPG and a
   sidecar that records it was drawn by code. */

import sharp from 'sharp';
import { writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const SITE = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const one = (k) => { const i = args.indexOf('--' + k); return i === -1 ? null : args[i + 1]; };
const panels = args.map((a, i) => (a === '--panel' ? args[i + 1] : null)).filter(Boolean)
  .map((p) => { const [label, sub, n] = p.split('|'); return { label, sub, n: Number(n) }; });
const out = one('out'); const note = one('note') || '';
if (!out || !panels.length || panels.some((p) => !Number.isInteger(p.n) || p.n < 0 || p.n > 1000)) {
  console.error('Need --out and one or more --panel "label|sublabel|count 0..1000".'); process.exit(2);
}

const COLS = 25, ROWS = 40, STEP = 15, R = 4.2, PAD = 22;
const CREAM = '#F7F4ED', NAVY = '#1A3A6E', RUST = '#C2491A', INK = '#0B0C0F';
const pw = COLS * STEP + PAD * 2 - STEP + 2 * R, ph = ROWS * STEP + PAD * 2 - STEP + 2 * R;
const GAP = 110, W = 1600, H = 1000;
const total = panels.length * pw + (panels.length - 1) * GAP, x0 = (W - total) / 2, y0 = 70;
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

/* Rust dots fill from the bottom row upward, left to right, as one block:
   up to 10 sit centred in the bottom rows; larger counts fill whole rows. */
function rustSet(n) {
  const set = new Set();
  const width = n >= COLS ? COLS : Math.min(n, Math.ceil(Math.sqrt(n * 2.5)) || 1);
  const start = Math.floor((COLS - width) / 2);
  let left = n, row = ROWS - 1;
  while (left > 0) { for (let c = 0; c < width && left > 0; c++, left--) set.add(row * COLS + start + c); row--; }
  return set;
}

let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="${CREAM}"/>`;
panels.forEach((p, i) => {
  const px = x0 + i * (pw + GAP), rust = rustSet(p.n);
  svg += `<rect x="${px}" y="${y0}" width="${pw}" height="${ph}" fill="none" stroke="${NAVY}" stroke-width="2.5"/>`;
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const on = rust.has(r * COLS + c);
    svg += `<circle cx="${px + PAD + R + c * STEP}" cy="${y0 + PAD + R + r * STEP}" r="${on ? R + 1.3 : R - 1.4}" fill="${on ? RUST : NAVY}"${on ? '' : ' opacity="0.55"'}/>`;
  }
  const cx = px + pw / 2;
  svg += `<text x="${cx}" y="${y0 + ph + 62}" text-anchor="middle" font-family="DejaVu Sans, Arial, sans-serif" font-size="38" letter-spacing="3" fill="${NAVY}">${esc(p.label)}</text>`;
  svg += `<text x="${cx}" y="${y0 + ph + 104}" text-anchor="middle" font-family="DejaVu Sans, Arial, sans-serif" font-size="22" letter-spacing="4" fill="${INK}" opacity="0.75">${esc(p.sub)}</text>`;
  if (i < panels.length - 1) {
    const ax = px + pw + 22, ay = y0 + ph / 2;
    svg += `<path d="M${ax} ${ay} h${GAP - 50}" stroke="${RUST}" stroke-width="3" fill="none"/><path d="M${ax + GAP - 62} ${ay - 10} l14 10 l-14 10" stroke="${RUST}" stroke-width="3" fill="none"/>`;
  }
});
if (note) svg += `<text x="${W / 2}" y="${H - 28}" text-anchor="middle" font-family="DejaVu Sans, Arial, sans-serif" font-size="19" letter-spacing="3" fill="${INK}" opacity="0.6">${esc(note)}</text>`;
svg += '</svg>';

const outPath = resolve(SITE, out);
mkdirSync(dirname(outPath), { recursive: true });
const jpg = await sharp(Buffer.from(svg)).jpeg({ quality: 88, progressive: true, mozjpeg: true }).toBuffer();
writeFileSync(outPath, jpg);
const m = /public\/images\/([^/]+)\/([a-z]{2})\/([^/]+)\.jpg$/.exec(out) || [];
writeFileSync(outPath.replace(/\.jpg$/, '.meta.json'), JSON.stringify({
  paper_id: m[1] || null, locale: m[2] || 'en', slot: m[3] || null, external: true,
  source: 'Drawn by code: scripts/draw-dot-ratio.mjs (no image model)',
  panels: panels.map((p) => ({ label: p.label, sublabel: p.sub, rust_dots: p.n, of: COLS * ROWS })),
  generated_at: new Date().toISOString(), bytes_jpg: jpg.length,
  provenance_note: 'Each panel is a grid of exactly ' + COLS * ROWS + ' dots and the rust dots are counted, so the ratios are exact. Drawn by code because an image model does not count reliably.',
}, null, 2) + '\n');
console.log('wrote ' + out + ' (' + (jpg.length / 1024 | 0) + ' KB): ' + panels.map((p) => p.n + '/' + COLS * ROWS).join(', '));
