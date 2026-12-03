'use strict';

// Frozen coordinates in the two published lesson layouts. A reordered edition gets a new namespace.
const progressModel = (() => {
  const editions = {
    'sample-v1': { b1: [0, 1] },
    'demo-v1': {
      b1: [7,27,22,27,26,25,18,20,22,19,20],
      b2: [0,19,19,19,21,19,18,18,19,17,17],
      b3: [0,21,20,21,20,20,20,20,21,20,18],
      b4: [0,22,20,20,19,19,20,20,19,18,19],
    },
  };
  function validKey(key) {
    if (typeof key !== 'string') return false;
    const match = /^(sample-v1|demo-v1)\/(b[1-4])-(0|[1-9]\d?)\/(test|0|[1-9]\d?)$/.exec(key);
    if (!match) return false;
    const [, edition, book, lesson, block] = match;
    const count = editions[edition][book]?.[lesson];
    return Boolean(count && (block === 'test' ? lesson !== '0' : Number(block) < count));
  }
  const scoreOk = n => Number.isInteger(n) && n >= 0 && n <= 100;
  function validItem(item) {
    return item && validKey(item.key) && typeof item.done === 'boolean' &&
      (item.score === null || scoreOk(item.score)) && (item.done || item.score !== null) &&
      (!item.key.endsWith('/test') || !item.done);
  }
  function merge(previous, item) {
    return { key: item.key, done: Boolean(previous?.done || item.done),
      score: item.score === null ? previous?.score ?? null : Math.max(previous?.score ?? 0, item.score) };
  }
  function snapshot(data, edition) {
    const items = [];
    let skipped = 0;
    for (const [lesson, record] of Object.entries(data || {})) {
      if (!record || typeof record !== 'object') { skipped++; continue; }
      const blocks = new Set([...Object.keys(record.done || {}), ...Object.keys(record.sc || {})]);
      for (const block of blocks) {
        const done = record.done?.[block];
        const score = record.sc?.[block];
        const item = { key: edition + '/' + lesson + '/' + block, done: done === 1 || done === true,
          score: scoreOk(score) ? score : null };
        if (validItem(item)) {
          items.push(item);
          if (score != null && !scoreOk(score)) skipped++;
        } else skipped++;
      }
      if (record.test != null) {
        const item = { key: edition + '/' + lesson + '/test', done: false, score: record.test };
        if (validItem(item)) items.push(item);
        else skipped++;
      }
      if (record.tests) skipped++;
      if (record.task && Object.keys(record.task).length) skipped++;
    }
    return { items, skipped };
  }
  return { validKey, validItem, merge, snapshot };
})();
if (typeof module !== 'undefined') module.exports = progressModel;
