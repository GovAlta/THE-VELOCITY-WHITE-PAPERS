/* gen-cover-art.mjs — candidate art for the print-edition covers.

   Writes four storm-ship variants to scratch/cover-art/ for the author to
   choose from. Volume 1 used storm-portrait-1 (EN) and storm-portrait-2 (FR),
   copied to public/images/covers/<locale>/hero.jpg; their sidecars record the
   prompts below. After choosing, copy the pick into covers/, write its
   .meta.json, and run upscale-heroes.mjs --covers for the print upscale.

   Usage: node scripts/gen-cover-art.mjs */

import { generatePNG } from './lib/images.mjs';
import { loadEnv } from './lib/env.mjs';
import sharp from 'sharp';
import { writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

loadEnv();
const OUT_DIR = resolve(dirname(fileURLToPath(import.meta.url)), '../scratch/cover-art');
mkdirSync(OUT_DIR, { recursive: true });

const PALETTE = 'Editorial cover illustration for a white paper. Muted Alberta cream (#F7F4ED) base, deep navy (#1A3A6E) and rust (#C2491A) accents, archival print quality, no text, no logos.';
const SCENE = 'A dramatic, cinematic scene of a wooden ship driving forward and breaking through tall crashing waves on a storm-darkened sea, spray flying off the prow, heavy storm clouds gathering overhead and a charged sky. Even amid the turbulence, small carpenters on rope scaffolds along the hull are calmly replacing planks one at a time, weathered old timbers giving way to fresh new planks. A sense of disciplined renewal in the middle of a storm. Strong navy and rust contrast against the cream sky, dramatic raking light.';

const jobs = [
  { name: 'storm-portrait-1', size: '1024x1536', frame: 'Tall portrait composition suited to a letter-size page, heroic low angle looking up at the prow as it cuts through a towering wave.' },
  { name: 'storm-portrait-2', size: '1024x1536', frame: 'Tall portrait composition suited to a letter-size page, three-quarter view of the ship cresting a huge wave, vertical emphasis on the mast and storm sky above.' },
  { name: 'storm-landscape-1', size: '1536x1024', frame: 'Wide cinematic landscape composition, the ship cutting diagonally through breaking waves with the storm sweeping across the horizon.' },
  { name: 'storm-landscape-2', size: '1536x1024', frame: 'Wide cinematic landscape composition, dramatic side view of the hull mid-repair as it smashes through a wave, spray and dark clouds filling the frame.' },
];

for (const j of jobs) {
  const prompt = `${PALETTE} ${j.frame} Subject: ${SCENE}`;
  console.log('generating ' + j.name + ' (' + j.size + ') ...');
  try {
    const png = await generatePNG(prompt, { size: j.size });
    const jpg = await sharp(png).jpeg({ quality: 86, progressive: true, mozjpeg: true }).toBuffer();
    const out = resolve(OUT_DIR, j.name + '.jpg');
    writeFileSync(out, jpg);
    console.log('  wrote ' + out + ' (' + (jpg.length / 1024).toFixed(0) + 'KB)');
  } catch (e) {
    console.error('  ERROR ' + j.name + ': ' + e.message);
  }
}
console.log('done');
