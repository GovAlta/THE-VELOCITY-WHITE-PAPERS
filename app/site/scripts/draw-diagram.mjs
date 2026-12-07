#!/usr/bin/env node
/* draw-diagram.mjs — a box-and-arrow diagram drawn by code from a JSON spec, in
   the palette of the other code-drawn figures. An image model does not letter
   or connect a technical diagram reliably, so the diagram is drawn to the spec.

   Usage: node scripts/draw-diagram.mjs <spec.json>
   Spec: { out, width?, height, title?, note?,
           lanes:  [{ x, y, w, h, label }],
           nodes:  [{ id, x, y, w, h, title, lines?: [..], tone?: 'navy'|'rust'|'plain' }],
           arrows: [{ from, to, label?, fromSide?, toSide?, dashed?, labelDx?, labelDy? }] }
   Sides are 'l' | 'r' | 't' | 'b'; the default is chosen from the node positions. */
import sharp from 'sharp';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
const SITE = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const spec = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const W = spec.width || 1600, H = spec.height, CREAM = '#F7F4ED', NAVY = '#1A3A6E', RUST = '#C2491A', INK = '#0B0C0F', F = 'DejaVu Sans, Arial, sans-serif';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const byId = Object.fromEntries(spec.nodes.map((n) => [n.id, n]));
const anchor = (n, side) => side === 'l' ? [n.x, n.y + n.h / 2] : side === 'r' ? [n.x + n.w, n.y + n.h / 2] : side === 't' ? [n.x + n.w / 2, n.y] : [n.x + n.w / 2, n.y + n.h];
let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs>` +
  `<marker id="a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="9" markerHeight="9" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="${INK}"/></marker>` +
  `<marker id="ar" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="9" markerHeight="9" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="${RUST}"/></marker></defs>` +
  `<rect width="${W}" height="${H}" fill="${CREAM}"/>`;
if (spec.title) svg += `<text x="${W / 2}" y="52" text-anchor="middle" font-family="${F}" font-size="26" letter-spacing="4" fill="${NAVY}">${esc(spec.title)}</text>`;
for (const l of spec.lanes || []) {
  svg += `<rect x="${l.x}" y="${l.y}" width="${l.w}" height="${l.h}" rx="14" fill="${NAVY}" fill-opacity="0.045" stroke="${NAVY}" stroke-opacity="0.45" stroke-width="1.5" stroke-dasharray="7 6"/>`;
  const lk = Math.min(1, (l.w - 44) / (String(l.label || '').length * 16.2 || 1));
  svg += `<text x="${l.x + 22}" y="${l.y + 36}" font-family="${F}" font-size="${(20 * lk).toFixed(1)}" letter-spacing="${(3.5 * lk).toFixed(2)}" fill="${NAVY}">${esc(l.label)}</text>`;
}
for (const a of spec.arrows || []) {
  const s = byId[a.from], t = byId[a.to]; if (!s || !t) throw new Error('arrow: unknown node ' + a.from + ' / ' + a.to);
  const dx = (t.x + t.w / 2) - (s.x + s.w / 2), dy = (t.y + t.h / 2) - (s.y + s.h / 2);
  const fs_ = a.fromSide || (Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'r' : 'l') : (dy > 0 ? 'b' : 't'));
  const ts = a.toSide || (Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'l' : 'r') : (dy > 0 ? 't' : 'b'));
  let [x1, y1] = anchor(s, fs_), [x2, y2] = anchor(t, ts);
  if (a.shift) { if (fs_ === 'l' || fs_ === 'r') { y1 += a.shift; y2 += a.shift; } else { x1 += a.shift; x2 += a.shift; } }
  const col = a.tone === 'rust' ? RUST : INK;
  const horiz = (fs_ === 'l' || fs_ === 'r') && (ts === 'l' || ts === 'r'), vert = (fs_ === 't' || fs_ === 'b') && (ts === 't' || ts === 'b');
  // Right-angle connector. The line stops short of the box and a small head, drawn as its own
  // triangle on the last straight segment, puts its tip exactly on the box edge.
  const HL = 13, HW = 5.5;
  const dir = ts === 't' ? [0, 1] : ts === 'b' ? [0, -1] : ts === 'l' ? [1, 0] : [-1, 0];
  const ex = x2 - dir[0] * HL, ey = y2 - dir[1] * HL;
  let pts;
  if (vert) { const ym = a.mid ?? (y1 + y2) / 2; pts = x1 === x2 ? [[x1, y1], [ex, ey]] : [[x1, y1], [x1, ym], [x2, ym], [ex, ey]]; }
  else if (horiz) { const xm = a.mid ?? (x1 + x2) / 2; pts = y1 === y2 ? [[x1, y1], [ex, ey]] : [[x1, y1], [xm, y1], [xm, y2], [ex, ey]]; }
  else if (fs_ === 't' || fs_ === 'b') pts = [[x1, y1], [x1, y2], [ex, ey]];
  else pts = [[x1, y1], [x2, y1], [ex, ey]];
  svg += `<polyline points="${pts.map((q) => q.join(',')).join(' ')}" fill="none" stroke="${col}" stroke-width="2" stroke-linejoin="round" ${a.dashed ? 'stroke-dasharray="8 6"' : ''}/>`;
  svg += `<polygon points="${x2},${y2} ${ex - dir[1] * HW},${ey + dir[0] * HW} ${ex + dir[1] * HW},${ey - dir[0] * HW}" fill="${col}"/>`;
  if (a.label) {
    const lx = (x1 + x2) / 2 + (a.labelDx || 0), ly = (y1 + y2) / 2 + (a.labelDy ?? -10), lines = String(a.label).split('\n');
    const w = Math.max(...lines.map((s2) => s2.length)) * 9.6 + 18, h = lines.length * 22 + 8;
    svg += `<rect x="${lx - w / 2}" y="${ly - 20}" width="${w}" height="${h}" rx="5" fill="${CREAM}" fill-opacity="0.94"/>`;
    lines.forEach((s2, i) => { svg += `<text x="${lx}" y="${ly + i * 22}" text-anchor="middle" font-family="${F}" font-size="17" fill="${col}">${esc(s2)}</text>`; });
  }
}
for (const n of spec.nodes) {
  const fill = n.tone === 'navy' ? NAVY : n.tone === 'rust' ? RUST : '#FFFFFF', fg = n.tone === 'navy' || n.tone === 'rust' ? '#FFFFFF' : INK, lines = n.lines || [];
  svg += `<rect x="${n.x}" y="${n.y}" width="${n.w}" height="${n.h}" rx="10" fill="${fill}" stroke="${n.tone === 'rust' ? RUST : NAVY}" stroke-width="2"/>`;
  const top = n.y + n.h / 2 - (lines.length * 24) / 2 + 8;
  /* Text that is wider than its box (a translation, often) is set smaller to fit. */
  const tk = Math.min(1, (n.w - 24) / (String(n.title || '').length * 13.4)), lk = Math.min(1, (n.w - 24) / (Math.max(1, ...lines.map((s2) => s2.length)) * 9.9));
  svg += `<text x="${n.x + n.w / 2}" y="${top}" text-anchor="middle" font-family="${F}" font-size="${(22 * tk).toFixed(1)}" font-weight="700" fill="${fg}">${esc(n.title)}</text>`;
  lines.forEach((s2, i) => { svg += `<text x="${n.x + n.w / 2}" y="${top + 28 + i * 24}" text-anchor="middle" font-family="${F}" font-size="${(17.5 * lk).toFixed(1)}" fill="${fg}" fill-opacity="0.9">${esc(s2)}</text>`; });
}
if (spec.note) { const nk = Math.min(1, (W - 100) / (spec.note.length * 14.2)); svg += `<text x="${W / 2}" y="${H - 30}" text-anchor="middle" font-family="${F}" font-size="${(18 * nk).toFixed(1)}" letter-spacing="${(2.5 * nk).toFixed(2)}" fill="${INK}" opacity="0.62">${esc(spec.note)}</text>`; }
svg += '</svg>';
const outPath = resolve(SITE, spec.out); mkdirSync(dirname(outPath), { recursive: true });
const jpg = await sharp(Buffer.from(svg)).jpeg({ quality: 90, progressive: true, mozjpeg: true }).toBuffer();
writeFileSync(outPath, jpg);
const m = /public\/images\/([^/]+)\/([a-z]{2})\/([^/]+)\.jpg$/.exec(spec.out) || [];
writeFileSync(outPath.replace(/\.jpg$/, '.meta.json'), JSON.stringify({ paper_id: m[1] || null, locale: m[2] || 'en', slot: m[3] || null, external: true,
  source: 'Drawn by code: scripts/draw-diagram.mjs (no image model)', spec, generated_at: new Date().toISOString(), bytes_jpg: jpg.length,
  provenance_note: 'A box-and-arrow diagram drawn by code from a written spec. Drawn by code because an image model does not letter or connect a technical diagram reliably.' }, null, 2) + '\n');
console.log('wrote ' + spec.out);
