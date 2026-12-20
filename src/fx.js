// Small effects: pixelated image reveals, text scramble, generative thumbnails.
import { LifeGrid } from './life.js';

// ── pixelation ────────────────────────────────────────────────
const off = document.createElement('canvas');
const offCtx = off.getContext('2d');

export function drawPixelated(ctx, img, w, h, block) {
  const sw = Math.max(1, Math.ceil(w / block));
  const sh = Math.max(1, Math.ceil(h / block));
  off.width = sw;
  off.height = sh;
  // object-fit: cover crop
  const ir = img.naturalWidth / img.naturalHeight, r = w / h;
  let sx = 0, sy = 0, iw = img.naturalWidth, ih = img.naturalHeight;
  if (ir > r) { iw = ih * r; sx = (img.naturalWidth - iw) / 2; }
  else { ih = iw / r; sy = (img.naturalHeight - ih) / 4; }
  offCtx.imageSmoothingEnabled = block <= 1;
  offCtx.drawImage(img, sx, sy, iw, ih, 0, 0, sw, sh);
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, w, h);
  ctx.drawImage(off, 0, 0, sw, sh, 0, 0, w, h);
}

const STEPS = [48, 32, 20, 12, 8, 5, 3, 2, 1];
const cache = new Map();
export function loadImage(src) {
  if (!cache.has(src)) {
    cache.set(src, new Promise((res, rej) => {
      const im = new Image();
      im.decoding = 'async';
      im.onload = () => res(im);
      im.onerror = rej;
      im.src = src;
    }));
  }
  return cache.get(src);
}

// Animates block size through STEPS (forward = sharpen). Returns cancel fn.
export function pixelReveal(canvas, img, { reverse = false, to = 1, stepMs = 45 } = {}) {
  const ctx = canvas.getContext('2d');
  const steps = STEPS.filter((s) => s >= to);
  const seq = reverse ? [...steps].reverse() : steps;
  let i = 0, raf, last = 0;
  const w = canvas.width, h = canvas.height;
  function tick(now) {
    if (now - last >= stepMs) {
      last = now;
      drawPixelated(ctx, img, w, h, seq[i] * (w / 360));
      i++;
      if (i >= seq.length) return;
    }
    raf = requestAnimationFrame(tick);
  }
  raf = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(raf);
}

// ── text scramble ─────────────────────────────────────────────
const GLYPHS = '!<>-_\\/[]{}—=+*^?#░▒▓01';
export function scramble(el) {
  if (el._scrambling) return;
  const text = el.dataset.text || (el.dataset.text = el.textContent);
  el._scrambling = true;
  let frame = 0;
  const total = 14;
  const tick = () => {
    let out = '';
    for (let i = 0; i < text.length; i++) {
      const done = frame / total > i / text.length;
      out += done || text[i] === ' ' ? text[i] : GLYPHS[(Math.random() * GLYPHS.length) | 0];
    }
    el.textContent = out;
    if (frame++ < total) requestAnimationFrame(tick);
    else { el.textContent = text; el._scrambling = false; }
  };
  tick();
}

// ── generative thumbnails for the Vibe Lab ───────────────────
export function startThumb(canvas, kind) {
  const ctx = canvas.getContext('2d');
  const W = (canvas.width = 160);
  const H = (canvas.height = 100);
  let visible = false, raf, t = 0;
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible) { cancelAnimationFrame(raf); raf = requestAnimationFrame(loop); }
  }).observe(canvas);

  let draw;
  if (kind === 'life') {
    const g = new LifeGrid(W / 2, H / 2, 0.22);
    const img = ctx.createImageData(W, H);
    let acc = 0;
    draw = () => {
      if (++acc % 5) return;
      g.step();
      const d = img.data;
      for (let y = 0; y < H; y++)
        for (let x = 0; x < W; x++) {
          const i = ((y >> 1) * g.w + (x >> 1));
          const o = (y * W + x) * 4;
          const on = g.cells[i], young = g.age[i] < 3;
          d[o] = on ? (young ? 196 : 63) : 12;
          d[o + 1] = on ? (young ? 245 : 143) : 20;
          d[o + 2] = on ? (young ? 216 : 109) : 17;
          d[o + 3] = 255;
        }
      ctx.putImageData(img, 0, 0);
    };
  } else if (kind === 'lilies') {
    const flowers = Array.from({ length: 220 }, () => ({
      x: Math.random(), z: Math.random(), bloom: 0, ph: Math.random() * 6.28,
    }));
    draw = () => {
      t += 0.016;
      ctx.fillStyle = '#05070a';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = 'rgba(230,230,220,.9)';
      ctx.fillRect(W * 0.78, 14, 6, 6); // moon
      const mx = 0.5 + Math.sin(t * 0.7) * 0.4, mz = 0.55 + Math.cos(t * 0.5) * 0.35;
      for (const f of flowers) {
        const d = Math.hypot(f.x - mx, f.z - mz);
        f.bloom = d < 0.16 ? Math.min(1, f.bloom + 0.08) : Math.max(0, f.bloom - 0.004);
        const persp = 0.35 + f.z * 0.65;
        const px = ((f.x - 0.5) * persp + 0.5) * W;
        const py = H * 0.38 + f.z * H * 0.6 + Math.sin(t * 2 + f.ph) * 0.6;
        const r = 210 + f.bloom * 25, gb = 225 - f.bloom * 190;
        ctx.fillStyle = `rgb(${r | 0},${gb | 0},${(gb * 0.9) | 0})`;
        const sz = persp > 0.7 ? 2 : 1;
        ctx.fillRect(px | 0, py | 0, sz, sz);
      }
    };
  } else if (kind === 'yolka') {
    // tiny ASCII tree: frosty needles, twinkling garland, ruby star, falling snow
    const cols = 32, rows = 13, cw = W / cols, ch = H / rows;
    const LIGHTS = ['#ff4040', '#ffd840', '#40f060', '#4080ff', '#ff8020'];
    const snow = Array.from({ length: 40 }, () => [Math.random() * cols, Math.random() * rows, 0.03 + Math.random() * 0.05]);
    const seeds = Array.from({ length: cols * rows }, () => Math.random());
    draw = () => {
      t += 0.05;
      ctx.fillStyle = '#020719';
      ctx.fillRect(0, 0, W, H);
      ctx.font = '700 8px "JetBrains Mono", monospace';
      ctx.textBaseline = 'top';
      for (let y = 1; y < rows - 1; y++) {
        const half = (y / (rows - 1)) * cols * 0.36;
        for (let x = 0; x < cols; x++) {
          const dx = Math.abs(x - cols / 2 + 0.5);
          if (dx > half) continue;
          const sd = seeds[y * cols + x];
          if (sd < 0.14) {
            ctx.fillStyle = LIGHTS[(sd * 100) % 5 | 0];
            ctx.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(t * 2 + sd * 40));
            ctx.fillText('o', x * cw, y * ch);
          } else {
            const lit = 0.45 + 0.55 * Math.max(0, Math.cos((x - cols / 2) * 0.3 + t * 0.8));
            ctx.fillStyle = `rgb(${(150 + 105 * lit) | 0},${(170 + 85 * lit) | 0},255)`;
            ctx.globalAlpha = 0.5 + 0.5 * lit;
            ctx.fillText('.:*#x+'[(sd * 6) | 0], x * cw, y * ch);
          }
        }
      }
      ctx.globalAlpha = 0.7 + 0.3 * Math.sin(t * 3);
      ctx.fillStyle = '#ff3040';
      ctx.fillText('*', (cols / 2 - 0.5) * cw, 0);
      ctx.globalAlpha = 0.8;
      ctx.fillStyle = '#d8e2ff';
      for (const s of snow) {
        s[1] = (s[1] + s[2]) % rows;
        ctx.fillRect(s[0] * cw, s[1] * ch, 1, 1);
      }
      ctx.globalAlpha = 1;
    };
  } else {
    const chars = ' .:-=+*#%@';
    const cols = 32, rows = 12;
    draw = () => {
      t += 0.05;
      if (((t * 20) | 0) % 2) return;
      ctx.fillStyle = '#0a0e0c';
      ctx.fillRect(0, 0, W, H);
      ctx.font = '8px "JetBrains Mono", monospace';
      ctx.textBaseline = 'top';
      for (let y = 0; y < rows; y++)
        for (let x = 0; x < cols; x++) {
          const v = Math.sin(x * 0.4 + t) * Math.cos(y * 0.6 - t * 0.7) * 0.5 + 0.5;
          const c = chars[Math.min(9, (v * v * 10) | 0)];
          ctx.fillStyle = `rgba(140,200,170,${0.25 + v * 0.5})`;
          ctx.fillText(c, x * 5, y * 8.4);
        }
      ctx.fillStyle = '#cdbb8a';
      ctx.font = '700 14px "JetBrains Mono", monospace';
      ctx.fillText('?', W / 2 - 4, H / 2 - 8);
    };
  }
  function loop() {
    if (!visible) return;
    draw();
    raf = requestAnimationFrame(loop);
  }
  draw();
}
