const path = require('node:path');
const { expect, test } = require('@playwright/test');
const lesson = require('./fixtures/lesson.json');

const toneUrl = '/audio/b1/smoke-tone.mp3';
const fixtureData = new Map([
  ['b1', lesson],
  ['b1-chars', {}],
  ['b1-tts', { m: {} }],
  ['games-b1', {}],
  ['hsk', { vocab: [] }],
  ['hsk-idx', {}],
  ['hsk-tts', {}],
]);

test('opens a lesson, plays MP3, grades answers and retains progress', async ({ page, baseURL }) => {
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));

  // Use the real page and application code with only original test content.
  await page.route('**/*', async route => {
    const url = new URL(route.request().url());
    if (url.origin !== baseURL) return route.abort();

    if (url.pathname === '/index.html' || url.pathname === '/lib/hanzi-writer.min.js') {
      return route.continue();
    }

    const dataFile = /^\/data\/js\/([\w-]+)\.js$/.exec(url.pathname);
    if (dataFile && fixtureData.has(dataFile[1])) {
      const key = dataFile[1];
      return route.fulfill({
        contentType: 'application/javascript',
        body: `window.__HD[${JSON.stringify(key)}] = ${JSON.stringify(fixtureData.get(key))};`,
      });
    }
    if (url.pathname === toneUrl) {
      return route.fulfill({
        contentType: 'audio/mpeg',
        path: path.join(__dirname, 'fixtures', 'smoke-tone.mp3'),
      });
    }
    return route.fulfill({ status: 404, body: 'Unavailable in smoke test' });
  });

  const book = page.getByRole('button', { name: /Sơ cấp – Quyển 1/ });
  const lessonButton = page.getByRole('button', { name: /Chiếc xe màu xanh/ });
  const exercise = page.locator('#b0');

  const response = await page.goto('/index.html');
  expect(response.status()).toBe(200);
  await expect(book).toBeEnabled();
  await book.click();
  await lessonButton.click();
  await expect(page.getByRole('heading', { name: '蓝色的车' })).toBeVisible();
  await exercise.getByRole('button', { name: 'Nghe cả bài' }).click();
  await expect.poll(() => page.locator('#aud').evaluate(audio => ({
    path: new URL(audio.currentSrc).pathname,
    advancing: !audio.paused && audio.currentTime > 0.1,
  }))).toEqual({ path: toneUrl, advancing: true });

  const questions = exercise.locator('.q');
  const check = exercise.getByRole('button', { name: 'Chấm điểm' });
  await questions.nth(0).getByRole('button', { name: 'Màu đỏ' }).click();
  await questions.nth(1).getByRole('button', { name: 'Màu đỏ' }).click();
  await check.click();
  await expect(exercise.locator('.result')).toContainText('Đúng 1/2 (50%)');

  await exercise.getByRole('button', { name: 'Làm lại' }).click();
  await questions.nth(0).getByRole('button', { name: 'Màu xanh lam' }).click();
  await questions.nth(1).getByRole('button', { name: 'Màu đỏ' }).click();
  await check.click();
  await expect(exercise.locator('.result')).toContainText('Đúng 2/2 (100%)');

  await page.reload();
  await expect(lessonButton).toContainText('100% đã học');
  await lessonButton.click();
  await expect(exercise.locator('.tick')).toHaveClass(/\bon\b/);
  const score = await page.evaluate(() => JSON.parse(localStorage.getItem('hanyu.progress'))?.['b1-1']?.sc?.[0]);
  expect(score).toBe(100);
  expect(pageErrors).toEqual([]);
});
