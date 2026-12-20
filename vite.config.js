import { resolve } from 'node:path';
import { defineConfig } from 'vite';

// Two pages: / (home) and /lab/ (Vibe Lab).
// Lab projects themselves live in public/lab/projects/<slug>/ and are copied as-is.
export default defineConfig({
  appType: 'mpa',
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        lab: resolve(__dirname, 'lab/index.html'),
      },
    },
  },
});
