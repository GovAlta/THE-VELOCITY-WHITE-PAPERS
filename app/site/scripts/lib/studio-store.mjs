/* studio-store.mjs — durable storage for edits made in the internal preview.

   The internal preview runs on Cloud Run, where the container's disk is
   thrown away on every restart. When the edit-server is given a database
   (app/site/.studio.json → databaseUrl, or VW_STUDIO_DB), every file an
   editor changes is also written to one Postgres table, and replayed onto the
   disk when a container starts. `npm run studio:pull` then copies those edits
   into the repo.

   One row per file:
     path         site-relative path, e.g. data/papers/abc12.en.json
     content      the file bytes (NULL when deleted)
     sha256       hash of content
     base_sha256  hash of the file as it shipped in the image when the edit
                  began (text files only); lets the pull detect a repo that
                  moved on underneath the edit
     pulled_at    set by the pull once the edit is in the repo; cleared by
                  the next edit

   Local `npm run edit` has no database configured and never touches this. */

import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, existsSync, mkdirSync, unlinkSync, readdirSync, statSync } from 'node:fs';
import { dirname, resolve, join, relative, sep } from 'node:path';

const sha = (buf) => createHash('sha256').update(buf).digest('hex');

/* What an editor can change, and therefore what is persisted. Generated
   artifacts (papers.json, prerendered pages, bundles) are rebuilt, not stored;
   .source.png masters are megabytes each and are regenerated on demand. */
const ROOTS = ['data', 'public/images', 'public/audio'];
const SKIP = (rel) => rel === 'data/papers.json' || /\.source\.png$|\.src\.png$/.test(rel);

export function studioConfig(site) {
  let cfg = {};
  const p = resolve(site, '.studio.json');
  if (existsSync(p)) { try { cfg = JSON.parse(readFileSync(p, 'utf8')); } catch (_) {} }
  const editors = (process.env.VW_EDITORS ? process.env.VW_EDITORS.split(',') : (cfg.editors || []))
    .map((e) => String(e).trim().toLowerCase()).filter(Boolean);
  /* "env": keys the preview server needs that the platform does not inject
     (the narration voice). Values already in the environment win. */
  const env = (cfg.env && typeof cfg.env === 'object') ? cfg.env : {};
  return { editors, databaseUrl: process.env.VW_STUDIO_DB || cfg.databaseUrl || '', env };
}

export async function openStore(site, databaseUrl) {
  const { default: pg } = await import('pg');
  const pool = new pg.Pool({ connectionString: databaseUrl, max: 3, connectionTimeoutMillis: 8000 });
  await pool.query(`CREATE TABLE IF NOT EXISTS vw_files (
    path text PRIMARY KEY, content bytea, sha256 text, base_sha256 text,
    updated_at timestamptz NOT NULL DEFAULT now(), updated_by text, pulled_at timestamptz)`);

  const abs = (rel) => resolve(site, rel);
  const baked = new Map();      // rel -> sha256 of the file as shipped in this image (text files)
  let lastScan = 0;

  function walk(dir, out) {
    if (!existsSync(dir)) return out;
    for (const name of readdirSync(dir)) {
      const full = join(dir, name);
      const st = statSync(full);
      if (st.isDirectory()) walk(full, out);
      else out.push({ full, rel: relative(site, full).split(sep).join('/'), mtimeMs: st.mtimeMs });
    }
    return out;
  }
  const tracked = () => ROOTS.flatMap((r) => walk(abs(r), [])).filter((f) => !SKIP(f.rel));

  /* Start of a container: remember what shipped, then replay stored edits. */
  async function hydrate(log = () => {}) {
    for (const f of walk(abs('data'), [])) baked.set(f.rel, sha(readFileSync(f.full)));
    const { rows } = await pool.query('SELECT path, content, sha256, base_sha256, pulled_at FROM vw_files');
    let applied = 0, skipped = 0;
    for (const r of rows) {
      const target = abs(r.path);
      if (!target.startsWith(site)) continue;
      const onDisk = existsSync(target) ? sha(readFileSync(target)) : null;
      /* Already in this image (pulled and republished). */
      if (onDisk === r.sha256 || (r.content === null && onDisk === null)) { skipped++; continue; }
      /* Pulled into the repo, and the repo has since changed the file again:
         the image is newer than the edit. */
      if (r.pulled_at && onDisk !== r.base_sha256) { skipped++; continue; }
      if (r.content === null) { try { unlinkSync(target); } catch (_) {} }
      else { mkdirSync(dirname(target), { recursive: true }); writeFileSync(target, r.content); }
      applied++;
    }
    lastScan = Date.now();
    log('studio store: ' + rows.length + ' stored edit(s), ' + applied + ' replayed, ' + skipped + ' already in this image');
    return { applied, skipped };
  }

  async function put(rel, buf, user) {
    if (SKIP(rel)) return;
    const base = baked.has(rel) ? baked.get(rel) : null;
    await pool.query(
      `INSERT INTO vw_files (path, content, sha256, base_sha256, updated_by) VALUES ($1,$2,$3,$4,$5)
       ON CONFLICT (path) DO UPDATE SET content=EXCLUDED.content, sha256=EXCLUDED.sha256, updated_at=now(), updated_by=EXCLUDED.updated_by,
         base_sha256 = CASE WHEN vw_files.pulled_at IS NULL THEN vw_files.base_sha256 ELSE EXCLUDED.base_sha256 END,
         pulled_at = NULL`,
      [rel, buf, buf === null ? null : sha(buf), base, user || null]);
  }

  /* Store every tracked file written since the last scan (generated images,
     audio segments, translated papers: anything a handler wrote to disk). */
  async function syncChanged(user) {
    const since = lastScan; lastScan = Date.now();
    let n = 0;
    for (const f of tracked()) {
      if (f.mtimeMs <= since) continue;
      const buf = readFileSync(f.full);
      if (baked.get(f.rel) === sha(buf)) continue;        // rewritten with identical bytes
      await put(f.rel, buf, user); n++;
    }
    return n;
  }

  async function remove(rel, user) { await put(rel, null, user); }

  async function summary() {
    const { rows } = await pool.query(`SELECT count(*)::int AS files, count(*) FILTER (WHERE pulled_at IS NULL)::int AS unpulled, max(updated_at) AS last FROM vw_files`);
    return rows[0];
  }

  /* Files written during start-up (the rebuilt index) are not edits. */
  const markScanned = () => { lastScan = Date.now(); };

  return { hydrate, put, remove, syncChanged, markScanned, summary, close: () => pool.end() };
}
