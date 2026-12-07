'use strict';
// The whitepaper bodies use lightweight markdown inside text fields:
//   **bold**, *italic*, [label](href)   and  \n\n paragraph breaks.
// This converts a single text field to safe inline HTML (one <p> per \n\n block),
// reusing the design system's escaper and print link colour.

const { esc } = require('./inline');
const { col } = require('./tokens');

const LINK = col('link.print');

// Inline spans only (no paragraph splitting): escape, then re-introduce the
// small set of supported markdown as HTML.
function mdSpans(text) {
  let s = esc(String(text == null ? '' : text));
  // Links: [label](href). Label may contain already-escaped text; href is escaped.
  s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, label, href) =>
    `<a href="${esc(href)}" style="color:${LINK};text-decoration:none;border-bottom:1px solid ${LINK};">${label}</a>`);
  // Bold then italic. Bold uses ** so it must run before single-* italic.
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  s = s.replace(/(^|[^*])\*([^*]+)\*/g, '$1<em>$2</em>');
  return s;
}

// Full text field -> one or more <p> blocks (paragraphs split on blank lines,
// single newlines become <br>). `cls`/`style` apply to each paragraph.
function mdParagraphs(text, { cls = '', style = '' } = {}) {
  const blocks = String(text == null ? '' : text).split(/\n{2,}/).map((b) => b.trim()).filter(Boolean);
  const attr = `${cls ? ` class="${cls}"` : ''}${style ? ` style="${style}"` : ''}`;
  return blocks.map((b) => `<p${attr}>${mdSpans(b).replace(/\n/g, '<br>')}</p>`).join('');
}

module.exports = { mdSpans, mdParagraphs };
