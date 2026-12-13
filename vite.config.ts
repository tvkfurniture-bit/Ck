import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from 'tailwindcss';
import autoprefixer from 'autoprefixer';
import path from 'path';

const srcDir = path.resolve(__dirname, 'src');

export default defineConfig({
  plugins: [react()],
  // Relative base ensures static builds work on any GitHub Pages repo subpath or custom domain
  base: './',
  css: {
    postcss: {
      plugins: [
        tailwindcss({ config: path.resolve(__dirname, 'tailwind.config.js') }),
        autoprefixer()
      ]
    }
  },
  resolve: {
    alias: [
      { find: '@', replacement: srcDir },
      { find: /^(\.\.\/)+frontend\/src\/(.*)$/, replacement: `${srcDir}/$2` }
    ]
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
    emptyOutDir: true
  },
  test: {
    globals: true,
    environment: 'node',
    include: ['tests/**/*.test.ts', '../tests/**/*.test.ts']
  }
});
