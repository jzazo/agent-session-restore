import tseslint from 'typescript-eslint';

export default tseslint.config(
  ...tseslint.configs.recommended,
  {
    files: ['src/**/*.ts'],
    rules: {
      'max-depth': ['error', 3],
      complexity: ['error', 5],
      'no-param-reassign': 'error',
      'no-console': 'warn',
      eqeqeq: 'error',
      curly: 'error',
      'no-var': 'error',
      'prefer-const': 'error',
    },
  },
);
