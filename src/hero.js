// Hero controller: one Life simulation, two renderers (voxel / ascii).
import { LifeGrid } from './life.js';
import { createAscii } from './ascii.js';

const N = 36;
const TICK = 170;

export async function createHero({ stage, asciiCanvas, hud, reduced, onBackend }) {
  const grid = new LifeGrid(N, N, 0.3);
  const heights = new Float32Array(N * N);
  const view = { rot: Math.PI * 0.12, mx: 0, my: 0, tmx: 0, tmy: 0 };
  const state = { grid, heights, view, hover: -1 };

  const ascii = createAscii(asciiCanvas, state);
  let voxel = null;
  let mode = 'voxel';
  try {
    const { createVoxel } = await import('./voxel.js');
    voxel = await createVoxel(stage, state);
    onBackend(voxel.backend);
  } catch (err) {
    console.warn('[hero] 3D renderer unavailable, using ASCII', err);
    onBackend('Canvas2D');
    mode = 'ascii';
  }

  function setMode(m) {
    if (m === 'voxel' && !voxel) m = 'ascii';
    mode = m;
    stage.dataset.mode = m;
    return m;
  }
  setMode(mode);

  // pointer: parallax + hover + seeding
  let pressed = false;
  const pick = (e) => (mode === 'voxel' && voxel ? voxel.pick(e.clientX, e.clientY) : ascii.pick(e.clientX, e.clientY));
  stage.addEventListener('pointermove', (e) => {
    const r = stage.getBoundingClientRect();
    view.tmx = ((e.clientX - r.left) / r.width) * 2 - 1;
    view.tmy = ((e.clientY - r.top) / r.height) * 2 - 1;
    const cell = pick(e);
    state.hover = cell ? cell[1] * N + cell[0] : -1;
    if (cell && (pressed || Math.random() < 0.35)) grid.seed(cell[0], cell[1], pressed ? 1 : 0, 0.7);
  });
  stage.addEventListener('pointerleave', () => { state.hover = -1; view.tmx = view.tmy = 0; });
  stage.addEventListener('pointerdown', (e) => {
    pressed = true;
    const cell = pick(e);
    if (cell) grid.stamp('rpent', cell[0], cell[1]);
  });
  addEventListener('pointerup', () => (pressed = false));

  // only animate while visible
  let visible = true;
  new IntersectionObserver(([en]) => (visible = en.isIntersecting), { threshold: 0 }).observe(stage);

  let acc = 0, prev = performance.now(), frames = 0, fpsT = 0, fps = 0, asciiAcc = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - prev) / 1000, 0.05);
    prev = now;
    if (!visible || document.hidden) return;

    acc += dt * 1000;
    if (!reduced && acc >= TICK) { acc = 0; grid.step(); }

    const k = 1 - Math.exp(-dt * 7);
    const { cells, age } = grid;
    for (let i = 0; i < heights.length; i++) {
      const target = cells[i] ? 1.1 + Math.min(age[i], 12) * 0.32 : 0.1;
      heights[i] += (target - heights[i]) * k;
    }

    view.mx += (view.tmx - view.mx) * k;
    view.my += (view.tmy - view.my) * k;
    if (!reduced) view.rot += dt * 0.06;
    const rot0 = view.rot;
    view.rot = rot0 + view.mx * 0.35;

    if (mode === 'voxel' && voxel) voxel.render(dt);
    else {
      asciiAcc += dt;
      if (asciiAcc > 1 / 30) { asciiAcc = 0; ascii.render(); }
    }
    view.rot = rot0;

    frames++;
    fpsT += dt;
    if (fpsT > 0.5) {
      fps = Math.round(frames / fpsT);
      frames = 0; fpsT = 0;
      hud.gen.textContent = String(grid.gen).padStart(5, '0');
      hud.pop.textContent = String(grid.pop).padStart(4, '0');
      hud.fps.textContent = fps;
    }
  }
  requestAnimationFrame(frame);

  return { setMode, get mode() { return mode; }, hasVoxel: !!voxel };
}
