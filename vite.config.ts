/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// IMPORTANT: change '/fitspace/' to your GitHub repository name
// when deploying to GitHub Pages, e.g. '/my-repo-name/'
export default defineConfig({
  plugins: [react()],
  base: '/fitspace/',
  test: {
    environment: 'jsdom', // fake browser DOM
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['src/**/*.test.{ts,tsx}', 'src/test/**', 'src/main.tsx', 'src/types/**'],
    },
  },
});
