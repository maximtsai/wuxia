import eslint from '@eslint/js';
import { defineConfig, globalIgnores } from 'eslint/config';
import tseslint from 'typescript-eslint';

export default defineConfig([
  globalIgnores([
    'dist/**',
    'node_modules/**',
    'playwright-report/**',
    'test-results/**',
    // Local screenshots and their throwaway configs (git-ignored).
    'shots/**',
  ]),
  eslint.configs.recommended,
  tseslint.configs.recommended,
  {
    // Node command-line scripts.
    files: ['scripts/**/*.mjs'],
    languageOptions: {
      globals: {
        console: 'readonly',
        process: 'readonly',
        fetch: 'readonly',
        Buffer: 'readonly',
        setTimeout: 'readonly',
        URL: 'readonly',
      },
    },
  },
]);
