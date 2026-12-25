import js from '@eslint/js'
import ts from 'typescript-eslint'

export default [
  { ignores: ['dist/**', 'test-results/**', 'playwright-report/**'] },
  js.configs.recommended,
  ...ts.configs.recommended,
  {
    files: ['src/**/*.ts', 'src/**/*.tsx'],
    ignores: ['src/services/**'],
    rules: {
      'no-restricted-imports': ['error', { patterns: ['firebase/*', '@firebase/*'] }],
    },
  },
]
