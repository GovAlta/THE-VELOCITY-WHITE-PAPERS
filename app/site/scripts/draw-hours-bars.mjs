#!/usr/bin/env node
/* draw-hours-bars.mjs — horizontal bars drawn to scale by code (an image model
   does not draw proportions reliably). Each bar's length is its value as a
   share of the largest value.

   Usage:
     node scripts/draw-hours-bars.mjs --out public/images/<id>/en/<slot>.jpg \
       --bar "THE YEAR|8,760 hours|8760" --bar "WORKING HOURS|1,595 hours · 18%|1595" ... [--accent 4] [--note "..."]
   A bar is "label|value text|number". --accent N colours the Nth bar rust. */
import sharp from 'sharp';
import { writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
const SITE = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const one = (k, d) => { const i = args.indexOf('--' + k); return i === -1 ? d : args[i + 1]; };
const bars = args.map((a, i) => (a === '--bar' ? args[i + 1] : null)).filter(Boolean).map((b) => { const [label, text, n] = b.split('|'); return { label, text, n: Number(n) }; });
const out = one('out'); const accent = Number(one('accent', 0)); const note = one('note', '');
if (!out || !bars.length) { console.error('Need --out and --bar'); process.exit(2); }
const W = 1600, CREAM = '#F7F4ED', NAVY = '#1A3A6E', RUST = '#C2491A', INK = '#0B0C0F', F = 'DejaVu Sans, Arial, sans-serif';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const max = Math.max(...bars.map((b) => b.n)), X = 90, FULL = W - 2 * X, ROW = 150, TOP = 70, H = TOP + bars.length * ROW + (note ? 90 : 40);
let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="${CREAM}"/>`;
bars.forEach((b, i) => {
  const y = TOP + i * ROW, w = Math.max(3, FULL * b.n / max), col = (i + 1 === accent) ? RUST : NAVY;
  /* A long label (a translation, often) is set smaller so it clears the value on its right. */
  const lw = b.label.length * 18.5, tw = b.text.length * 15.5, k = Math.min(1, (FULL - 40) / (lw + tw));
  svg += `<text x="${X}" y="${y + 26}" font-family="${F}" font-size="${(24 * k).toFixed(1)}" letter-spacing="${(3.5 * k).toFixed(2)}" fill="${col}">${esc(b.label)}</text>`;
  svg += `<text x="${W - X}" y="${y + 26}" text-anchor="end" font-family="${F}" font-size="${(24 * k).toFixed(1)}" letter-spacing="1" fill="${INK}" opacity="0.8">${esc(b.text)}</text>`;
  svg += `<rect x="${X}" y="${y + 44}" width="${FULL}" height="46" fill="none" stroke="${NAVY}" stroke-width="1.2" opacity="0.35"/>`;
  svg += `<rect x="${X}" y="${y + 44}" width="${w}" height="46" fill="${col}"/>`;
});
if (note) { const nk = Math.min(1, (W - 120) / (note.length * 15.2)); svg += `<text x="${W / 2}" y="${H - 36}" text-anchor="middle" font-family="${F}" font-size="${(19 * nk).toFixed(1)}" letter-spacing="${(3 * nk).toFixed(2)}" fill="${INK}" opacity="0.6">${esc(note)}</text>`; }
svg += '</svg>';
const outPath = resolve(SITE, out); mkdirSync(dirname(outPath), { recursive: true });
const jpg = await sharp(Buffer.from(svg)).jpeg({ quality: 88, progressive: true, mozjpeg: true }).toBuffer();
writeFileSync(outPath, jpg);
const m = /public\/images\/([^/]+)\/([a-z]{2})\/([^/]+)\.jpg$/.exec(out) || [];
writeFileSync(outPath.replace(/\.jpg$/, '.meta.json'), JSON.stringify({ paper_id: m[1] || null, locale: m[2] || 'en', slot: m[3] || null, external: true,
  source: 'Drawn by code: scripts/draw-hours-bars.mjs (no image model)', bars: bars.map((b) => ({ label: b.label, text: b.text, value: b.n })), accent, note,
  generated_at: new Date().toISOString(), bytes_jpg: jpg.length, provenance_note: 'Every bar is drawn to scale against the largest value. Drawn by code because an image model does not draw proportions reliably.' }, null, 2) + '\n');
console.log('wrote ' + out);
