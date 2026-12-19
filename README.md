# EMU/OS — Portfolio v2

Pixel / voxel / ASCII redesign of emu-portfolio.vercel.app.

- **Hero** — Conway's Game of Life (B3/S23) on a 36×36 grid, rendered as voxels with
  three.js `WebGPURenderer` (auto-falls back to WebGL2), or as an isometric ASCII field.
  Hover seeds cells, click drops an R-pentomino.
- **Background** — full-screen low-opacity Life with fading trails; your cursor leaves new life.
- **Selected Work** — previous projects, pixel-resolving cursor previews, expandable rows.
- **Vibe Lab** — current vibecoded experiments with live generative thumbnails.
- **Grade** — "dramatic cool" royal-green palette, vignette and animated film grain.

All content lives in `src/data.js` (add new Vibe Lab entries there).

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # -> dist/
```

Deploy on Vercel with the Vite preset (output `dist`).
