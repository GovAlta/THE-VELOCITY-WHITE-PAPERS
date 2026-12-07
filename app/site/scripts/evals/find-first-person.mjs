/* find-first-person.mjs — list first-person singular wording in Volume Two papers.
   Volume Two papers speak as "we"; an opinion of the author is attributed to "the author". */
import { readFileSync, readdirSync } from 'node:fs';
const re = /\b(I|me|my|mine|myself|I'm|I've|I'll|I'd)\b/;
let n = 0;
for (const file of readdirSync('data/papers').filter((f) => f.endsWith('.en.json'))) {
  const p = JSON.parse(readFileSync('data/papers/' + file, 'utf8'));
  if (p.volume !== 2) continue;
  const chk = (k, t) => {
    if (typeof t !== 'string') return;
    const c = t.replace(/\[\[(TK|CHECK):[\s\S]*?\]\]/g, '');
    for (const s of c.split(/(?<=[.?!])\s+/)) if (re.test(s)) { n++; console.log(`${p.id} ${k} :: ${s}`); }
  };
  chk('abstract', p.abstract); chk('subtitle', p.subtitle);
  for (const b of p.blocks || []) { chk(b.bid, b.text); chk(b.bid + '.caption', b.caption); for (const r of b.rows || []) for (const c of r) chk(b.bid + '.row', c); }
  for (const s of p.tldr_presentation?.slides || []) chk('slide' + s.id, s.text);
}
console.log(n + ' first-person sentence(s).');
