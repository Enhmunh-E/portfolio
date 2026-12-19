// Full-screen, low-opacity Game of Life backdrop.
// One canvas pixel = one cell; CSS scales it up with `image-rendering: pixelated`.
import { LifeGrid } from './life.js';

const CELL = 7; // css px per cell
const TICK = 115; // ms per generation

export function startLifeBackground(canvas, { reduced = false } = {}) {
  const ctx = canvas.getContext('2d');
  let grid, img, trail, lastW = 0, lastH = 0;

  function build() {
    const w = Math.ceil(innerWidth / CELL);
    const h = Math.ceil(innerHeight / CELL);
    grid = new LifeGrid(w, h, 0.14);
    canvas.width = w;
    canvas.height = h;
    img = ctx.createImageData(w, h);
    trail = new Float32Array(w * h);
    lastW = innerWidth;
    lastH = innerHeight;
    draw();
  }

  function draw() {
    const { cells, age } = grid;
    const d = img.data;
    for (let i = 0, o = 0; i < cells.length; i++, o += 4) {
      if (cells[i]) {
        trail[i] = 1;
        const young = age[i] < 3;
        d[o] = young ? 170 : 92;
        d[o + 1] = young ? 232 : 158;
        d[o + 2] = young ? 196 : 126;
        d[o + 3] = young ? 255 : 200;
      } else {
        const t = (trail[i] *= 0.82);
        d[o] = 46;
        d[o + 1] = 96;
        d[o + 2] = 78;
        d[o + 3] = t > 0.02 ? t * 120 : 0;
      }
    }
    ctx.putImageData(img, 0, 0);
  }

  build();

  // interaction: the cursor leaves a wake of new life
  let lastSeed = 0;
  addEventListener(
    'pointermove',
    (e) => {
      const now = performance.now();
      if (now - lastSeed < 40) return;
      lastSeed = now;
      grid.seed((e.clientX / CELL) | 0, (e.clientY / CELL) | 0, 1, 0.45);
    },
    { passive: true }
  );
  addEventListener('pointerdown', (e) => {
    if (e.target.closest('a,button,input,canvas.voxel')) return;
    grid.stamp('acorn', (e.clientX / CELL) | 0, (e.clientY / CELL) | 0);
  });

  let rt;
  addEventListener('resize', () => {
    clearTimeout(rt);
    rt = setTimeout(() => {
      // ignore mobile URL-bar height jitter
      if (innerWidth !== lastW || Math.abs(innerHeight - lastH) > 140) build();
    }, 200);
  });

  if (reduced) return { get gen() { return grid.gen; } };

  let acc = 0, prev = performance.now();
  function loop(now) {
    requestAnimationFrame(loop);
    if (document.hidden) { prev = now; return; }
    acc += now - prev;
    prev = now;
    if (acc < TICK) return;
    acc = Math.min(acc - TICK, TICK);
    grid.step();
    draw();
  }
  requestAnimationFrame(loop);

  return { get gen() { return grid.gen; } };
}
