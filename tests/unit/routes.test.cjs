const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const vm = require('node:vm');

const context = vm.createContext({});
vm.runInContext(fs.readFileSync(path.join(__dirname, '../../app/routes.js'), 'utf8'), context);
const { parseLessonHash, lessonHash } = context;

test('parses book and block indexes from an existing deep link', () => {
  assert.deepEqual({ ...parseLessonHash('#/b1/0/3') }, {
    book: 'b1', lessonIndex: 0, blockIndex: 3,
  });
});

test('round-trips a lesson link without a block', () => {
  assert.deepEqual({ ...parseLessonHash(lessonHash('b2', 0)) }, {
    book: 'b2', lessonIndex: 0, blockIndex: null,
  });
});

test('ignores missing, unsupported and malformed links', () => {
  for (const hash of ['', '#/b9/0', '#/b1/-1', '#/b1/0/2/oops', '#/b1/9007199254740992']) {
    assert.equal(parseLessonHash(hash), null, hash);
  }
});
