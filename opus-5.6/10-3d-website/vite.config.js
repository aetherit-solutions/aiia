import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// `vite build` makes the site for a web server (dist/).
// `vite build --mode single` makes one page that opens with a double-click (standalone/).
export default defineConfig(({ mode }) => ({
  base: './',
  plugins: mode === 'single' ? [viteSingleFile()] : [],
  build: { target: 'es2022', chunkSizeWarningLimit: 900, outDir: mode === 'single' ? 'standalone' : 'dist' },
}));
