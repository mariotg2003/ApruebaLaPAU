import { defineConfig } from 'vite';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  base: './',
  plugins: [{
    name: 'offline-assets',
    apply: 'build',
    async generateBundle(_options, bundle) {
      const wasmDir = fileURLToPath(new URL('./node_modules/pdfjs-dist/wasm/', import.meta.url));
      for (const name of ['jbig2.wasm', 'jbig2_nowasm_fallback.js', 'openjpeg.wasm', 'openjpeg_nowasm_fallback.js', 'qcms_bg.wasm', 'quickjs-eval.wasm', 'quickjs-eval.js']) {
        this.emitFile({ type: 'asset', fileName: `pdf-wasm/${name}`, source: await readFile(join(wasmDir, name)) });
      }
      const assets = Object.keys(bundle).filter(name => /\.(js|css)$/.test(name)).sort();
      this.emitFile({ type: 'asset', fileName: 'pwa-assets.json', source: JSON.stringify(assets) });
    },
    async writeBundle(options) {
      const outDir = options.dir;
      const swPath = join(outDir, 'sw.js');
      const [sw, assets, images] = await Promise.all([
        readFile(swPath, 'utf8'),
        readFile(join(outDir, 'pwa-assets.json')),
        readFile(join(outDir, 'exam-crops', 'manifest.json')),
      ]);
      const version = createHash('sha256').update(sw).update(assets).update(images).digest('hex').slice(0, 16);
      await writeFile(swPath, sw.replace('__BUILD_VERSION__', version));
    },
  }],
});
