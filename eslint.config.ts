import js from '@eslint/js';
import reactHooks from 'eslint-plugin-react-hooks';
import { defineConfig, globalIgnores } from 'eslint/config';
import tseslint from 'typescript-eslint';

export default defineConfig(
  globalIgnores(['dist', 'test-results', 'playwright-report', '.scratch', 'spec']),
  js.configs.recommended,
  tseslint.configs.recommended,
  {
    rules: { '@typescript-eslint/consistent-type-definitions': ['error', 'type'] },
  },
  {
    // Extending a library's own types only works with an interface.
    files: ['**/*.d.ts'],
    rules: { '@typescript-eslint/consistent-type-definitions': 'off' },
  },
  {
    files: ['src/client/**/*.{ts,tsx}'],
    extends: [reactHooks.configs.flat.recommended],
  },
  {
    // Components and hooks. DAL hooks are exempt: they only wrap TanStack Query.
    files: ['src/client/**/*.tsx', 'src/client/**/use*.ts'],
    ignores: ['src/client/dal/**'],
    rules: {
      'max-lines': ['error', { max: 150, skipBlankLines: true, skipComments: true }],
    },
  },
);
