// ASCII renderer for the same hero Life grid: an isometric heightfield
// drawn in monospace characters, snapped to a character grid.

const BODY = ':-=+*#%';

export function createAscii(canvas, state) {
  const { grid, heights, view } = state;
  const N = grid.w;
  const ctx = canvas.getContext('2d');
  let W = 0, H = 0, fs = 12, cw = 7, ch = 12, dpr = 1;
  const order = new Int32Array(N * N);
  const depth = new Float32Array(N * N);
  const sx = new Float32Array(N * N);
  const sy = new Float32Array(N * N);

  function resize() {
    dpr = Math.min(devicePixelRatio, 2);
    W = canvas.clientWidth;
    H = canvas.clientHeight;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    fs = Math.max(10, Math.min(16, W / 70));
    cw = fs * 0.62;
    ch = fs * 1.05;
  }
  resize();
  new ResizeObserver(resize).observe(canvas);

  function render() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.font = `500 ${fs}px "JetBrains Mono", monospace`;
    ctx.textBaseline = 'top';

    const k = Math.min(W / (N * 1.55), (H / (N * 0.95)));
    const cx = W * 0.5;
    const cy = H * 0.4;
    const cos = Math.cos(view.rot), sin = Math.sin(view.rot);
    const half = N / 2 - 0.5;
    const tilt = 0.5 + view.my * 0.04;

    for (let i = 0; i < N * N; i++) {
      const x = (i % N) - half;
      const z = ((i / N) | 0) - half;
      const rx = x * cos + z * sin;
      const rz = -x * sin + z * cos;
      sx[i] = cx + (rx - rz) * k * 0.98;
      sy[i] = cy + (rx + rz) * k * tilt * 0.98;
      depth[i] = rx + rz;
      order[i] = i;
    }
    order.sort((a, b) => depth[a] - depth[b]);

    const { cells, age } = grid;
    for (let n = 0; n < order.length; n++) {
      const i = order[n];
      const bx = Math.round(sx[i] / cw) * cw;
      const by = Math.round(sy[i] / ch) * ch;
      const hgt = heights[i];
      const fade = 0.35 + 0.65 * ((depth[i] + N) / (2 * N));

      if (hgt < 0.25) {
        ctx.fillStyle = `rgba(110,150,130,${0.28 * fade})`;
        ctx.fillText('.', bx, by);
        continue;
      }
      const rows = Math.max(1, Math.round((hgt * k * 1.3) / ch));
      const a = age[i];
      const alive = cells[i];
      for (let r = 0; r < rows; r++) {
        const y = by - r * ch;
        const top = r === rows - 1;
        let char, col;
        if (top) {
          char = alive ? (a < 3 ? '@' : '#') : '%';
          col = state.hover === i ? '217,196,143' : alive && a < 4 ? '205,248,222' : '120,200,160';
        } else {
          char = BODY[Math.min(BODY.length - 1, ((r / rows) * BODY.length) | 0)];
          col = '70,140,110';
        }
        ctx.fillStyle = `rgba(${col},${(top ? 0.95 : 0.6) * fade})`;
        ctx.fillText(char, bx, y);
      }
    }
  }

  // invert the projection approximately to find the hovered cell
  function pick(clientX, clientY) {
    const r = canvas.getBoundingClientRect();
    const px = clientX - r.left, py = clientY - r.top;
    let best = -1, bd = Infinity;
    for (let i = 0; i < N * N; i++) {
      const dx = sx[i] - px, dy = sy[i] - py;
      const d = dx * dx + dy * dy;
      if (d < bd) { bd = d; best = i; }
    }
    if (best < 0 || bd > 900) return null;
    return [best % N, (best / N) | 0];
  }

  return { render, pick };
}
