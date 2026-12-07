#!/usr/bin/env node
/* draw-team-fanout.mjs — one person, N teams, each an orchestrator plus agents,
   drawn by code so the counts are exact (an image model does not count).

   Usage:
     node scripts/draw-team-fanout.mjs --out public/images/<id>/en/<slot>.jpg \
       [--teams 6] [--agents 11] [--top "ONE MAXIMALIST"] [--note "..."] */

import sharp from 'sharp';
import { writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const SITE = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf('--' + k); return i === -1 ? d : args[i + 1]; };
const out = opt('out'); const T = Number(opt('teams', 6)), A = Number(opt('agents', 11));
const top = opt('top', 'ONE PERSON'), note = opt('note', '');
if (!out) { console.error('Need --out'); process.exit(2); }

const W = 1600, H = 1000, CREAM = '#F7F4ED', NAVY = '#1A3A6E', RUST = '#C2491A', INK = '#0B0C0F';
const F = 'DejaVu Sans, Arial, sans-serif';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const bw = 210, gap = (W - 120 - T * bw) / (T - 1), by = 430, bh = 330, px = W / 2, py = 150;
let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="${CREAM}"/>`;
/* the person */
svg += `<circle cx="${px}" cy="${py - 34}" r="26" fill="${NAVY}"/><path d="M${px - 48} ${py + 62} q0 -62 48 -62 q48 0 48 62 z" fill="${NAVY}"/>`;
svg += `<text x="${px}" y="${py + 104}" text-anchor="middle" font-family="${F}" font-size="26" letter-spacing="4" fill="${NAVY}">${esc(top)}</text>`;
for (let t = 0; t < T; t++) {
  const x = 60 + t * (bw + gap), cx = x + bw / 2;
  svg += `<path d="M${px} ${py + 122} C ${px} ${by - 90}, ${cx} ${by - 120}, ${cx} ${by - 6}" stroke="${RUST}" stroke-width="2.5" fill="none"/>`;
  svg += `<rect x="${x}" y="${by}" width="${bw}" height="${bh}" fill="none" stroke="${NAVY}" stroke-width="2.5" rx="4"/>`;
  svg += `<circle cx="${cx}" cy="${by + 52}" r="20" fill="${RUST}"/>`;
  svg += `<text x="${cx}" y="${by + 100}" text-anchor="middle" font-family="${F}" font-size="15" letter-spacing="2.5" fill="${INK}" opacity="0.75">ORCHESTRATOR</text>`;
  const cols = 4, rows = Math.ceil(A / cols);
  for (let a = 0; a < A; a++) {
    const r = Math.floor(a / cols), inRow = (r === rows - 1) ? (A - cols * (rows - 1)) : cols, c = a % cols;
    const rowW = (inRow - 1) * 44;
    svg += `<circle cx="${cx - rowW / 2 + c * 44}" cy="${by + 150 + r * 46}" r="13" fill="${NAVY}"/>`;
  }
  svg += `<text x="${cx}" y="${by + bh + 38}" text-anchor="middle" font-family="${F}" font-size="18" letter-spacing="3" fill="${NAVY}">TEAM ${t + 1}</text>`;
  svg += `<text x="${cx}" y="${by + bh - 18}" text-anchor="middle" font-family="${F}" font-size="15" letter-spacing="2.5" fill="${INK}" opacity="0.75">${A} AGENTS</text>`;
}
svg += `<text x="${W / 2}" y="${H - 96}" text-anchor="middle" font-family="${F}" font-size="30" letter-spacing="4" fill="${NAVY}">${T * (A + 1)} AGENTS · ${T} RELATIONSHIPS</text>`;
if (note) svg += `<text x="${W / 2}" y="${H - 48}" text-anchor="middle" font-family="${F}" font-size="19" letter-spacing="3" fill="${INK}" opacity="0.6">${esc(note)}</text>`;
svg += '</svg>';
const outPath = resolve(SITE, out); mkdirSync(dirname(outPath), { recursive: true });
const jpg = await sharp(Buffer.from(svg)).jpeg({ quality: 88, progressive: true, mozjpeg: true }).toBuffer();
writeFileSync(outPath, jpg);
const m = /public\/images\/([^/]+)\/([a-z]{2})\/([^/]+)\.jpg$/.exec(out) || [];
writeFileSync(outPath.replace(/\.jpg$/, '.meta.json'), JSON.stringify({
  paper_id: m[1] || null, locale: m[2] || 'en', slot: m[3] || null, external: true,
  source: 'Drawn by code: scripts/draw-team-fanout.mjs (no image model)',
  teams: T, agents_per_team: A, orchestrators: T, total_agents: T * (A + 1),
  generated_at: new Date().toISOString(), bytes_jpg: jpg.length,
  provenance_note: 'The counts are exact: ' + T + ' teams, each with one orchestrator and ' + A + ' agents. Drawn by code because an image model does not count reliably.',
}, null, 2) + '\n');
console.log('wrote ' + out + ': ' + T + ' teams x (1 + ' + A + ') = ' + T * (A + 1) + ' agents');
