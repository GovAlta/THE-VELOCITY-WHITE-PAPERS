#!/usr/bin/env node
/* check-markers.mjs — draft markers must not reach a published paper.

   The Volume Two style guide has agents write [[TK: what is needed]] for a
   missing fact and [[CHECK: claim]] for a spoken claim the code or data does
   not confirm, instead of guessing. Drafts carry them on purpose. A paper
   whose status is Published with a marker left in is a HARD failure. For
   drafts this prints the count per paper so the open work is visible. */

import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const SITE = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const dir = resolve(SITE, 'data/papers');
const errors = [], drafts = [];
for (const f of readdirSync(dir).sort()) {
  if (!/\.json$/.test(f)) continue;
  const raw = readFileSync(resolve(dir, f), 'utf8');
  const tk = (raw.match(/\[\[TK:/g) || []).length, ck = (raw.match(/\[\[CHECK:/g) || []).length;
  if (!tk && !ck) continue;
  let status = '';
  try { status = JSON.parse(raw).status || ''; } catch (_) {}
  if (status === 'Published') errors.push(f + ': Published with ' + tk + ' TK and ' + ck + ' CHECK marker(s)');
  else drafts.push(f + ' (' + status + '): ' + tk + ' TK, ' + ck + ' CHECK');
}
for (const d of drafts) console.log('  open markers  ' + d);
if (errors.length) {
  console.error('FAIL: draft markers in published papers:\n');
  for (const e of errors) console.error('  ' + e);
  process.exit(1);
}
console.log('OK: no draft markers in any published paper' + (drafts.length ? ' (' + drafts.length + ' draft file(s) still carry markers).' : '.'));
