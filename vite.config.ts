/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base must match the GitHub repository name exactly (case-sensitive):
// https://github.com/ShavindiSanthupamaLiyanage/FitSpace -> '/FitSpace/'
export default defineConfig({
  plugins: [react()],
  base: '/FitSpace/',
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
