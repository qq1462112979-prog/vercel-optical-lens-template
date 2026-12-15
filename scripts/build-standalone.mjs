import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { copyFileSync, mkdirSync, rmSync } from 'node:fs';
import { build } from 'vite';
import tailwindcss from '@tailwindcss/vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, '..');
const target = process.argv[2];

const TARGETS = {
  kit: {
    input: resolve(rootDir, 'preview/component-kit.html'),
    tempRelative: 'preview/component-kit.html',
    outputName: 'optical-component-kit.html',
  },
  themes: {
    input: resolve(rootDir, 'preview/theme-variants.html'),
    tempRelative: 'preview/theme-variants.html',
    outputName: 'optical-theme-variants.html',
  },
};

if (!target || !(target in TARGETS)) {
  console.error('Usage: node scripts/build-standalone.mjs <kit|themes>');
  process.exit(1);
}

const config = TARGETS[target];
const tempOutDir = resolve(rootDir, `.tmp-standalone-${target}`);
const finalDir = resolve(rootDir, 'dist-standalone');

try {
  await build({
    root: rootDir,
    configFile: false,
    plugins: [tailwindcss(), viteSingleFile()],
    build: {
      outDir: tempOutDir,
      emptyOutDir: true,
      assetsInlineLimit: 100000000,
      cssCodeSplit: false,
      rollupOptions: {
        input: config.input,
      },
    },
  });

  mkdirSync(finalDir, { recursive: true });
  const builtFile = resolve(tempOutDir, config.tempRelative);
  const finalFile = resolve(finalDir, config.outputName);
  copyFileSync(builtFile, finalFile);
  console.log(`\n[optical-standalone] Built offline HTML: ${finalFile}`);
} finally {
  rmSync(tempOutDir, { recursive: true, force: true });
}

