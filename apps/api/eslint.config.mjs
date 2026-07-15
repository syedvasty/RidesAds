import parser from '@typescript-eslint/parser';

export default [{
  files: ['src/**/*.ts', 'prisma/**/*.ts'],
  languageOptions: { parser, parserOptions: { ecmaVersion: 'latest', sourceType: 'module' } },
  rules: { 'no-debugger': 'error', 'no-constant-condition': 'error', 'no-duplicate-imports': 'error' },
}];
