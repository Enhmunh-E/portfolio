// Conway's Game of Life (B3/S23) on a toroidal grid, with cell ages
// and self-reseeding so the field never dies out.

const PATTERNS = {
  glider: [[1, 0], [2, 1], [0, 2], [1, 2], [2, 2]],
  lwss: [[1, 0], [4, 0], [0, 1], [0, 2], [4, 2], [0, 3], [1, 3], [2, 3], [3, 3]],
  rpent: [[1, 0], [2, 0], [0, 1], [1, 1], [1, 2]],
  acorn: [[1, 0], [3, 1], [0, 2], [1, 2], [4, 2], [5, 2], [6, 2]],
  diehard: [[6, 0], [0, 1], [1, 1], [1, 2], [5, 2], [6, 2], [7, 2]],
};
const NAMES = Object.keys(PATTERNS);

export class LifeGrid {
  constructor(w, h, density = 0.25) {
    this.w = w;
    this.h = h;
    this.cells = new Uint8Array(w * h);
    this.next = new Uint8Array(w * h);
    this.age = new Uint16Array(w * h);
    this.gen = 0;
    this.pop = 0;
    this.randomize(density);
  }

  randomize(d) {
    for (let i = 0; i < this.cells.length; i++) {
      const v = Math.random() < d ? 1 : 0;
      this.cells[i] = v;
      this.age[i] = v;
    }
    this.count();
  }

  count() {
    let p = 0;
    for (let i = 0; i < this.cells.length; i++) p += this.cells[i];
    this.pop = p;
  }

  step() {
    const { w, h, cells, next, age } = this;
    let pop = 0;
    for (let y = 0; y < h; y++) {
      const ym = ((y - 1 + h) % h) * w;
      const y0 = y * w;
      const yp = ((y + 1) % h) * w;
      for (let x = 0; x < w; x++) {
        const xm = (x - 1 + w) % w;
        const xp = (x + 1) % w;
        const n =
          cells[ym + xm] + cells[ym + x] + cells[ym + xp] +
          cells[y0 + xm] + cells[y0 + xp] +
          cells[yp + xm] + cells[yp + x] + cells[yp + xp];
        const i = y0 + x;
        const alive = cells[i] ? n === 2 || n === 3 : n === 3;
        next[i] = alive ? 1 : 0;
        if (alive) {
          age[i] = cells[i] ? Math.min(age[i] + 1, 65535) : 1;
          pop++;
        } else age[i] = 0;
      }
    }
    this.cells = next;
    this.next = cells;
    this.pop = pop;
    this.gen++;

    // keep it alive: periodic injections + rescue when the field thins out
    const area = w * h;
    if (this.gen % 60 === 0) this.inject();
    if (pop < area * 0.05) for (let k = 0; k < 3; k++) this.inject();
  }

  set(x, y, v = 1) {
    const { w, h } = this;
    const i = (((y % h) + h) % h) * w + (((x % w) + w) % w);
    if (v && !this.cells[i]) this.age[i] = 1;
    if (!v) this.age[i] = 0;
    this.cells[i] = v;
  }

  stamp(name, x, y) {
    const pts = PATTERNS[name] || PATTERNS.glider;
    const fx = Math.random() < 0.5 ? 1 : -1;
    const fy = Math.random() < 0.5 ? 1 : -1;
    const swap = Math.random() < 0.5;
    for (const [px, py] of pts) {
      const a = swap ? py : px;
      const b = swap ? px : py;
      this.set(x + a * fx, y + b * fy, 1);
    }
  }

  inject(name) {
    const n = name || NAMES[(Math.random() * NAMES.length) | 0];
    this.stamp(n, (Math.random() * this.w) | 0, (Math.random() * this.h) | 0);
  }

  // scatter living cells around (x, y) — used for cursor interaction
  seed(x, y, r = 1, p = 0.55) {
    for (let dy = -r; dy <= r; dy++)
      for (let dx = -r; dx <= r; dx++) if (Math.random() < p) this.set(x + dx, y + dy, 1);
  }
}
