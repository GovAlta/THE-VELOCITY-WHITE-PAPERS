#!/usr/bin/env node
/* translate-fill.mjs — translate a short list of strings that a translation pass
   left in the source language, and write them into the target paper files.
   Usage: node scripts/translate-fill.mjs --tgt fr|es <list.json>
   The list is [{ id, path, text }], where path is a /-separated path into the paper JSON. */
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { translateItems } from './lib/llm.mjs';
const SITE = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const a = process.argv.slice(2); const TGT = a[a.indexOf('--tgt') + 1]; const list = JSON.parse(readFileSync(a[a.length - 1], 'utf8'));
const g = JSON.parse(readFileSync(resolve(SITE, 'scripts/lib/volume-two-glossary.json'), 'utf8'));
const idx = JSON.parse(readFileSync(resolve(SITE, 'data/papers.json'), 'utf8')).papers;
const titles = idx.filter((x) => x.i18n && x.i18n[TGT] && x.i18n[TGT].title && !g.titles.some((t) => t.id === x.id)).map((x) => Number(x.num) + ' "' + x.title + '" -> "' + x.i18n[TGT].title + '"').concat(g.titles.map((t) => t.num + ' "' + t.en + '" -> "' + t[TGT] + '"'));
const GLOSS = 'STYLE GUIDE (binding):\n' + readFileSync(resolve(SITE, 'docs/' + TGT + '-style-guide.md'), 'utf8') + '\n\nPAPER TITLES (use exactly):\n' + titles.join('\n') + '\n\nIf an item is a proper name, a product name, a link, or is already correct in the target language, return it unchanged.\n\nTERMS: ' + g.terms.map((t) => '"' + t.en + '" -> "' + t[TGT] + '"').join('; ') + ' RULES: ' + g.rules.join(' ');
const byId = {};
for (const it of list) (byId[it.id] = byId[it.id] || []).push(it);
for (const id of Object.keys(byId)) {
  const p = resolve(SITE, 'data/papers/' + id + '.' + TGT + '.json'); const d = JSON.parse(readFileSync(p, 'utf8'));
  const items = byId[id].map((it, i) => ({ key: 'k' + i, text: it.text }));
  let out = [];
  for (let i = 0; i < items.length; i += 8) out = out.concat(await translateItems({ items: items.slice(i, i + 8), sourceLocale: 'en', targetLocale: TGT, glossary: GLOSS, tier: 'opus' }));
  for (const r of out) {
    const it = byId[id][Number(r.key.slice(1))]; const ks = it.path.replace(/^\//, '').split('/'); let o = d;
    for (const k of ks.slice(0, -1)) o = o[k];
    o[ks[ks.length - 1]] = r.revised;
  }
  writeFileSync(p, JSON.stringify(d, null, 2) + '\n'); console.log(id + ' ' + TGT + ': ' + out.length + ' filled');
}
