import { readFileSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';

/** Crediti e licenze stanno nella radice del progetto: in sviluppo Vite li serve da lì, nella build si copiano in `dist/`. */
const legal: Plugin = {
  name: 'licenze',
  generateBundle() {
    for (const fileName of ['CREDITS.md', 'LICENSE', 'LICENSE-CC-BY-4.0.txt', 'THIRD-PARTY-LICENSES.txt']) this.emitFile({ type: 'asset', fileName, source: readFileSync(new URL(fileName, import.meta.url)) });
  },
};

export default defineConfig({
  plugins: [legal],
  server: { port: 5173 },
  build: { target: 'es2022', chunkSizeWarningLimit: 1500 },
});
