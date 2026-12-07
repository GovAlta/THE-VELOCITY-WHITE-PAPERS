#!/usr/bin/env node
/* localize-figures.mjs — give a paper's figures to another locale.
   A figure drawn by code (bars, diagram, dot ratio) is drawn again with its
   labels translated. Every other image (art with no text, photographs,
   screenshots of the English interface) is copied with a sidecar that says so.

   Usage: node scripts/localize-figures.mjs --tgt fr|es <id> [<id> ...] */
import { readFileSync, writeFileSync, existsSync, readdirSync, mkdirSync, copyFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import { translateItems } from './lib/llm.mjs';
const SITE = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2); const ti = args.indexOf('--tgt'); const TGT = args[ti + 1];
const ids = args.filter((a, i) => !a.startsWith('--') && i !== ti + 1);
const LANG = TGT === 'fr' ? 'Canadian French' : 'Spanish';
const GLOSS = 'These are short labels on a chart or a diagram. Keep UPPERCASE where the English is uppercase. Keep each label about as long as the English, and never much longer: the label must fit the same box. Keep numbers and names. '
  + (TGT === 'fr' ? 'French typography: "95 %", "3,6 heures", "147 000 $", "0,03 $".' : 'Spanish typography: "95 %", "3,6 horas", "147 000 dólares".')
  + ' Terms: agent hour = ' + (TGT === 'fr' ? 'heure-agent; feature = fonctionnalité; work item = élément de travail; white paper = livre blanc' : 'hora de agente; feature = funcionalidad; work item = elemento de trabajo; white paper = libro blanco') + '.';
async function tr(strings) {
  const uniq = [...new Set(strings.filter((s) => typeof s === 'string' && /[A-Za-zÀ-ÿ]/.test(s)))];
  const map = {};
  for (let i = 0; i < uniq.length; i += 30) {
    const batch = uniq.slice(i, i + 30).map((t, j) => ({ key: 'k' + (i + j), text: t }));
    let out = null;
    for (let a = 0; a < 4 && !out; a++) { try { out = await translateItems({ items: batch, sourceLocale: 'en', targetLocale: TGT, glossary: GLOSS, tier: 'opus' }); } catch (e) { if (a === 3) throw e; } }
    for (const r of out) { const b = batch.find((x) => x.key === r.key); if (b) map[b.text] = r.revised; }
  }
  /* A value with no words keeps its digits and takes the locale's separators: 109,170 -> 109 170; 3.6 -> 3,6. */
  const num = (s) => (typeof s === 'string' && !/[A-Za-zÀ-ÿ]/.test(s)) ? s.replace(/(\d),(?=\d{3})/g, '$1\u00a0').replace(/(\d)\.(\d)/g, '$1,$2').replace(/(\d)%/g, '$1\u00a0%') : s;
  return (s) => (map[s] != null ? map[s] : num(s));
}
for (const id of ids) {
  const enDir = resolve(SITE, 'public/images/' + id + '/en'), tgDir = resolve(SITE, 'public/images/' + id + '/' + TGT);
  mkdirSync(tgDir, { recursive: true });
  let drawn = 0, copied = 0;
  for (const f of readdirSync(enDir).filter((x) => x.endsWith('.jpg') && !x.endsWith('-upscale.jpg'))) {
    const slot = f.slice(0, -4); const metaP = resolve(enDir, slot + '.meta.json');
    const m = existsSync(metaP) ? JSON.parse(readFileSync(metaP, 'utf8')) : {};
    const out = 'public/images/' + id + '/' + TGT + '/' + f; const src = String(m.source || '');
    try {
      if (src.includes('draw-hours-bars') && m.bars) {
        const t = await tr([...m.bars.flatMap((b) => [b.label, b.text]), m.note || '']);
        const a = ['scripts/draw-hours-bars.mjs', '--out', out];
        for (const b of m.bars) a.push('--bar', t(b.label) + '|' + t(b.text) + '|' + b.value);
        if (m.accent) a.push('--accent', String(m.accent)); if (m.note) a.push('--note', t(m.note));
        execFileSync('node', a, { cwd: SITE }); drawn++; continue;
      }
      if (src.includes('draw-diagram') && m.spec) {
        const sp = JSON.parse(JSON.stringify(m.spec));
        const strs = [sp.title, sp.note, ...(sp.lanes || []).map((l) => l.label), ...(sp.nodes || []).flatMap((n) => [n.title, ...(n.lines || [])]), ...(sp.arrows || []).map((x) => x.label)];
        const t = await tr(strs);
        if (sp.title) sp.title = t(sp.title); if (sp.note) sp.note = t(sp.note);
        (sp.lanes || []).forEach((l) => { if (l.label) l.label = t(l.label); });
        (sp.nodes || []).forEach((n) => { if (n.title) n.title = t(n.title); if (n.lines) n.lines = n.lines.map(t); });
        (sp.arrows || []).forEach((x) => { if (x.label) x.label = t(x.label); });
        sp.out = out; const tmp = resolve(tgDir, '_' + slot + '.spec.json'); writeFileSync(tmp, JSON.stringify(sp));
        execFileSync('node', ['scripts/draw-diagram.mjs', tmp], { cwd: SITE }); execFileSync('rm', [tmp]); drawn++; continue;
      }
      if (src.includes('draw-dot-ratio') && m.panels) {
        const t = await tr(m.panels.flatMap((p) => [p.label, p.sublabel]));
        const a = ['scripts/draw-dot-ratio.mjs', '--out', out];
        for (const p of m.panels) a.push('--panel', t(p.label) + '|' + t(p.sublabel) + '|' + p.rust_dots);
        execFileSync('node', a, { cwd: SITE }); drawn++; continue;
      }
    } catch (e) { console.error('  redraw failed for ' + id + '/' + slot + ': ' + e.message + ' (copied instead)'); }
    copyFileSync(resolve(enDir, f), resolve(tgDir, f));
    const tm = Object.assign({}, m, { locale: TGT, localized_from: 'en', provenance_note: ((m.provenance_note ? m.provenance_note + ' ' : '') + 'This file is the image of the English edition, copied without change.').trim() });
    if (!tm.paper_id) tm.paper_id = id; if (!tm.slot) tm.slot = slot;
    writeFileSync(resolve(tgDir, slot + '.meta.json'), JSON.stringify(tm, null, 2) + '\n'); copied++;
  }
  console.log(id + ' → ' + TGT + ': ' + drawn + ' drawn again, ' + copied + ' copied');
}
