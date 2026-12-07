'use strict';
// Inline rich-text model -> HTML. The model is either a plain string or an array
// of runs: { text, b, i, sup, sub, href }. Links use the print link colour.

const { col } = require('./tokens');

function esc(s) {
  return String(s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// Render inline content to an HTML string. linkColor lets callers flip link
// colour on dark backgrounds.
function inlineHtml(content, opts = {}) {
  const linkColor = opts.linkColor || col('link.print');
  if (content == null) return '';
  if (typeof content === 'string') return esc(content);
  if (!Array.isArray(content)) return esc(String(content));
  return content.map((run) => {
    if (run == null) return '';
    if (typeof run === 'string') return esc(run);
    let t = esc(run.text != null ? run.text : '');
    if (run.b) t = `<strong>${t}</strong>`;
    if (run.i) t = `<em>${t}</em>`;
    if (run.sup) t = `<sup>${t}</sup>`;
    if (run.sub) t = `<sub>${t}</sub>`;
    if (run.href) {
      t = `<a href="${esc(run.href)}" style="color:${linkColor};text-decoration:none;border-bottom:1px solid ${linkColor};">${t}</a>`;
    }
    return t;
  }).join('');
}

// Plain-text flatten (for alt text, TOC labels, etc.).
function inlineText(content) {
  if (content == null) return '';
  if (typeof content === 'string') return content;
  if (!Array.isArray(content)) return String(content);
  return content.map((r) => (typeof r === 'string' ? r : (r && r.text) || '')).join('');
}

module.exports = { inlineHtml, inlineText, esc };
