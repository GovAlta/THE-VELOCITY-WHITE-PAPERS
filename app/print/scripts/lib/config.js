'use strict';
// Resolves the (read-only) Velocity White Papers source tree and exposes the
// paths and the image-URL helper the corpus loader and renderer depend on.
// The source project is never written to; everything here is read-only.

const fs = require('fs');
const path = require('path');
const { ROOT } = require('./tokens');

// The whitepaper site is the sibling app/site folder in this repo; override
// with WHITEPAPER_SRC to render another checkout.
const DEFAULT_SRC = path.join(ROOT, '..', 'site');
const WHITEPAPER_SRC = path.resolve(process.env.WHITEPAPER_SRC || DEFAULT_SRC);

const DATA = path.join(WHITEPAPER_SRC, 'data');
const PAPERS_DIR = path.join(DATA, 'papers');
const PAGES_DIR = path.join(DATA, 'pages');
const PUBLIC_DIR = path.join(WHITEPAPER_SRC, 'public');

const OUT_DIR = path.join(ROOT, 'output');

// Turn an absolute file path into a file:// URL Chromium can load.
function fileUrl(absPath) {
  let p = absPath.replace(/\\/g, '/').replace(/ /g, '%20');
  if (!p.startsWith('/')) p = '/' + p;
  return 'file://' + p;
}

// Resolve a relative image path on disk, preferring the shipped .jpg and falling
// back to the high-res .source.png / .png sibling. Returns an absolute path or null.
function resolveOne(rel) {
  const abs = path.join(WHITEPAPER_SRC, rel.replace(/^\/+/, ''));
  // Prefer an upscaled sibling (…/hero.jpg → …/hero-upscale.jpg) for the highest-quality
  // print image, then the shipped .jpg, then the high-res .source.png, then a plain .png.
  const upscale = abs.replace(/(\.[^./\\]+)$/, '-upscale.jpg');
  if (upscale !== abs && fs.existsSync(upscale)) return upscale;
  if (fs.existsSync(abs)) return abs;
  const srcPng = abs.replace(/\.jpe?g$/i, '.source.png');
  if (srcPng !== abs && fs.existsSync(srcPng)) return srcPng;
  const png = abs.replace(/\.jpe?g$/i, '.png');
  if (png !== abs && fs.existsSync(png)) return png;
  return null;
}

// Resolve an image `src` from the JSON (e.g. "public/images/cux4h/en/fig-1-1.jpg")
// to an absolute file:// URL inside the whitepaper source. Images are not
// translated, so a missing French asset (…/fr/…) falls back to its English
// sibling (…/en/…). Returns null when nothing is on disk (renderer draws a placeholder).
function imgUrl(src) {
  if (!src || typeof src !== 'string') return null;
  const rel = src.replace(/^\/+/, '');
  let hit = resolveOne(rel);
  if (!hit && /\/fr\//.test(rel)) hit = resolveOne(rel.replace('/fr/', '/en/'));
  return hit ? fileUrl(hit) : null;
}

// Wordmark from this project's branding assets (the design system the corpus reuses).
function brandingUrl(file) {
  return fileUrl(path.join(ROOT, 'assets', 'branding', file));
}

function readJson(absPath) {
  return JSON.parse(fs.readFileSync(absPath, 'utf8'));
}

// Local @font-face CSS for the static Archivo + IBM Plex Mono weights we use.
// Embedding STATIC weights (not the Google-Fonts variable font) makes Chromium embed
// clean, properly-named subsets — Blurb's preflight rejects the variable-instance
// fonts the CDN serves ("Archivo-SemiBold-Thin", non-embedded).
const FONT_FACES = [
  ['Archivo', 400, '@fontsource/archivo', 'archivo-latin-400-normal.woff2'],
  ['Archivo', 600, '@fontsource/archivo', 'archivo-latin-600-normal.woff2'],
  ['Archivo', 700, '@fontsource/archivo', 'archivo-latin-700-normal.woff2'],
  ['Archivo', 800, '@fontsource/archivo', 'archivo-latin-800-normal.woff2'],
  ['IBM Plex Mono', 400, '@fontsource/ibm-plex-mono', 'ibm-plex-mono-latin-400-normal.woff2'],
  ['IBM Plex Mono', 600, '@fontsource/ibm-plex-mono', 'ibm-plex-mono-latin-600-normal.woff2'],
];
function fontFaceCss() {
  return FONT_FACES.map(([family, weight, pkg, file]) => {
    const abs = path.join(ROOT, 'node_modules', pkg, 'files', file);
    if (!fs.existsSync(abs)) return '';
    return `@font-face{font-family:'${family}';font-style:normal;font-weight:${weight};`
      + `font-display:block;src:url('${fileUrl(abs)}') format('woff2');}`;
  }).join('\n');
}

module.exports = {
  ROOT, WHITEPAPER_SRC, DATA, PAPERS_DIR, PAGES_DIR, PUBLIC_DIR, OUT_DIR,
  fileUrl, imgUrl, brandingUrl, readJson, fontFaceCss,
};
