#!/usr/bin/env node
/* studio-pull.mjs — copy edits made in the internal preview into the repo.

   The internal preview stores every browser edit in its database
   (lib/studio-store.mjs). This reads the edits that have not been pulled yet
   and writes them into app/site, so they can be reviewed with `git diff` and
   committed. Run it before every republish (studio:publish does).

     node scripts/studio-pull.mjs            # pull
     node scripts/studio-pull.mjs --dry-run  # list what would change

   For each stored edit:
     repo file already equals the edit           → nothing to do
     repo file is what the edit started from     → write the edit
     repo file changed since the edit started    → CONFLICT: the edit is written
       beside the file as <file>.studio-edit for a manual merge, and stays
       unpulled until the two are reconciled and this is run again. */

import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, existsSync, mkdirSync, unlinkSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { studioConfig } from './lib/studio-store.mjs';

const SITE = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dry = process.argv.includes('--dry-run');
const sha = (b) => createHash('sha256').update(b).digest('hex');

const { databaseUrl } = studioConfig(SITE);
if (!databaseUrl) { console.log('No studio database configured (app/site/.studio.json); nothing to pull.'); process.exit(0); }

const { default: pg } = await import('pg');
const db = new pg.Client({ connectionString: databaseUrl, connectionTimeoutMillis: 8000 });
await db.connect();
const { rows } = await db.query('SELECT path, content, sha256, base_sha256, updated_at, updated_by FROM vw_files WHERE pulled_at IS NULL ORDER BY path').catch((e) => {
  if (/vw_files/.test(e.message)) return { rows: [] };      // preview has never started
  throw e;
});

const done = [], conflicts = [], same = [];
for (const r of rows) {
  const target = resolve(SITE, r.path);
  if (!target.startsWith(SITE)) continue;
  const cur = existsSync(target) ? sha(readFileSync(target)) : null;
  const isDelete = r.content === null;
  if ((isDelete && cur === null) || cur === r.sha256) { same.push(r); continue; }
  const clean = cur === null || r.base_sha256 === null || cur === r.base_sha256;
  if (!clean) {
    conflicts.push(r);
    if (!dry && !isDelete) writeFileSync(target + '.studio-edit', r.content);
    continue;
  }
  if (!dry) {
    if (isDelete) unlinkSync(target);
    else { mkdirSync(dirname(target), { recursive: true }); writeFileSync(target, r.content); }
  }
  done.push(r);
}
if (!dry) {
  const pulled = [...done, ...same].map((r) => r.path);
  if (pulled.length) await db.query('UPDATE vw_files SET pulled_at = now() WHERE path = ANY($1) AND pulled_at IS NULL', [pulled]);
}
await db.end();

const when = (r) => new Date(r.updated_at).toISOString().slice(0, 16).replace('T', ' ') + (r.updated_by ? ' by ' + r.updated_by : '');
for (const r of done) console.log((dry ? 'would pull  ' : 'pulled      ') + r.path + '  (' + (r.content === null ? 'deleted, ' : '') + when(r) + ')');
for (const r of conflicts) console.log('CONFLICT    ' + r.path + '  (' + when(r) + ')' + (dry ? '' : '  → merge ' + r.path + '.studio-edit by hand'));
console.log('\n' + done.length + ' edit(s) ' + (dry ? 'to pull' : 'pulled') + ', ' + same.length + ' already in the repo, ' + conflicts.length + ' conflict(s).');
process.exit(conflicts.length ? 2 : 0);
