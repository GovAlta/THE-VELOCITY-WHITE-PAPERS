#!/usr/bin/env node
/* draw-life.mjs — patterns of Conway's Game of Life, computed and drawn by code (an image model does not
   place cells reliably). Four small panels (an inert pattern, a repeating pattern, a traveler, a pattern that
   dies out) and one wide panel: the Gosper glider gun after N generations, with the travelers it has sent out.
   Usage: node scripts/draw-life.mjs --out public/images/<id>/en/<slot>.jpg [--gens 120] */
import sharp from 'sharp';
import { writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
const SITE = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i === -1 ? d : process.argv[i + 1]; };
const out = arg('out'); const GENS = Number(arg('gens', 120)); if (!out) { console.error('Need --out'); process.exit(2); }
const CREAM = '#F7F4ED', NAVY = '#1A3A6E', RUST = '#C2491A', INK = '#0B0C0F', F = 'DejaVu Sans, Arial, sans-serif';
const rle = (s) => { const cells = []; let x = 0, y = 0, n = ''; for (const c of s) { if (/\d/.test(c)) n += c; else { const k = Number(n || 1); n = ''; if (c === 'b') x += k; else if (c === 'o') { for (let i = 0; i < k; i++) cells.push([x + i, y]); x += k; } else if (c === '$') { y += k; x = 0; } } } return cells; };
const step = (live, w, h) => { const cnt = new Map(); for (const key of live) { const [x, y] = key.split(',').map(Number); for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) if (dx || dy) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue; const k2 = nx + ',' + ny; cnt.set(k2, (cnt.get(k2) || 0) + 1); } } const next = new Set(); for (const [k2, c] of cnt) if (c === 3 || (c === 2 && live.has(k2))) next.add(k2); return next; };
const grid = (ox, oy, w, h, s, live, colour) => { let g = `<rect x="${ox}" y="${oy}" width="${w * s}" height="${h * s}" fill="#FFFFFF" stroke="${NAVY}" stroke-opacity="0.5" stroke-width="1.5"/>`;
  for (let i = 1; i < w; i++) g += `<line x1="${ox + i * s}" y1="${oy}" x2="${ox + i * s}" y2="${oy + h * s}" stroke="${NAVY}" stroke-opacity="0.10"/>`;
  for (let j = 1; j < h; j++) g += `<line x1="${ox}" y1="${oy + j * s}" x2="${ox + w * s}" y2="${oy + j * s}" stroke="${NAVY}" stroke-opacity="0.10"/>`;
  for (const key of live) { const [x, y] = key.split(',').map(Number); g += `<rect x="${ox + x * s + 1}" y="${oy + y * s + 1}" width="${s - 2}" height="${s - 2}" rx="2" fill="${colour(x, y)}"/>`; } return g; };
const W = 1600, H = 1010; let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="${CREAM}"/>`;
const small = [
  ['AN INERT PATTERN', 'the block never changes', [[3, 3], [4, 3], [3, 4], [4, 4]]],
  ['A REPEATING PATTERN', 'the blinker flips every step', [[3, 2], [3, 3], [3, 4]]],
  ['A TRAVELER', 'the glider crosses the grid', [[3, 2], [4, 3], [2, 4], [3, 4], [4, 4]]],
  ['A PATTERN THAT DIES', 'gone after two steps', [[2, 2], [3, 3], [4, 4]]] ];
small.forEach(([title, sub, cells], i) => { const s = 38, w = 8, h = 8, ox = 70 + i * 375, oy = 90;
  svg += `<text x="${ox}" y="${oy - 38}" font-family="${F}" font-size="20" letter-spacing="3" fill="${NAVY}">${title}</text><text x="${ox}" y="${oy - 12}" font-family="${F}" font-size="17" fill="${INK}" opacity="0.75">${sub}</text>`;
  svg += grid(ox, oy, w, h, s, new Set(cells.map(([x, y]) => x + ',' + y)), () => NAVY); });
const gw = 72, gh = 26, gs = 20, gox = (W - gw * gs) / 2, goy = 470;
const gun = rle('24bo11b$22bobo11b$12b2o6b2o12b2o$11bo3bo4b2o12b2o$2o8bo5bo3b2o14b$2o8bo3bob2o4bobo11b$10bo5bo7bo11b$11bo3bo20b$12b2o!');
let live = new Set(gun.map(([x, y]) => (x + 2) + ',' + (y + 2))); const big = (w, h) => { let l = live; for (let g = 0; g < GENS; g++) l = step(l, w, h + 40); return l; };
const end = new Set([...big(gw + 40, gh)].filter((k) => { const [x, y] = k.split(',').map(Number); return x < gw && y < gh; }));
svg += `<text x="${gox}" y="${goy - 38}" font-family="${F}" font-size="20" letter-spacing="3" fill="${RUST}">A GUN</text><text x="${gox}" y="${goy - 12}" font-family="${F}" font-size="17" fill="${INK}" opacity="0.75">a structure that runs like an engine: it sends out a new traveler every 30 steps, indefinitely (shown after ${GENS} steps)</text>`;
svg += grid(gox, goy, gw, gh, gs, end, (x, y) => (y <= 11 && x <= 38 ? RUST : NAVY));
svg += '</svg>';
const outPath = resolve(SITE, out); mkdirSync(dirname(outPath), { recursive: true });
const jpg = await sharp(Buffer.from(svg)).jpeg({ quality: 90, progressive: true, mozjpeg: true }).toBuffer(); writeFileSync(outPath, jpg);
const m = /public\/images\/([^/]+)\/([a-z]{2})\/([^/]+)\.jpg$/.exec(out) || [];
writeFileSync(outPath.replace(/\.jpg$/, '.meta.json'), JSON.stringify({ paper_id: m[1] || null, locale: m[2] || 'en', slot: m[3] || null, external: true, source: 'Drawn by code: scripts/draw-life.mjs (no image model)', generations: GENS, generated_at: new Date().toISOString(), bytes_jpg: jpg.length, provenance_note: 'Patterns of Conway\'s Game of Life. The script applies the rules of the game and draws the cells, so every cell is where the rules put it.' }, null, 2) + '\n');
console.log('wrote ' + out, 'live cells', end.size);
