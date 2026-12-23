import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  // Served from https://codemusket.github.io/kana-match/ (GitHub Pages project site).
  base: '/kana-match/',
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test-setup.js'],
    include: ['src/**/*.test.{js,jsx}', 'tooling/**/*.test.js', 'db/**/*.test.js'],
    coverage: {
      include: ['src/**/*.{js,jsx}'],
      exclude: ['src/**/*.test.{js,jsx}', 'src/main.jsx', 'src/test-setup.js'],
      thresholds: { lines: 100, functions: 100, branches: 100, statements: 100 },
    },
  },
});
