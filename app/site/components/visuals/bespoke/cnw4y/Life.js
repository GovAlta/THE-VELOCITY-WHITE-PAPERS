/* cnw4y:life — Conway's Game of Life, playable in the page. For a reader who has never seen the game:
   press play, watch a gun send out travelers, draw cells with the pointer, or load another pattern.
   Self-contained: a canvas, no libraries. The rules run in this file (a live cell with two or three live
   neighbours survives; a dead cell with exactly three live neighbours comes alive; every other cell is dead).
   Reader-visible strings come from the figure's chart.labels in the paper JSON, with English fallbacks.
   The simulation pauses when it is off screen, and starts paused for a reader who prefers reduced motion. */

(function () {
  const W = window;
  const COLS = 72, ROWS = 40, CREAM = '#F7F4ED', NAVY = '#1A3A6E', RUST = '#C2491A', LINE = 'rgba(26,58,110,0.10)';
  const rle = (s) => { const cells = []; let x = 0, y = 0, n = ''; for (const c of s) { if (/\d/.test(c)) n += c; else { const k = Number(n || 1); n = ''; if (c === 'b') x += k; else if (c === 'o') { for (let i = 0; i < k; i++) cells.push([x + i, y]); x += k; } else if (c === '$') { y += k; x = 0; } } } return cells; };
  const PATTERNS = {
    gun:    { at: [2, 3],   cells: rle('24bo11b$22bobo11b$12b2o6b2o12b2o$11bo3bo4b2o12b2o$2o8bo5bo3b2o14b$2o8bo3bob2o4bobo11b$10bo5bo7bo11b$11bo3bo20b$12b2o!') },
    glider: { at: [4, 4],   cells: rle('bo$2bo$3o!') },
    block:  { at: [35, 19], cells: rle('2o$2o!') },
    blinker:{ at: [34, 19], cells: rle('3o!') },
    pulsar: { at: [29, 13], cells: rle('2b3o3b3o2b2$o4bobo4bo$o4bobo4bo$o4bobo4bo$2b3o3b3o2b2$2b3o3b3o2b2$o4bobo4bo$o4bobo4bo$o4bobo4bo2$2b3o3b3o!') },
    rpent:  { at: [34, 18], cells: rle('b2o$2o$bo!') },
    dies:   { at: [34, 18], cells: rle('o$bo$2bo!') },
  };
  const DEF = {
    play: 'Play', pause: 'Pause', step: 'Step', clear: 'Clear', random: 'Random', speed: 'Speed', pattern: 'Pattern',
    generation: 'Generation', alive: 'Live cells',
    canvas: 'A grid of cells running Conway\'s Game of Life. Use the buttons to play, pause or step, and click or drag on the grid to draw cells.',
    hint: 'Click or drag on the grid to bring cells to life or remove them.',
    rules: 'The rules: a live cell with two or three live neighbours stays alive. A dead cell with exactly three live neighbours comes alive. Every other cell dies or stays dead.',
    p_gun: 'A gun (runs like an engine)', p_glider: 'A traveler (the glider)', p_block: 'An inert pattern (the block)', p_blinker: 'A repeating pattern (the blinker)',
    p_pulsar: 'A larger repeating pattern (the pulsar)', p_rpent: 'Five cells that grow for a long time', p_dies: 'A pattern that dies out',
  };
  if (!document.getElementById('cnw4y-life-css')) {
    const st = document.createElement('style'); st.id = 'cnw4y-life-css';
    st.textContent = `
.cnw-life{margin:10px 0 4px}
.cnw-life canvas{display:block;width:100%;height:auto;border:1px solid rgba(26,58,110,.45);border-radius:6px;background:${CREAM};touch-action:none;cursor:crosshair}
.cnw-life .bar{display:flex;flex-wrap:wrap;gap:8px 10px;align-items:center;margin-top:10px;font:14px/1.3 system-ui,-apple-system,"Segoe UI",sans-serif}
.cnw-life button,.cnw-life select{font:inherit;padding:6px 12px;border:1px solid ${NAVY};border-radius:6px;background:#fff;color:${NAVY};cursor:pointer}
.cnw-life button.primary{background:${NAVY};color:#fff}
.cnw-life button:focus-visible,.cnw-life select:focus-visible,.cnw-life input:focus-visible{outline:3px solid ${RUST};outline-offset:2px}
.cnw-life label{display:inline-flex;align-items:center;gap:6px;color:#14181F;max-width:100%;min-width:0}
.cnw-life select{min-width:0;max-width:100%;flex:1 1 auto}
.cnw-life .count{margin-left:auto;color:#14181F;font-variant-numeric:tabular-nums}
.cnw-life .note{margin:8px 0 0;font:13.5px/1.45 system-ui,-apple-system,"Segoe UI",sans-serif;color:#3b4350}
@media (hover:none){.cnw-life button,.cnw-life select{min-height:44px;min-width:44px}}
@media (max-width:560px){.cnw-life .count{margin-left:0;width:100%}}`;
    document.head.appendChild(st);
  }

  W.VWComponents = W.VWComponents || {};
  W.VWComponents['cnw4y-life'] = {
    props: { kind: { type: String, default: '' }, labels: { type: Object, default: () => ({}) }, start: { type: String, default: 'gun' } },
    data() { return { running: false, gen: 0, alive: 0, speed: 10, pattern: this.start, uid: 'cnwlife-' + Math.random().toString(36).slice(2, 8) }; },
    computed: {
      t() { return Object.assign({}, DEF, this.labels || {}); },
      options() { return Object.keys(PATTERNS).map((k) => ({ k, label: this.t['p_' + k] || k })); },
    },
    mounted() {
      this.grid = new Uint8Array(COLS * ROWS); this.next = new Uint8Array(COLS * ROWS);
      this.ctx = this.$refs.cv.getContext('2d'); this.load(this.pattern);
      this.onResize = () => this.fit(); W.addEventListener('resize', this.onResize); this.fit();
      this.visible = true;
      if ('IntersectionObserver' in W) { this.io = new IntersectionObserver((es) => { this.visible = es[0].isIntersecting; }); this.io.observe(this.$el); }
      const reduce = W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches;
      this.last = 0; this.acc = 0;
      const loop = (ts) => { this.raf = requestAnimationFrame(loop); if (!this.running || !this.visible) { this.last = ts; return; }
        this.acc += ts - (this.last || ts); this.last = ts; const every = 1000 / this.speed; let n = 0;
        while (this.acc >= every && n < 4) { this.tick(); this.acc -= every; n++; } if (n) { if (this.acc > every) this.acc = 0; this.draw(); } };
      this.raf = requestAnimationFrame(loop);
      if (!reduce) this.running = true;
    },
    beforeUnmount() { cancelAnimationFrame(this.raf); W.removeEventListener('resize', this.onResize); if (this.io) this.io.disconnect(); },
    methods: {
      fit() { const cv = this.$refs.cv; if (!cv) return; const w = Math.max(280, Math.floor(cv.clientWidth || this.$el.clientWidth || 720)); const dpr = Math.min(2, W.devicePixelRatio || 1);
        this.cell = w / COLS; cv.width = Math.round(w * dpr); cv.height = Math.round(this.cell * ROWS * dpr); this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0); this.draw(); },
      load(k) { const p = PATTERNS[k] || PATTERNS.gun; this.grid.fill(0); for (const [x, y] of p.cells) { const gx = x + p.at[0], gy = y + p.at[1]; if (gx < COLS && gy < ROWS) this.grid[gy * COLS + gx] = 1; } this.gen = 0; this.count(); if (this.ctx && this.cell) this.draw(); },
      count() { let a = 0; for (let i = 0; i < this.grid.length; i++) a += this.grid[i]; this.alive = a; },
      tick() { const g = this.grid, nx = this.next; let alive = 0;
        for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) { let c = 0;
          for (let dy = -1; dy <= 1; dy++) { const yy = y + dy; if (yy < 0 || yy >= ROWS) continue; for (let dx = -1; dx <= 1; dx++) { if (!dx && !dy) continue; const xx = x + dx; if (xx < 0 || xx >= COLS) continue; c += g[yy * COLS + xx]; } }
          const i = y * COLS + x, v = (c === 3 || (c === 2 && g[i])) ? 1 : 0; nx[i] = v; alive += v; }
        this.grid = nx; this.next = g; this.gen++; this.alive = alive; },
      draw() { const c = this.ctx, s = this.cell; if (!c || !s) return; const w = s * COLS, h = s * ROWS;
        c.fillStyle = CREAM; c.fillRect(0, 0, w, h);
        if (s >= 6) { c.strokeStyle = LINE; c.lineWidth = 1; c.beginPath(); for (let x = 1; x < COLS; x++) { c.moveTo(Math.round(x * s) + 0.5, 0); c.lineTo(Math.round(x * s) + 0.5, h); } for (let y = 1; y < ROWS; y++) { c.moveTo(0, Math.round(y * s) + 0.5); c.lineTo(w, Math.round(y * s) + 0.5); } c.stroke(); }
        c.fillStyle = NAVY; const pad = s >= 6 ? 1 : 0; const g = this.grid;
        for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (g[y * COLS + x]) c.fillRect(x * s + pad, y * s + pad, s - 2 * pad, s - 2 * pad); },
      toggle() { this.running = !this.running; if (W.VWA11y && W.VWA11y.announce) W.VWA11y.announce(this.running ? this.t.play : this.t.pause); },
      stepOnce() { this.running = false; this.tick(); this.draw(); },
      clear() { this.running = false; this.grid.fill(0); this.gen = 0; this.alive = 0; this.draw(); },
      random() { for (let i = 0; i < this.grid.length; i++) this.grid[i] = Math.random() < 0.28 ? 1 : 0; this.gen = 0; this.count(); this.draw(); },
      pick() { this.load(this.pattern); },
      cellAt(e) { const r = this.$refs.cv.getBoundingClientRect(); const x = Math.floor((e.clientX - r.left) / (r.width / COLS)), y = Math.floor((e.clientY - r.top) / (r.height / ROWS)); return (x < 0 || y < 0 || x >= COLS || y >= ROWS) ? -1 : y * COLS + x; },
      down(e) { const i = this.cellAt(e); if (i < 0) return; this.paint = this.grid[i] ? 0 : 1; this.drawing = true; this.grid[i] = this.paint; this.count(); this.draw(); try { this.$refs.cv.setPointerCapture(e.pointerId); } catch (_) {} },
      move(e) { if (!this.drawing) return; const i = this.cellAt(e); if (i < 0 || this.grid[i] === this.paint) return; this.grid[i] = this.paint; this.count(); this.draw(); },
      up() { this.drawing = false; },
    },
    template: `
      <div class="cnw-life">
        <canvas ref="cv" role="img" :aria-label="t.canvas" @pointerdown.prevent="down" @pointermove="move" @pointerup="up" @pointercancel="up" @pointerleave="up"></canvas>
        <div class="bar">
          <button type="button" class="primary" @click="toggle" :aria-pressed="running ? 'true' : 'false'">{{ running ? t.pause : t.play }}</button>
          <button type="button" @click="stepOnce">{{ t.step }}</button>
          <label :for="uid + '-p'">{{ t.pattern }}
            <select :id="uid + '-p'" v-model="pattern" @change="pick"><option v-for="o in options" :key="o.k" :value="o.k">{{ o.label }}</option></select>
          </label>
          <button type="button" @click="random">{{ t.random }}</button>
          <button type="button" @click="clear">{{ t.clear }}</button>
          <label :for="uid + '-s'">{{ t.speed }}
            <input :id="uid + '-s'" type="range" min="2" max="30" step="1" v-model.number="speed" />
          </label>
          <span class="count" aria-live="off">{{ t.generation }} {{ gen }} · {{ t.alive }} {{ alive }}</span>
        </div>
        <p class="note">{{ t.rules }} {{ t.hint }}</p>
      </div>`,
  };
  if (W.VWVisuals && W.VWVisuals.registerBespoke) W.VWVisuals.registerBespoke('cnw4y', 'life', 'cnw4y-life');
})();
