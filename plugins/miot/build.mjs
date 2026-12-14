import { build as bundleNode } from 'esbuild';
import { build as bundleUi } from 'vite';
import vue from '@vitejs/plugin-vue';
import { copyFile, cp, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('./', import.meta.url));
const output = fileURLToPath(new URL('./dist/source/', import.meta.url));
await mkdir(output, { recursive: true });
await bundleNode({
  absWorkingDir: root, entryPoints: ['backend/mono/entry.mjs'],
  outfile: output + 'entry.mjs', platform: 'node', target: 'node24', format: 'esm', bundle: true,
  banner: { js: "import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);" },
});
await bundleUi({
  root: root + 'ui/frontend', configFile: false, base: './',
  plugins: [vue({ template: { compilerOptions: { isCustomElement: tag => /^(flutter-|webf-|songloft-)/.test(tag) } } })],
  build: { outDir: output + 'ui', emptyOutDir: true, assetsInlineLimit: 0 },
});
await copyFile(new URL('./manifest.json', import.meta.url), output + 'manifest.json');
await copyFile(new URL('./LICENSE', import.meta.url), output + 'LICENSE');
await copyFile(new URL('./NOTICE', import.meta.url), output + 'NOTICE');
await cp(new URL('./licenses', import.meta.url), output + 'licenses', { recursive: true });
