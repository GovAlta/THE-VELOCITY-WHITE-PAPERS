#!/usr/bin/env node
/* sync-reading-time.mjs — set each paper's "Reading" minutes from its real narration length.
   Applies to papers whose narration is segmented (Volume Two). Idempotent. Usage: node scripts/sync-reading-time.mjs */
import { readdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
const SITE = resolve(dirname(fileURLToPath(import.meta.url)), '..'), dir = resolve(SITE, 'data/papers');
for (const f of readdirSync(dir).filter((x) => x.endsWith('.json'))) {
  const path = resolve(dir, f), p = JSON.parse(readFileSync(path, 'utf8'));
  if (p.volume !== 2 || !p.audio || !p.audio.segments || !p.audio.src) continue;
  const mp3 = resolve(SITE, p.audio.src); if (!existsSync(mp3)) continue;
  const r = spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', mp3], { encoding: 'utf8' });
  const d = Math.round(Number((r.stdout || '').trim())); if (!(d > 0)) continue;
  const min = Math.max(1, Math.round(d / 60));
  if (p.audio.duration_sec === d && p.reading_min === min) continue;
  console.log(p.id.padEnd(6), String(p.reading_min).padStart(3), '→', String(min).padStart(3), 'min  (' + Math.floor(d / 60) + ':' + String(d % 60).padStart(2, '0') + ')', p.title);
  p.audio.duration_sec = d; p.reading_min = min;
  const indent = /^\{\n  "/.test(readFileSync(path, 'utf8')) ? 2 : 1; writeFileSync(path, JSON.stringify(p, null, indent) + '\n');
}
