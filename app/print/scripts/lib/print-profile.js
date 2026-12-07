'use strict';
// Output geometry profiles. The renderer composes its @page rules and full-bleed
// boxes from one of these, so new export targets are added here, not in the layout.
//
//   digital (default) — the Letter PDF for screen / office printing. Unchanged.
//   press             — oversized sheet with bleed + crop marks for perfect-bound
//                       printing; trims down to a sub-Letter booklet.
//
// All sizes resolve to CSS the renderer drops into @page { size } / { margin } and
// onto the .bleed boxes, so Puppeteer's preferCSSPageSize honours them directly.

const MM = 1 / 25.4; // mm -> inch
const round = (n) => Math.round(n * 10000) / 10000;
const inch = (n) => `${round(n)}in`;

// Design margins (the text inset from the trim/page edge) — shared by both profiles
// so body layout is identical; press simply sits the trim inside a larger sheet.
const DESIGN = { top: 20 * MM, side: 18 * MM, bottom: 18 * MM };

function digital() {
  return {
    name: 'digital',
    suffix: '',
    marks: null,
    mediaSize: '8.5in 11in',
    pageMargin: `${inch(DESIGN.top)} ${inch(DESIGN.side)} ${inch(DESIGN.bottom)} ${inch(DESIGN.side)}`,
    bleedMargin: '0',
    sheetW: '8.5in',   // full-bleed element fills the whole sheet
    sheetH: '11in',
    slug: '0',         // no slug/marks in digital, so art fills the sheet
  };
}

function press(opts = {}) {
  const trimW = num(opts.trimW || process.env.TRIM_W, 8.0);    // final booklet width
  const trimH = num(opts.trimH || process.env.TRIM_H, 10.5);   // final booklet height
  const bleed = num(opts.bleed || process.env.BLEED, 0.125);   // art overrun past trim
  const markOffset = 0.125;                                    // gap from trim to mark
  const markLength = 0.25;                                     // crop-mark length
  const outer = markOffset + markLength;                       // sheet overrun per side
  const mediaW = trimW + 2 * outer;
  const mediaH = trimH + 2 * outer;
  return {
    name: 'press',
    suffix: '.press',
    mediaSize: `${inch(mediaW)} ${inch(mediaH)}`,
    // Content box = trim inset by the design margins, expressed from the media edge.
    pageMargin: `${inch(outer + DESIGN.top)} ${inch(outer + DESIGN.side)} ${inch(outer + DESIGN.bottom)} ${inch(outer + DESIGN.side)}`,
    // Full-bleed element fills the whole sheet (white slug frame); an inner art box
    // is inset by the slug so it fills the bleed box (trim + bleed) and the slug
    // around it stays clear for the crop marks.
    bleedMargin: '0',
    sheetW: inch(mediaW),
    sheetH: inch(mediaH),
    slug: inch(outer - bleed),
    // The physical hardcover (generated separately) carries the front/back covers,
    // so the press interior block drops its front-cover page and instead pads a
    // blank leaf at the start and end (endpapers / to keep the bound page count).
    dropCovers: true,
    blankPad: 1,       // blank leaves padded at the start and end
    evenPages: true,   // perfect binding needs an even leaf count; pad a blank if odd
    marks: {
      mediaW, mediaH, trimW, trimH, outer, markOffset, markLength, bleed,
      topMargin: outer + DESIGN.top, botMargin: outer + DESIGN.bottom, sideMargin: outer + DESIGN.side,
    },
  };
}

// Blurb interior block, to Blurb's exact "Page Specifications" for 8x10 Hardcover:
// each page is 8.125 x 10.25in (trim 8.0 x 10.0 + 0.125 bleed), NO crop marks (Blurb
// trims). Like digital but at Blurb's page size, and with the book-block behaviours
// (drop front cover, blank endpapers, even page count). This is the file you upload.
function blurbInterior() {
  const mediaW = 8.125, mediaH = 10.25;
  return {
    name: 'blurb', suffix: '.blurb', marks: null,
    mediaSize: `${inch(mediaW)} ${inch(mediaH)}`,
    pageMargin: `${inch(DESIGN.top)} ${inch(DESIGN.side)} ${inch(DESIGN.bottom)} ${inch(DESIGN.side)}`,
    bleedMargin: '0', sheetW: inch(mediaW), sheetH: inch(mediaH), slug: '0',
    dropCovers: true, blankPad: 2, evenPages: true,   // 2 blank leaves at front and back
  };
}

function num(v, dflt) { const n = Number(v); return Number.isFinite(n) && n > 0 ? n : dflt; }

function getProfile(name, opts) {
  if (name === 'press') return press(opts);
  if (name === 'blurb') return blurbInterior(opts);
  return digital();
}

// Blurb wrap-around hardcover geometry (8x10 Hardcover, ImageWrap). One spread:
// back cover | spine | front cover, with bleed on all outer edges. Blurb auto-adds
// the ISBN/barcode, so the exported PDF carries NO crop marks.
//
// Defaults are Blurb's calculator output for this project: 8x10 Hardcover, ImageWrap,
// **Standard Trade Paper**, 258 pages → cover 18.069 x 10.861in, spine 0.819, panel
// 8.319, bleed 0.306. (Cover panel width + height are fixed per cover-type/paper; only
// the SPINE changes with page count — note Premium paper would have different panel/height.)
//
// Drive it with Blurb's reported numbers: pass the spine (`SPINE_W`) for your page count
// and the width recomputes. For a different paper/trim, also pass Blurb's exact final
// cover width/height (`COVER_W` / `COVER_H`); `COVER_W` then derives the panel width so the
// spread matches Blurb exactly regardless of paper.
function blurbCover(opts = {}) {
  const bleed = num(opts.bleed || process.env.BLEED, 0.306);          // bleed on all edges
  const mediaH = num(opts.coverH || process.env.COVER_H, 10.861);     // final cover height
  const spineW = num(opts.spineW || process.env.SPINE_W, 0.819);      // spine — scales with page count
  const safe = num(opts.safe, 0.25);                                  // safe inset from trim edge
  const coverW = num(opts.coverW, 0);                                 // Blurb's exact final width (optional)
  // Panels are fixed per cover-type/paper: derive from Blurb's coverW+spine when given,
  // else use the Standard-Trade default.
  const panelW = coverW > 0 ? (coverW - 2 * bleed - spineW) / 2 : num(opts.panelW || process.env.PANEL_W, 8.319);
  const trimW = 2 * panelW + spineW;         // total trim (spread) width
  const mediaW = coverW > 0 ? coverW : trimW + 2 * bleed;  // final exported PDF width
  const backW = bleed + panelW;              // back panel incl. outer bleed
  const spineLeft = bleed + panelW;          // spine starts after the back panel
  const frontLeft = spineLeft + spineW;      // front starts after the spine
  const frontW = mediaW - frontLeft;         // front incl. outer bleed
  return {
    name: 'cover', suffix: '.cover',
    mediaW, mediaH, bleed, spineW, safe, panelW, trimW,
    mediaSize: `${inch(mediaW)} ${inch(mediaH)}`,
    backW, spineLeft, frontLeft, frontW,
  };
}

module.exports = { getProfile, blurbCover, inch };
