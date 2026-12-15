import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    outDir: 'dist/site',
    emptyOutDir: true,
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        componentKit: resolve(__dirname, 'preview/component-kit.html'),
        themeVariants: resolve(__dirname, 'preview/theme-variants.html'),
      },
    },
  },
});

