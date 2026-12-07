#!/usr/bin/env node
/* upscale-heroes.mjs — print-resolution hero upscales for the print engine
   (app/print), which prefers <slot>-upscale.jpg over the web .jpg.

   Uploads each local hero.jpg to Claid.ai (upscale "digital_art", 3000px high)
   and writes hero-upscale.jpg beside it. The upscale carries no sidecar of its
   own: its provenance is the base image's .meta.json (see
   check-image-metadata.mjs). Existing upscales are skipped unless --force.

   Usage:
     node scripts/upscale-heroes.mjs                     # every paper, en/fr/es, missing only
     node scripts/upscale-heroes.mjs m66qi --locale en   # narrow
     node scripts/upscale-heroes.mjs --covers            # also public/images/covers/<loc>/hero.jpg
     node scripts/upscale-heroes.mjs m66qi --force

   Needs CLAID_API_KEY in the root .env. */

import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { loadEnv } from './lib/env.mjs';

loadEnv();
const SITE = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const KEY = process.env.CLAID_API_KEY;
if (!KEY) { console.error('CLAID_API_KEY is not set (root .env).'); process.exit(1); }

const args = process.argv.slice(2);
const opt = (k) => { const i = args.indexOf('--' + k); return i === -1 ? null : args[i + 1]; };
const force = args.includes('--force');
const locales = opt('locale') ? [opt('locale')] : ['en', 'fr', 'es'];
const named = args.filter((a, i) => !a.startsWith('--') && args[i - 1] !== '--locale');
const ids = named.length ? named
  : JSON.parse(readFileSync(resolve(SITE, 'data/papers.json'), 'utf8')).papers.map(p => p.id);
if (args.includes('--covers')) ids.push('covers');

async function upscale(inPath, outPath) {
  const form = new FormData();
  form.append('file', new Blob([readFileSync(inPath)], { type: 'image/jpeg' }), 'hero.jpg');
  form.append('data', JSON.stringify({
    operations: { resizing: { width: 'auto', height: 3000, fit: 'bounds' }, restorations: { upscale: 'digital_art' } },
    output: { format: 'jpeg' },
  }));
  const res = await fetch('https://api.claid.ai/v1/image/edit/upload', {
    method: 'POST', headers: { Authorization: 'Bearer ' + KEY }, body: form,
  });
  const j = await res.json().catch(() => null);
  const out = j && j.data && j.data.output;
  if (!out || !out.tmp_url) throw new Error('HTTP ' + res.status + ' ' + JSON.stringify(j).slice(0, 200));
  const buf = Buffer.from(await (await fetch(out.tmp_url)).arrayBuffer());
  writeFileSync(outPath, buf);
  return `${out.width}x${out.height} ${(buf.length / 1024) | 0}KB`;
}

const fails = [];
for (const id of ids) {
  for (const loc of locales) {
    const inPath = resolve(SITE, `public/images/${id}/${loc}/hero.jpg`);
    const outPath = inPath.replace(/\.jpg$/, '-upscale.jpg');
    if (!existsSync(inPath)) continue;
    if (existsSync(outPath) && !force) continue;
    process.stdout.write(`${id}/${loc}: `);
    try { console.log(await upscale(inPath, outPath)); }
    catch (e) { console.log('FAIL ' + e.message); fails.push(`${id}/${loc}`); }
  }
}
console.log(fails.length ? 'failures: ' + fails.join(', ') : 'done, no failures');
process.exit(fails.length ? 1 : 0);
