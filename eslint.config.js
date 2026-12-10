import js from '@eslint/js';
import globals from 'globals';
export default [
  { ignores:['src/legacy-runtime.js','src/modules/games.js','src/modules/hsk.js','src/modules/pinyin.js','src/modules/audio.js','src/modules/lesson.js','src/modules/exercise-engine.js','src/modules/practice.js','dist/**','node_modules/**'] },
  js.configs.recommended,
  { files:['**/*.js','**/*.mjs'], languageOptions:{ecmaVersion:2025,sourceType:'module',globals:{...globals.node,...globals.browser,...globals.worker}},rules:{'no-unused-vars':['error',{argsIgnorePattern:'^_',varsIgnorePattern:'^_',caughtErrorsIgnorePattern:'^_'}]} }
];
