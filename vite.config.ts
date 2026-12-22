/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import pyodideAssets from 'crypto-lab-hidden-bit/vite-pyodide';
import pythonKit from 'crypto-lab-hidden-bit/vite-python-kit';

export default defineConfig({
  worker: { format: 'es' as const },
  plugins: [
    pyodideAssets(),
    pythonKit({ directory: 'python', fileName: 'snark-arena-python-kit.zip', prefix: 'snark-arena-python-kit' }),
  ],
  base: '/crypto-lab-snark-arena/',
  build: { target: 'es2022' },
  test: {
    // Crypto-core unit tests live next to the source under src/.
    // The Playwright a11y suite in e2e/ is driven separately by `test:a11y`
    // and must never be collected by vitest.
    include: ['src/**/*.{test,spec}.ts'],
    exclude: ['e2e/**', 'node_modules/**', 'dist/**'],
    environment: 'node',
  },
});
