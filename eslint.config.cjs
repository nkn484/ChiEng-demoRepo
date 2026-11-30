const rules = {
  'no-dupe-keys': 'error',
  'no-unreachable': 'error',
  'no-unused-vars': 'error',
};

module.exports = [
  {
    files: ['app/**/*.js'],
    languageOptions: { sourceType: 'script' },
    rules: { 'no-dupe-keys': 'error', 'no-unreachable': 'error' },
  },
  {
    files: ['app/routes.js', 'app/shell.js'],
    rules: {
      ...rules,
      'no-undef': 'error',
      'no-unused-vars': ['error', { varsIgnorePattern: '^(parseLessonHash|lessonHash|navigateToLesson)$' }],
    },
    languageOptions: {
      globals: Object.fromEntries([
        'URLSearchParams', 'location', 'history', 'window', 'document',
        'parseLessonHash', 'lessonHash', 'loadBook', 'openLesson', 'renderHome', 'S',
      ].map((name) => [name, 'readonly'])),
    },
  },
  {
    files: ['scripts/**/*.cjs', 'server/**/*.cjs', 'tests/**/*.cjs', 'playwright.config.cjs'],
    rules,
  },
];
