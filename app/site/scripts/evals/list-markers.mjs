/* list-markers.mjs — print every open [[TK]] / [[CHECK]] marker in the Volume Two papers, with its block. */
import { readFileSync, readdirSync } from 'node:fs';
const only = process.argv.slice(2);
for (const file of readdirSync('data/papers').filter((f) => f.endsWith('.en.json'))) {
  const p = JSON.parse(readFileSync('data/papers/' + file, 'utf8'));
  if (p.volume !== 2 || (only.length && !only.includes(p.id))) continue;
  let n = 0; const out = [];
  const chk = (k, t) => { if (typeof t !== 'string') return; for (const m of t.matchAll(/\[\[(TK|CHECK):\s*([\s\S]*?)\]\]/g)) { n++; out.push(`  [${k}] ${m[1]}: ${m[2]}\n      IN: ${t.replace(/\[\[(TK|CHECK):[\s\S]*?\]\]/g, '§').slice(0, 260)}`); } };
  chk('abstract', p.abstract);
  for (const b of p.blocks || []) { chk(b.bid, b.text); chk(b.bid + '.caption', b.caption); for (const r of b.rows || []) for (const c of r) chk(b.bid + '.row', c); }
  console.log(`\n=== ${p.num} ${p.id} ${p.title}: ${n} marker(s)`); console.log(out.join('\n'));
}
