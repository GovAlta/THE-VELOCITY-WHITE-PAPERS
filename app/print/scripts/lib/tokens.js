'use strict';
// Loads design-tokens.json and exposes resolved colours, type and geometry.
// Scripts must read styling ONLY from here. No colour or size literals elsewhere.

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
const TOKENS_PATH = path.join(ROOT, 'design-system', 'design-tokens.json');

const T = JSON.parse(fs.readFileSync(TOKENS_PATH, 'utf8'));

// Resolve a colour reference: a raw value ('#...', 'rgba(...)') or a dotted path
// into tokens.color (e.g. 'abBlue.800', 'brandPrimary', 'text.body', 'grey.100').
function col(ref) {
  if (ref == null) return 'inherit';
  if (typeof ref === 'string' && (ref.startsWith('#') || ref.startsWith('rgb') || ref === 'transparent' || ref === 'inherit')) {
    return ref;
  }
  const parts = String(ref).split('.');
  let node = T.color;
  for (const p of parts) {
    if (node && Object.prototype.hasOwnProperty.call(node, p)) node = node[p];
    else { node = undefined; break; }
  }
  if (typeof node === 'string') return node;
  // allow shorthand for nested scales, e.g. 'abBlue' falls through unresolved
  throw new Error(`Unknown colour token: ${ref}`);
}

// Type entry by role name (display, h1, pageTitle, sectionHeading, lead, body, ...).
function type(role) {
  const t = T.type[role];
  if (!t) throw new Error(`Unknown type role: ${role}`);
  return t;
}

const PT_TO_PX = 4 / 3; // 96dpi
const px = (pt) => Math.round(pt * PT_TO_PX * 100) / 100;

module.exports = { T, col, type, px, ROOT, PT_TO_PX };
