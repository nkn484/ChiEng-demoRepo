const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { chromium, expect } = require('@playwright/test');

async function progressCases(t, { origin, account, randomEmail, request, password, other, pool }) {
  const email = randomEmail();
  const user = await account(email);
  const peer = await request('/api/auth/sign-in', { method: 'POST', payload: { email, password } });
  assert.equal(peer.response.status, 200);
  const id = user.content.accountId;
  const key = 'sample-v1/b1-1/0';

  async function api(cookie, accountId, operations, requestOrigin = origin) {
    const res = await fetch(origin + '/api/progress', {
      method: operations ? 'POST' : 'GET',
      headers: { Origin: requestOrigin, Cookie: cookie, 'Content-Type': 'application/json', 'X-Progress-Account': accountId },
      body: operations && JSON.stringify({ version: 1, operations }),
    });
    return { status: res.status, ...await res.json() };
  }

  await t.test('progress batches are account-bound, atomic and idempotent under concurrent writes', async () => {
    const low = { operation_id: randomUUID(), key: 'demo-v1/b1-1/0', score: 40, done: true };
    const high = { ...low, operation_id: randomUUID(), score: 90, done: false };
    assert.equal((await api('', id, [low])).status, 401);
    assert.equal((await api(other.cookie, id, [low])).status, 409);
    assert.equal((await api(user.cookie, id, [low], 'https://other.example')).status, 403);
    assert.equal((await api(user.cookie, id, [{ ...low, key: 'sample-v1/b4-1/0' }])).status, 400);
    const results = await Promise.all([api(user.cookie, id, [low]), api(peer.cookie, id, [high, low])]);
    assert.ok(results.every(r => r.status === 200));
    assert.equal(results.reduce((sum, r) => sum + r.accepted, 0), 2);
    const before = await api(user.cookie, id);
    assert.deepEqual(before.items.map(({ key, done, score }) => ({ key, done, score })),
      [{ key: low.key, done: true, score: 90 }]);
    const invalidReuse = await api(user.cookie, id, [{ ...low, key, operation_id: randomUUID() }, { ...low, score: 42 }]);
    assert.equal(invalidReuse.status, 409);
    assert.deepEqual((await api(user.cookie, id)).items, before.items);
    assert.deepEqual((await api(other.cookie, other.content.accountId)).items, []);
  });

  await t.test('Chromium persists offline work, retries lost acknowledgements and keeps device best scores', async () => {
    const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH });
    try {
      async function device(cookie) {
        const context = await browser.newContext();
        const [name, value] = cookie.split('=');
        await context.addCookies([{ name, value, url: origin }]);
        const page = await context.newPage();
        await page.goto(origin + '/#/b1/0');
        await expect(page.locator('#progress-status')).toHaveText('Tiến độ đã đồng bộ.');
        return { page, context };
      }
      async function grade(page, firstAnswer) {
        const exercise = page.locator('#b0');
        const questions = exercise.locator('.q');
        await questions.nth(0).getByRole('button', { name: firstAnswer }).click();
        await questions.nth(1).getByRole('button', { name: 'Màu đỏ' }).click();
        await exercise.getByRole('button', { name: 'Chấm điểm' }).click();
      }
      async function pending(page) {
        return page.evaluate(async () => {
          const db = await new Promise(resolve => { const req = indexedDB.open('chieng-progress-v1'); req.onsuccess = () => resolve(req.result); });
          try {
            return await new Promise(resolve => { const req = db.transaction('queue').objectStore('queue').getAll(); req.onsuccess = () => resolve(req.result); });
          } finally { db.close(); }
        });
      }
      const a = await device(user.cookie), b = await device(peer.cookie);
      await a.context.setOffline(true);
      await grade(a.page, 'Màu đỏ');
      await expect.poll(async () => (await pending(a.page)).some(op => op.done && op.score === 50)).toBe(true);
      await grade(b.page, 'Màu xanh lam');
      await expect.poll(async () => (await api(user.cookie, id)).items.find(i => i.key === key)?.score).toBe(100);

      // The database commits the first batch, then the client loses its acknowledgement.
      const sent = [];
      await a.context.route('**/api/progress', async route => {
        if (route.request().method() !== 'POST') return route.continue();
        sent.push(route.request().postDataJSON().operations.map(op => op.operation_id));
        if (sent.length > 1) return route.continue();
        assert.equal((await route.fetch()).status(), 200);
        await route.abort('failed');
      });
      await a.context.setOffline(false);
      await expect.poll(() => sent.length).toBeGreaterThan(0);
      await a.page.reload();
      await expect.poll(() => sent.length).toBeGreaterThan(1);
      assert.deepEqual(sent[1], sent[0]);
      await expect.poll(async () => (await pending(a.page)).length).toBe(0);
      await expect(a.page.locator('#b0 .tick')).toHaveClass(/\bon\b/);
      const state = await api(user.cookie, id);
      assert.equal(state.items.find(i => i.key === key).score, 100);
      const receipts = await pool.query('SELECT operation_id FROM progress_operations WHERE user_id=$1 AND operation_id=ANY($2::uuid[])', [id, sent[0]]);
      assert.equal(receipts.rowCount, sent[0].length);
      assert.equal(await a.page.evaluate(() => P('b1', 1).sc[0]), 100);
      assert.equal(await a.page.evaluate(() => localStorage.getItem('hanyu.progress')), null);
    } finally { await browser.close(); }
  });

  await t.test('guest import needs confirmation and survives an account switch with pending writes', async () => {
    const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH });
    try {
      const context = await browser.newContext();
      const page = await context.newPage();
      const record = JSON.stringify({ 'b1-1': { done: {0: 1}, sc: {0: 80}, test: 75 } });
      await page.goto(origin);
      await page.evaluate(record => localStorage.setItem('hanyu.progress', record), record);
      async function switchTo(cookie) {
        const [name,value] = cookie.split('=');
        await context.addCookies([{ name, value, url: origin }]);
        await page.reload();
        await page.getByRole('button', { name: 'Hồ sơ', exact: true }).click();
      }
      await switchTo(user.cookie);
      await expect(page.locator('#import-summary')).toContainText('2 mục có thể nhập');
      assert.ok(!(await api(user.cookie, id)).items.some(i => i.key.endsWith('/test')));
      await context.setOffline(true);
      await page.locator('#import-progress').click();
      await expect(page.locator('#progress-status')).toContainText('chờ đồng bộ');
      // Change the browser's shared cookie while the old tab still owns a pending queue.
      const [name,value] = other.cookie.split('=');
      await context.addCookies([{ name, value, url: origin }]);
      await context.setOffline(false);
      await expect(page.locator('#progress-import')).toBeHidden();
      await expect(page.locator('#progress-status')).toHaveText('Tiến độ đã đồng bộ.');
      await switchTo(other.cookie);
      assert.deepEqual((await api(other.cookie, other.content.accountId)).items, []);
      await switchTo(user.cookie);
      await expect.poll(async () => (await api(user.cookie, id)).items.find(i => i.key.endsWith('/test'))?.score).toBe(75);
      await expect(page.locator('#progress-status')).toHaveText('Tiến độ đã đồng bộ.');
      await page.locator('#import-progress').click();
      await expect(page.locator('#import-summary')).toContainText('2 thao tác trùng');
      assert.equal(await page.evaluate(() => localStorage.getItem('hanyu.progress')), record);
    } finally { await browser.close(); }
  });
  await t.test('guest export transfers across origins by explicit file selection and batch imports keep provenance', async () => {
    const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH });
    try {
      const browserContext = await browser.newContext();
      const source = await browserContext.newPage();
      const oldOrigin = origin.replace('127.0.0.1', 'localhost');
      await source.goto(oldOrigin);
      const legacy = { 'b1-1': { done: { 0: 1 }, sc: { 0: 55 } } };
      await source.evaluate(value => localStorage.setItem('hanyu.progress', JSON.stringify(value)), legacy);
      await source.reload();
      const downloaded = source.waitForEvent('download');
      await source.getByRole('button', { name: 'Xuất tiến độ khách' }).click();
      const download = await downloaded;
      const chunks = [];
      for await (const chunk of await download.createReadStream()) chunks.push(chunk);
      const buffer = Buffer.concat(chunks);
      assert.deepEqual(JSON.parse(buffer).progress, legacy);
      const [name, value] = other.cookie.split('=');
      await browserContext.addCookies([{ name, value, url: origin }]);
      const page = await browserContext.newPage();
      await page.goto(origin);
      await page.getByRole('button', { name: 'Hồ sơ', exact: true }).click();
      await expect(page.locator('#import-summary')).toContainText('0 mục có thể nhập');
      await page.locator('#progress-file').setInputFiles({ name: download.suggestedFilename(), mimeType: 'application/json', buffer });
      await expect(page.locator('#import-summary')).toContainText('1 mục có thể nhập');
      assert.deepEqual((await api(other.cookie, other.content.accountId)).items, []);
      await page.locator('#import-progress').click();
      await expect(page.locator('#import-summary')).toContainText('1 thao tác mới');
      // Synthetic coordinates exercise a multi-batch import without publishing a source lesson.
      const done = Object.fromEntries(Array.from({length: 27}, (_, i) => [i, 1]));
      const snapshot = { version: 1, edition: 'demo-v1', source: randomUUID(),
        progress: { 'b1-1': { done, sc: { 26: 0, 88: 30 } } } };
      await page.locator('#progress-file').setInputFiles({ name: 'guest.json', mimeType: 'application/json',
        buffer: Buffer.from(JSON.stringify(snapshot)) });
      await expect(page.locator('#import-summary')).toContainText('27 mục có thể nhập');
      await page.locator('#import-progress').click();
      await expect(page.locator('#import-summary')).toContainText('27 thao tác mới · 0 thao tác trùng · 1 mục');
      const db = await pool.query(`SELECT count(*)::int AS total FROM progress_operations
        WHERE user_id=$1 AND source='guest_import'`, [other.content.accountId]);
      assert.equal(db.rows[0].total, 28);
    } finally { await browser.close(); }
  });

}


module.exports = { progressCases };
