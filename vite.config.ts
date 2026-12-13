import { defineConfig, type Plugin } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from 'tailwindcss';
import autoprefixer from 'autoprefixer';
import path from 'path';
import fs from 'fs';

const srcDir = path.resolve(__dirname, 'src');
const tailwindConfigFile = fs.existsSync(path.resolve(__dirname, 'tailwind.config.js'))
  ? path.resolve(__dirname, 'tailwind.config.js')
  : path.resolve(__dirname, 'frontend', 'tailwind.config.js');

/**
 * Ensures 'import ./index.css' in main.tsx resolves cleanly whether index.css
 * is placed inside src/, at repository root, or provided as virtual Tailwind fallback.
 */
function indexCssResolverPlugin(): Plugin {
  return {
    name: 'resolve-index-css-fallback',
    resolveId(id, importer) {
      if (id === './index.css' && importer && importer.includes('main.tsx')) {
        const srcCss = path.resolve(srcDir, 'index.css');
        if (fs.existsSync(srcCss)) return srcCss;

        const rootCss = path.resolve(__dirname, 'index.css');
        if (fs.existsSync(rootCss)) return rootCss;

        const frontendSrcCss = path.resolve(__dirname, 'frontend', 'src', 'index.css');
        if (fs.existsSync(frontendSrcCss)) return frontendSrcCss;

        // Virtual CSS module fallback containing base Tailwind directives
        return '\0virtual:index.css';
      }
    },
    load(id) {
      if (id === '\0virtual:index.css') {
        return `@tailwind base;\n@tailwind components;\n@tailwind utilities;\n`;
      }
    }
  };
}

export default defineConfig({
  plugins: [react(), indexCssResolverPlugin()],
  // Relative base ensures static builds work on any GitHub Pages repo subpath or custom domain
  base: './',
  css: {
    postcss: {
      plugins: [
        tailwindcss({ config: tailwindConfigFile }),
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
