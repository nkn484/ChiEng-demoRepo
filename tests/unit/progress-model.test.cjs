const assert = require('node:assert/strict');
const { test } = require('node:test');
const { validKey, merge, snapshot } = require('../../app/progress-model.js');

test('versioned legacy coordinates cover all existing blocks and keep sample scores separate', () => {
  // Coordinates only. CI does not need to load the original curriculum.
  for (const [lesson, count] of [['b1-0', 7], ['b1-1', 27], ['b2-4', 21], ['b3-10', 18], ['b4-6', 20]]) {
    assert.ok(validKey('demo-v1/' + lesson + '/' + (count - 1)));
    assert.ok(!validKey('demo-v1/' + lesson + '/' + count));
  }
  const legacy = { 'b1-1': { done: { 0: 1, 1: 1 }, sc: { 0: 0 }, test: 60 }, unknown: { sc: { 0: 90 } } };
  const { items, skipped } = snapshot(legacy, 'sample-v1');
  assert.equal(skipped, 2);
  assert.deepEqual(items, [
    { key: 'sample-v1/b1-1/0', done: true, score: 0 },
    { key: 'sample-v1/b1-1/test', done: false, score: 60 },
  ]);
  assert.equal(snapshot(legacy, 'demo-v1').items.length, 3);
});

test('merging never loses completion or best score, including a measured zero', () => {
  const key = 'sample-v1/b1-1/0';
  const first = { key, done: false, score: 0 }, next = { key, done: true, score: null };
  assert.deepEqual(merge(first, next), merge(next, first));
  assert.deepEqual(merge(first, next), { key, done: true, score: 0 });
  assert.equal(merge({ ...first, score: 90 }, first).score, 90);
});
