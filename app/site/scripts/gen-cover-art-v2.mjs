/* gen-cover-art-v2.mjs — candidate art for the Volume Two print cover.

   Volume One's cover is the ship being rebuilt in a storm (gen-cover-art.mjs).
   The author asked for the same cinematic treatment, so every candidate is
   conditioned on the Volume One cover itself (for style) as well as on the
   reference sheet of the ship and crew. Volume Two carries the theme forward
   with the Argonauts: the Argo and its crew, drawn from the reference sheet of the real ship and the real cast
   (public/images/ilfkw/en/hero-reference.jpg) so the characters match the ones
   chosen on the crew's own site. Writes candidates to scratch/cover-art-v2/ for
   the author to choose from; nothing here is published until one is picked,
   copied to public/images/covers-v2/<locale>/hero.jpg and given a sidecar.

   Usage: node scripts/gen-cover-art-v2.mjs [candidate-name ...] */

import { generatePNGFromReference, imageModel } from './lib/images.mjs';
import { loadEnv } from './lib/env.mjs';
import sharp from 'sharp';
import { writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

loadEnv();
const SITE = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT_DIR = resolve(SITE, 'scratch/cover-art-v2');
const REF = resolve(SITE, 'public/images/ilfkw/en/hero-reference.jpg');
mkdirSync(OUT_DIR, { recursive: true });

const STYLE_REF = resolve(SITE, 'public/images/covers/en/hero.jpg');   // the Volume One cover
const PALETTE = 'Editorial cover illustration for a white paper. Muted Alberta cream (#F7F4ED) base, deep navy (#1A3A6E) and rust (#C2491A) accents, archival print quality, no text, no logos.';
const STYLE = 'The first reference image is the cover of Volume One. Match it exactly in style: the same dramatic, cinematic, painterly treatment, the same dense engraved texture in the waves and clouds, the same deep navy storm, cream light and rust accents, the same heroic scale of ship against sea and sky. This is the next cover in the same series and must look like its sibling.';
const SHIP = 'The second reference image shows the ship and its crew. The ship is that one: a long, low oared ship with classical Greek lines, a tall carved oak stem that rises into a horse\'s head at the bow, one mast with a single plain cream square sail, a raised stern castle with one large spoked wheel.';
const CREW = 'The crew are the people in the second reference image, small in the frame but each recognisable by build, clothing and props: a big bearded man in a dark work jacket; a young man with long dark hair tied back in a leopard-skin mantle; a stocky bald white-bearded shipwright in a leather apron; a lean lookout with a brass spyglass; a weathered white-haired helmsman at the wheel; twins in felt caps, one in a red cloak and one in a navy cloak; a young woman with wild dark hair and a bearskin across one shoulder; a young man with dark curls, a long tan scarf and a lyre. Painted in the same manner as the figures on the Volume One cover, never as clean line drawings or portraits.';
const jobs = [
  { name: 'cinematic-prow', frame: 'Tall portrait composition suited to a letter-size page, heroic low angle from the trough of a wave looking up at the horse-head prow as the ship cuts through a towering wave.', scene: 'A dramatic, cinematic scene of the ship driving forward and breaking through tall crashing waves on a storm-darkened sea, spray flying off the prow, heavy storm clouds gathering overhead and a charged sky. Along both sides the crew pull the long oars in one rhythm; the helmsman holds the wheel; the lookout leans out from the bow. A sense of a crew in full command in the middle of a storm. Strong navy and rust contrast against the cream sky, dramatic raking light.' },
  { name: 'cinematic-rocks', frame: 'Tall portrait composition suited to a letter-size page, low angle from the water directly ahead of the ship, looking up at the prow coming toward the viewer.', scene: 'A dramatic, cinematic scene of the ship rowing at full stretch through a narrow gap between two colossal cliffs that are closing together behind it, slabs of rock falling into the sea, a wall of white water thrown up on both sides, one dove flying out ahead into a break of cream light. The oars are bent with effort; the crew are small against the scale of the rock. Storm-dark navy cliffs, rust light catching the sail and the oar blades, dramatic raking light.' },
  { name: 'cinematic-olympus', frame: 'Tall portrait composition suited to a letter-size page, the ship in the lower third seen from the stern quarter, driving away from the viewer into an immense storm.', scene: 'A dramatic, cinematic scene: the storm clouds above the ship tower like a mountain, and at their summit, far above and immense in scale, the clouds part around a mountain peak where two tiny figures stand watching the ship below, lit from behind by a single shaft of cream light that falls through the storm onto the sail. Lightning forks in the navy cloud. The crew row on into the swell, each at a station. The gods watch and do not intervene. Strong navy and rust contrast, dramatic raking light.' },
  { name: 'cinematic-thunderclap', frame: 'Tall portrait composition suited to a letter-size page, side view from low on the water as the ship climbs the face of a huge swell at night.', scene: 'A dramatic, cinematic scene: a single bolt of lightning strikes down from a black storm sky into the sea just ahead of the bow, and for that instant the whole ship is lit rust and cream against navy darkness: every oar, the horse-head prow, the full sail, the crew frozen mid-stroke, the helmsman turning the wheel toward the light. Rain in sheets, spray off the prow, the sea like engraved steel. Strong navy and rust contrast, dramatic raking light.' },
];

/* Round 3 (author: "the oars don't make sense; more photo realistic; include
   the crashing rocks"). Photorealistic film stills of the Clashing Rocks,
   conditioned on the ship-and-cast sheet only, with the oars specified. */
const PHOTO = 'A photorealistic cinematic film still, shot on a large-format camera with a long lens, natural physically accurate light, real water, real rock, real timber, real cloth, fine detail, shallow atmospheric haze and spray. Colour graded to deep navy shadows, cream highlights and rust accents. Not a painting, not an illustration, not an engraving. No text, no logos.';
const SHIP_P = 'The reference image shows the ship and its crew. The ship is that exact ship: a long, low oared wooden ship with classical Greek lines, a tall carved oak stem that rises into a horse\'s head at the bow, one mast with a single plain cream square sail, a raised stern castle with one large spoked wheel.';
const OARS = 'The oars must be physically correct: one single row of long straight oars on each side of the hull, each oar passing out through its own round oar port in the side planking below the rail, evenly spaced from bow to stern, all the oars on a side parallel to each other and at the same angle, every blade in the water at the same moment of the stroke. No oar crosses another, none floats free, none comes from the deck or the rail, and each rower holds exactly one oar.';
const CREW_P = 'The crew are the people in the reference image, real people in the same clothing with the same props: a big bearded man in a dark work jacket; a young man with long dark hair tied back in a leopard-skin mantle; a stocky bald white-bearded shipwright in a leather apron; a lean lookout with a brass spyglass at the bow; a weathered white-haired helmsman at the wheel; twins in felt caps, one in a red cloak and one in a navy cloak; a young woman with wild dark hair and a bearskin across one shoulder; a young man with dark curls and a long tan scarf.';
const ROCKS = 'The Clashing Rocks: two colossal sea cliffs of dark wet rock, hundreds of metres high, that are closing together like a gate. Huge slabs shear off and fall into the sea, the gap is filled with exploding white water and spray, and a narrow slot of cream storm light shows between the cliffs.';
const photoJobs = [
  { name: 'rocks-photo-ahead', frame: 'Tall portrait composition suited to a letter-size book cover. Low camera just above the water, directly ahead of the ship and a little to one side, looking up at the horse-head prow as it bursts out of the gap toward the viewer.', scene: 'The ship has just cleared the rocks, which are slamming shut close behind its stern. A bow wave breaks white off the stem. The rowers are bent forward at full stretch in unison. One white dove flies out ahead of the prow. Storm sky above, heavy rain and spray.' },
  { name: 'rocks-photo-astern', frame: 'Tall portrait composition suited to a letter-size book cover. Camera low on the water behind the ship, looking past its raised stern castle and wheel toward the closing gap ahead.', scene: 'The ship is driving into the gap between the rocks, which tower over it on both sides and fill the upper two thirds of the frame. The helmsman holds the wheel; the lookout stands at the bow pointing at the slot of light; the rowers pull together. One white dove flies ahead through the gap. The scale of the cliffs dwarfs the ship.' },
  { name: 'rocks-photo-side', frame: 'Tall portrait composition suited to a letter-size book cover. Camera low on the water off the bow quarter, the ship seen three-quarter from the front, heeling slightly on a steep green-navy swell.', scene: 'Behind the ship the two rocks crash together, throwing a wall of white water high into the storm sky, with boulders falling. The full bank of oars on the near side is clearly visible, every blade biting the water in line. The sail is full and wet, lit rust and cream by a break in the cloud. One white dove flies ahead.' },
];
if (process.argv.includes('--photo')) {
  const names = process.argv.slice(2).filter((a) => !a.startsWith('--'));
  for (const j of photoJobs.filter((x) => !names.length || names.includes(x.name))) {
    const prompt = `${PHOTO} ${j.frame} ${SHIP_P} ${OARS} ${CREW_P} Subject: ${ROCKS} ${j.scene}`;
    console.log('generating ' + j.name + ' ...');
    try {
      const png = await generatePNGFromReference(prompt, REF, { size: '1024x1536' });
      const jpg = await sharp(png).jpeg({ quality: 88, progressive: true, mozjpeg: true }).toBuffer();
      writeFileSync(resolve(OUT_DIR, j.name + '.jpg'), jpg);
      writeFileSync(resolve(OUT_DIR, j.name + '.source.png'), png);
      writeFileSync(resolve(OUT_DIR, j.name + '.meta.json'), JSON.stringify({ candidate: j.name, style_prompt: PHOTO, image_prompt: `${j.frame} ${SHIP_P} ${OARS} ${CREW_P} Subject: ${ROCKS} ${j.scene}`, composed_prompt: prompt, conditioned_on: 'public/images/ilfkw/en/hero-reference.jpg', model: imageModel(), size: '1024x1536', generated_at: new Date().toISOString(), generated_by: 'gen-cover-art-v2.mjs --photo' }, null, 2) + '\n');
      console.log('  wrote ' + j.name + '.jpg');
    } catch (e) { console.error('  ERROR ' + j.name + ': ' + e.message); }
  }
  process.exit(0);
}

/* Round 4 (author: "oars are wrong; the faces and boat are too cartoony;
   maybe the heroes hill climbing toward a golden fleece"; faces prominent in
   some versions, not the whole crew; Zeus and Hera small and distant). No
   oars: the ship lies at anchor far below with its sail furled. */
const REAL = 'A photograph: a photorealistic cinematic film still from a large-budget historical epic, shot on location with a large-format cinema camera, natural light, real human actors with real skin, hair and stubble, real wool, leather and fur costumes, real wet rock, real weather. Every part of the frame has the same photographic realism: the people, the mountain, the sky and the sea. No illustration, no painting, no engraving, no stylised or smoothed faces, no CGI look. Colour graded to deep navy shadows, cream highlights and rust and gold accents. No text, no logos.';
const WHO = 'The climbers are the people in the reference image, played by real actors who look like them and wear the same clothes and carry the same props.';
const FLEECE = 'At the summit, above the climbers, a golden ram\'s fleece hangs from the bough of an old wind-bent oak and glows warm gold against a storm-dark sky, the one bright thing in the frame. Far behind and above, on a distant higher peak that rises through cloud, two tiny figures stand watching, barely visible. Far below, in a bay, a small wooden ship with a horse-head prow lies at anchor with its sail furled.';
const fleeceJobs = [
  { name: 'fleece-three', frame: 'Tall portrait composition suited to a letter-size book cover. Camera on the slope just below three climbers, looking up past them toward the summit; the three fill the lower half of the frame, faces clearly seen.', scene: 'Three of the crew climb a steep rocky hill in wind and rain, roped together and helping each other: in front, the young man with long dark hair tied back, in a leopard-skin mantle over a navy tunic, reaching up for the next hold; beside him the big bearded man in a dark work jacket, hauling on the rope; just behind, the young woman with wild dark hair and a bearskin across one shoulder, a bow on her back, looking up at the goal. Determined, wet, tired faces.' },
  { name: 'fleece-jason', frame: 'Tall portrait composition suited to a letter-size book cover. Close on one climber in the lower third, seen in three-quarter profile from slightly below, his face large and sharp, the hill rising steeply behind and above him.', scene: 'The young man with long dark hair tied back, light stubble, in a leopard-skin mantle over a navy tunic, pulls himself up a ledge with one hand and looks up toward the summit, rain on his face, breath showing in the cold. Further down the slope, small and out of focus, four more of the crew follow on a rope: the big bearded man, the twins in felt caps (one red cloak, one navy cloak) and the lean lookout with a brass spyglass.' },
  { name: 'fleece-crew', frame: 'Tall portrait composition suited to a letter-size book cover. A wide shot from the side of a steep ridge that rises from lower left to upper right; the climbers are spread along the ridge, the nearest two close enough for their faces to be read.', scene: 'The crew climb in a line up a knife-edged ridge of switchbacks, each a ledge higher than the last, small marker flags planted at the ledges already reached. Nearest the camera: the weathered white-haired helmsman with a star chart tucked in his coat, and the stocky bald white-bearded shipwright in a leather apron driving in a stake. Ahead of them, smaller: the young man in the leopard-skin mantle leading, the big bearded man, the young woman in the bearskin, the young man with dark curls and a tan scarf. Storm light breaks through behind the summit.' },
];
if (process.argv.includes('--fleece')) {
  const names = process.argv.slice(2).filter((a) => !a.startsWith('--'));
  for (const j of fleeceJobs.filter((x) => !names.length || names.includes(x.name))) {
    const prompt = `${REAL} ${j.frame} ${WHO} Subject: ${j.scene} ${FLEECE}`;
    console.log('generating ' + j.name + ' ...');
    try {
      const png = await generatePNGFromReference(prompt, REF, { size: '1024x1536' });
      const jpg = await sharp(png).jpeg({ quality: 88, progressive: true, mozjpeg: true }).toBuffer();
      writeFileSync(resolve(OUT_DIR, j.name + '.jpg'), jpg);
      writeFileSync(resolve(OUT_DIR, j.name + '.source.png'), png);
      writeFileSync(resolve(OUT_DIR, j.name + '.meta.json'), JSON.stringify({ candidate: j.name, style_prompt: REAL, image_prompt: `${j.frame} ${WHO} Subject: ${j.scene} ${FLEECE}`, composed_prompt: prompt, conditioned_on: 'public/images/ilfkw/en/hero-reference.jpg', model: imageModel(), size: '1024x1536', generated_at: new Date().toISOString(), generated_by: 'gen-cover-art-v2.mjs --fleece' }, null, 2) + '\n');
      console.log('  wrote ' + j.name + '.jpg');
    } catch (e) { console.error('  ERROR ' + j.name + ': ' + e.message); }
  }
  process.exit(0);
}

/* Round 5 (author: "the style is still off; try more painterly or
   illustrated, or a different angle or zoom or style altogether"). The fleece
   climb in four different treatments. */
const CAST5 = 'The climbers are the crew in the cast reference image, recognisable by build, clothing and props: the young man with long dark hair tied back in a leopard-skin mantle over a navy tunic; the big bearded man in a dark work jacket; the young woman with wild dark hair and a bearskin across one shoulder with a bow; the stocky bald white-bearded shipwright in a leather apron; the weathered white-haired helmsman; the twins in felt caps, one in a red cloak and one in a navy cloak.';
const GOAL5 = 'At the summit a golden ram\'s fleece hangs from an old wind-bent oak and glows gold, the one bright thing in the frame. On a far higher peak above the clouds two tiny figures watch. Far below a small ship with a horse-head prow lies at anchor, sail furled. No text, no logos.';
const styleJobs = [
  { name: 'style-volume-one', refs: 'both', style: 'The first reference image is the cover of Volume One. Paint this cover in exactly that manner: the same dense, engraved, painterly texture, the same deep navy storm, cream light and rust accents, the same heroic scale. It must look like the sibling of that cover. The second reference image is the cast.', frame: 'Tall portrait composition. A vast, steep mountain fills the frame the way the wave fills the Volume One cover, rising from lower left to the summit at upper right under a storm sky. The climbers are small against it, a line of figures on a switchback path with marker flags at each ledge.' },
  { name: 'style-oil-epic', refs: 'cast', style: 'A richly painted oil illustration in the tradition of golden-age adventure book covers: visible confident brushwork, strong modelling of form, dramatic stage lighting, saturated but earthy colour built on deep navy, cream, rust and gold. Painterly and heroic, not photographic and not cartoon. The reference image is the cast.', frame: 'Tall portrait composition, medium shot from below. Three climbers fill the middle of the frame on a steep rock face, roped together, the leader reaching up toward the light, the storm sky boiling behind them.' },
  { name: 'style-woodcut', refs: 'cast', style: 'A bold woodcut print in four inks only: deep navy, cream paper, rust and one metallic gold. Strong carved lines, flat areas of colour, hatched shadows, the look of a fine press frontispiece. Graphic and monumental. The reference image is the cast; keep each figure\'s silhouette, clothing and props.', frame: 'Tall portrait composition. The mountain is a single great diagonal shape from lower left to upper right; the climbers are a rhythm of small figures along its edge; the sea and the anchored ship are flat shapes below; the storm is carved in sweeping lines.' },
  { name: 'style-volume-one-close', refs: 'both', style: 'The first reference image is the cover of Volume One. Paint this cover in exactly that manner: the same dense, engraved, painterly texture, the same deep navy storm, cream light and rust accents. It must look like the sibling of that cover. The second reference image is the cast.', frame: 'Tall portrait composition, extreme low angle from the foot of a cliff looking almost straight up. Two climbers are near the camera on the rock, the young man in the leopard-skin mantle and the big bearded man, seen from below and behind with their faces turned up in three-quarter profile; the rest of the crew are small figures higher on the cliff; rain falls toward the viewer.' },
];
if (process.argv.includes('--styles')) {
  const names = process.argv.slice(2).filter((a) => !a.startsWith('--'));
  for (const j of styleJobs.filter((x) => !names.length || names.includes(x.name))) {
    const prompt = `${j.style} ${j.frame} ${CAST5} ${GOAL5}`;
    console.log('generating ' + j.name + ' ...');
    try {
      const png = await generatePNGFromReference(prompt, j.refs === 'both' ? [STYLE_REF, REF] : REF, { size: '1024x1536' });
      const jpg = await sharp(png).jpeg({ quality: 88, progressive: true, mozjpeg: true }).toBuffer();
      writeFileSync(resolve(OUT_DIR, j.name + '.jpg'), jpg);
      writeFileSync(resolve(OUT_DIR, j.name + '.source.png'), png);
      writeFileSync(resolve(OUT_DIR, j.name + '.meta.json'), JSON.stringify({ candidate: j.name, image_prompt: prompt, composed_prompt: prompt, conditioned_on: j.refs === 'both' ? ['public/images/covers/en/hero.jpg', 'public/images/ilfkw/en/hero-reference.jpg'] : 'public/images/ilfkw/en/hero-reference.jpg', model: imageModel(), size: '1024x1536', generated_at: new Date().toISOString(), generated_by: 'gen-cover-art-v2.mjs --styles' }, null, 2) + '\n');
      console.log('  wrote ' + j.name + '.jpg');
    } catch (e) { console.error('  ERROR ' + j.name + ': ' + e.message); }
  }
  process.exit(0);
}

/* --wrap <candidate> [...]: zoom a chosen candidate out for the hardcover wrap.
   The printed cover wraps round the board, so the art needs at least an inch
   of spare picture on every edge. The candidate is scaled to 76% in the middle
   of the same canvas and the model paints only the new border (the original
   pixels are kept by a mask). Writes <candidate>-wrap.jpg. */
if (process.argv.includes('--wrap')) {
  const names = process.argv.slice(2).filter((a) => !a.startsWith('--'));
  const W = 1024, H = 1536, SCALE = 0.76, iw = Math.round(W * SCALE), ih = Math.round(H * SCALE), left = Math.round((W - iw) / 2), top = Math.round((H - ih) / 2);
  for (const name of names) {
    console.log('wrapping ' + name + ' ...');
    try {
      const src = resolve(OUT_DIR, name + '.source.png');
      const inner = await sharp(src).resize(iw, ih).png().toBuffer();
      const canvas = resolve(OUT_DIR, name + '-wrap.canvas.png'), mask = resolve(OUT_DIR, name + '-wrap.mask.png');
      await sharp({ create: { width: W, height: H, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite([{ input: inner, left, top }]).png().toFile(canvas);
      /* keep a slightly smaller core opaque so the model blends the join */
      const keep = await sharp({ create: { width: iw - 24, height: ih - 24, channels: 4, background: { r: 255, g: 255, b: 255, alpha: 1 } } }).png().toBuffer();
      await sharp({ create: { width: W, height: H, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite([{ input: keep, left: left + 12, top: top + 12 }]).png().toFile(mask);
      const meta = JSON.parse((await import('node:fs')).readFileSync(resolve(OUT_DIR, name + '.meta.json'), 'utf8'));
      const prompt = 'Extend this picture outward on all four sides to fill the empty border, continuing the same scene in exactly the same style, medium, texture, palette and lighting: more of the mountain and rock below and to the sides, more storm sky above, more sea and distance. Do not add any new people, ships, trees, text or focal points in the border, and do not change anything in the existing central picture. The join must be invisible. The original picture is: ' + meta.image_prompt;
      const png = await generatePNGFromReference(prompt, canvas, { size: '1024x1536', mask });
      const jpg = await sharp(png).jpeg({ quality: 90, progressive: true, mozjpeg: true }).toBuffer();
      writeFileSync(resolve(OUT_DIR, name + '-wrap.jpg'), jpg);
      writeFileSync(resolve(OUT_DIR, name + '-wrap.source.png'), png);
      writeFileSync(resolve(OUT_DIR, name + '-wrap.meta.json'), JSON.stringify({ candidate: name + '-wrap', image_prompt: prompt, composed_prompt: prompt, conditioned_on: 'scratch/cover-art-v2/' + name + '.source.png (scaled to 76%, border repainted)', model: imageModel(), size: '1024x1536', generated_at: new Date().toISOString(), generated_by: 'gen-cover-art-v2.mjs --wrap' }, null, 2) + '\n');
      console.log('  wrote ' + name + '-wrap.jpg');
    } catch (e) { console.error('  ERROR ' + name + ': ' + e.message); }
  }
  process.exit(0);
}

/* node scripts/gen-cover-art-v2.mjs [name ...] generates only the named candidates. */
const only = process.argv.slice(2);
for (const j of jobs.filter((x) => !only.length || only.includes(x.name))) {
  const prompt = `${PALETTE} ${STYLE} ${j.frame} ${SHIP} ${CREW} Subject: ${j.scene}`;
  console.log('generating ' + j.name + ' ...');
  try {
    const png = await generatePNGFromReference(prompt, [STYLE_REF, REF], { size: '1024x1536' });
    const jpg = await sharp(png).jpeg({ quality: 86, progressive: true, mozjpeg: true }).toBuffer();
    writeFileSync(resolve(OUT_DIR, j.name + '.jpg'), jpg);
    writeFileSync(resolve(OUT_DIR, j.name + '.source.png'), png);
    writeFileSync(resolve(OUT_DIR, j.name + '.meta.json'), JSON.stringify({ candidate: j.name, style_prompt: PALETTE, image_prompt: `${STYLE} ${j.frame} ${SHIP} ${CREW} Subject: ${j.scene}`, composed_prompt: prompt, conditioned_on: ['public/images/covers/en/hero.jpg', 'public/images/ilfkw/en/hero-reference.jpg'], model: imageModel(), size: '1024x1536', generated_at: new Date().toISOString(), generated_by: 'gen-cover-art-v2.mjs' }, null, 2) + '\n');
    console.log('  wrote ' + j.name + '.jpg (' + (jpg.length / 1024).toFixed(0) + 'KB)');
  } catch (e) {
    console.error('  ERROR ' + j.name + ': ' + e.message);
  }
}
console.log('done');
