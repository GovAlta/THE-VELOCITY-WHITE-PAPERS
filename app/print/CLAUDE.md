# Velocity White Papers — corpus print engine

Lives at `app/print/` in the Velocity White Papers repo, beside the site (`app/site/`). Merged from the separate `Whitepaper-print-edition` project on 2026-10-11; that project's git history held only an unrelated template and was not kept.

A print engine that loads the **entire Velocity White Papers corpus** from the separate
whitepaper site and renders it as a comprehensive, print-ready PDF — every paper plus
appendices — using the Government of Alberta design system. One PDF is produced per locale
listed in the site's `site.json` (English, French and Spanish as of October 2026).

The engine is a renderer only. It reads content **dynamically** from the whitepaper site
and never writes to it. To change what the PDF says, edit the whitepaper source; rerun here.

## Build

```
npm install            # once (downloads Chromium for Puppeteer; on the SHELL sandbox run
                       #   `npx puppeteer browsers install chrome` if the download was skipped)
npm run build          # digital: output/velocity-whitepapers.en.pdf and …fr.pdf
npm run build:blurb    # Blurb interior (8.125×10.25): …en.blurb.pdf and …fr.blurb.pdf
npm run build:press    # generic crop-marked proof interior: …en.press.pdf / …fr.press.pdf
npm run build:covers   # Blurb hardcover wrap: …en.cover.pdf and …fr.cover.pdf
npm run build:print    # Blurb package: covers + blurb interior (front cover dropped)
```

Single locale: `npm run build:en` / `build:fr` (digital), `build:blurb:en/fr`,
`build:press:en/fr`, `build:covers:en/fr`. **Upload to Blurb:** the `.blurb` interior +
the `.cover` spread. The `.press` interior is a self-trim proof, not for Blurb.
`npm run html` writes the intermediate HTML to `output/_corpus.<locale>.html` without
launching Chromium (fast iteration on markup/CSS). `npm run clean` clears `output/`.
`npm run preview -- <locale> <pages>` rasterizes pages of a built PDF to `output/preview/`
to proof page breaks (e.g. `npm run preview -- en 1-12 40`; needs the dev deps).

If a target PDF is open in a viewer it locks the file; the renderer then writes
`…-1.pdf` and warns. Close the viewer to write the canonical name.

## Volume 1 print files

`output/volume-1-2026-06/` holds the June 2026 Volume 1 files as shipped (21 papers, EN and FR; digital, Blurb, press and cover PDFs). Rebuilds write to `output/` and never touch that folder. `output/` is gitignored.

**Before a cover build:** `cover-spines.json` has no `es` entry, and its `fr` entry is marked stale. The cover build errors for a locale without a spine width rather than guessing. Get the Blurb calculator's spine width for the current page count of each locale first.

## Output profiles

`scripts/lib/print-profile.js` defines the output geometry; add new export targets there.

- **digital** (default) — US-Letter (8.5×11in) PDF for screen and office printing.
- **blurb** (`--profile=blurb`) — the **Blurb interior block you upload**, to Blurb's exact
  8x10 Hardcover page spec: every page **8.125×10.25in** (trim 8.0×10.0 + 0.125 bleed), **no
  crop marks** (Blurb trims). Drops the front cover, pads **2 blank leaves at the front and
  back** (`blankPad` count per side; press uses 1), enforces an even page count, and forces the
  exact page size in points (Chromium's page.pdf is ~0.12pt off, which Blurb rejects). `.blurb` suffix.
- **press** (`--profile=press`) — the perfect-bound **interior block**. An oversized sheet
  (8.75×11.25in) carrying 0.125in bleed and crop marks; trims down to a sub-Letter booklet
  (default **8.0×10.5in**, override with `TRIM_W`/`TRIM_H`/`BLEED` env vars). Full-bleed art
  runs to the bleed box; crop marks sit in the slug at the trim corners. The press profile
  sets `dropCovers`, so the interior **omits the front-cover page** — the physical hardcover
  carries it. It pads a blank endpaper at the start and end, and enforces an **even page
  count** (appends one more blank leaf if odd — perfect binding requires it). `.press` suffix,
  so the digital PDF is never overwritten.
- **cover** (`scripts/render-cover.js`) — the Blurb wrap-around **hardcover** spread
  (back | spine | front) as one full-bleed page, NO crop marks (Blurb trims and adds the
  ISBN/barcode). Dimensions come verbatim from `blurb-specification/` via `blurbCover()` in
  `print-profile.js` (8x10 Hardcover, ImageWrap, 236pp → 18.347×10.986in, 1.236in spine).
  Front = hero + title + "Volume N · Papers 1–21" + year; spine = vertical title + "Vol. N"
  with the year at the foot; back = centred white Alberta signature (Blurb adds the
  ISBN/barcode itself). `VOLUME`/`YEAR` env vars override. Defaults are Blurb's calculator
  output for this project — 8x10 Hardcover, ImageWrap, **Standard Trade Paper**, 258pp →
  18.069×10.861in, spine 0.819, panel 8.319, height 10.861 (Premium paper has different panel
  /height). The **spine scales with page count** (panel + height are fixed per paper), so spine
  widths are **data-driven, not hardcoded**: maintained per locale in **`cover-spines.json`**
  (update when the page count changes — copy Blurb's "Gutter / Spine" width). The build
  **requires** a spine per locale and errors if missing rather than guessing. Override per build
  with `SPINE_W_EN` / `SPINE_W_FR`; for a different paper/trim, give Blurb's exact final cover
  `COVER_W_*` / `COVER_H_*` (COVER_W then derives the panel). Page size is forced to exact point
  dimensions in post-processing. `.cover` suffix.

Crop marks (press) repeat on every page by two mechanisms: flowing pages use SVG images in
the `@page` corner margin boxes; full-bleed divider pages (which have no page margin) draw
the marks as an in-element overlay inside the sheet. Both share one geometry in
`print-profile.js` (margin-box backgrounds fill solid in Chromium, and `position:fixed`
only paints the first page here, so neither is used).

`npm run build:print` produces the complete print package: covers for both locales, then the
press interiors (with covers dropped). Run it whenever the cover art or page count changes.

## Source of truth (read-only)

`WHITEPAPER_SRC` defaults to `../site` (the site in this same repo, `app/site`) and is overridable by the `WHITEPAPER_SRC` env var. The engine reads, never writes:

- `data/order.json` — the inclusion list + canonical order. **This drives the build:** every
  id listed (in order) becomes a paper in the PDF. Add a paper to `order.json` + `papers.json`
  + a body file and it appears automatically — no code change here.
- `data/papers.json` — inventory + `i18n.fr` titles/subtitles/abstracts.
- `data/papers/<id>.<locale>.json` — paper bodies (`hero_image`, `sections`, `blocks[]`).
- `data/site.json` — bilingual UI strings, locale list, sequence format.
- `data/pages/about.<locale>.json`, `data/pages/resources.<locale>.json`, `data/repos.json`
  — appendix content.
- `public/images/<id>/<locale>/…` — paper imagery. Resolution prefers `…-upscale.jpg`, then
  the shipped `.jpg`, then `.source.png` (`resolveOne` in `config.js`); `fr` falls back to `en`.
  Missing images render a placeholder, never fail.
- `public/images/covers/<locale>/hero.jpg` (+ `hero-upscale.jpg`) — the print **cover** art,
  separate from the paper heroes. The cover generator always sources from here.

## How it fits together

- `scripts/lib/config.js` — resolves `WHITEPAPER_SRC` and the read-only paths; `imgUrl(src)`
  turns a JSON image `src` into an absolute `file://` URL.
- `scripts/lib/corpus.js` — `loadCorpus(locale)` assembles the normalized in-memory model
  (`{ ui, papers:[…blocks], appendices }`). Skips ids not in `order.json`; for `fr` falls
  back to the English body (with a "translation forthcoming" note) when a locale body is a
  placeholder.
- `scripts/lib/md-inline.js` — converts the bodies' lightweight markdown (`**bold**`,
  `*italic*`, `[label](href)`, blank-line paragraphs) to safe inline HTML.
- `scripts/lib/corpus-html.js` — the renderer. Builds one flowing HTML document per locale:
  cover → credits → contents → per paper (full-bleed hero divider + flowing body) →
  About / Repositories / Resources appendices. One render function per block type
  (`dropcap_paragraph, paragraph, section_heading, keystat, figure, pullquote, table,
  tag_row, related, youtube`). Web-only content (interactive `canvas:`/`sim:` figures,
  YouTube) renders as a static captioned panel linking to the live version.
- `scripts/render-corpus.js` — builds the HTML and drives Puppeteer `page.pdf` per locale.
- `scripts/lib/cover-html.js` + `scripts/render-cover.js` — build and render the Blurb
  hardcover spread (back | spine | front) per locale, reusing the tokens and branding.

## Design system

`design-system/design-tokens.json` is the single source of colour, type, spacing and
geometry; `scripts/lib/tokens.js` resolves it (`T`, `col`, `type`, `px`). The Alberta
wordmark lives in `assets/branding/`. No colour or size literals belong outside the tokens
— the renderer composes its CSS from them.

Fonts are embedded from local **static** weights (`@fontsource/archivo`,
`@fontsource/ibm-plex-mono`) via `@font-face` (`fontFaceCss()` in `config.js`) — not the
Google-Fonts CDN. The CDN serves Archivo as a *variable* font, which Chromium embeds as an
oddly-named instance ("Archivo-SemiBold-Thin") that Blurb's preflight flags as non-embedded;
static weights embed clean subsets.

## Page model

The document **flows** and Chromium paginates it into US-Letter pages (`@page` size +
margins; running header = current paper title via CSS named strings; footer = page number).
This differs from a fixed one-page-per-screen model: paper bodies are long-form and break
across pages automatically. Cover and per-paper divider pages are full-bleed and forced onto
their own sheets. Figures, tables, keystats, and pullquotes use `break-inside: avoid`.

If a future Chromium drops CSS `@page` margin-box support, swap the running header/footer to
Puppeteer's `displayHeaderFooter` templates in `render-corpus.js` (the body still renders).

**Density pass** (`densifyFigures` in `render-corpus.js`): before rendering, the page is
measured at the true print content width and each paper body's pagination is simulated. When
an image figure would bump to the next page leaving a gap, its image is shrunk just enough
(down to a floor of 85% — `DENSIFY_FLOOR`, max ~15% reduction) to pop it onto the prior page,
increasing density. Figures stay `break-inside: avoid`, so an image and its title/caption
never split regardless of the chosen scale, and figures that need more than ~15% are left
alone (never made too small). Disable with `DENSIFY=0`. Step-flow ("list") figures break
across pages between steps like tables; image figures never split.

## Standing rules

- Content in the whitepaper JSON, branding from tokens. This project is a renderer.
- Never modify the whitepaper source (`WHITEPAPER_SRC`). Read only.
- Multilingual by construction: every locale renders from the same code path; FR text
  comes from `<id>.fr.json`, `papers.json` `i18n.fr`, `site.json` `i18n.fr`, `*.fr.json`,
  and the `.fr` fields of `repos.json`.
- Degrade gracefully: a missing image, body, or appendix yields a placeholder/skip, never a
  failed build.
