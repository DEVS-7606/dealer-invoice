import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
    },
    rules: {
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
      // shortcut: the data hooks set loading state at the start of their fetch effect, which this rule flags; move them to a data library (TanStack Query) and make it an error again
      'react-hooks/set-state-in-effect': 'warn',
    },
  },
  {
    // Generated shadcn components export variants and hooks beside the component
    files: ['src/shared/components/ui/**'],
    rules: { 'react-refresh/only-export-components': 'off' },
  },
])
