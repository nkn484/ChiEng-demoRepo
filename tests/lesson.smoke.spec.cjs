const { expect, test } = require('@playwright/test');

const toneUrl = '/audio/b1/smoke-tone.mp3';

test.beforeEach(async ({ page, baseURL }) => {
  await page.route('**/*', route => new URL(route.request().url()).origin === baseURL
    ? route.continue()
    : route.abort());
});

test('opens a lesson, plays MP3, grades answers and retains progress', async ({ page }) => {
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));

  const book = page.getByRole('button', { name: /Sơ cấp – Quyển 1/ });
  const lessonButton = page.getByRole('button', { name: /Chiếc xe màu xanh/ });
  const exercise = page.locator('#b0');

  const response = await page.goto('/index.html');
  expect(response.status()).toBe(200);
  await expect(book).toBeEnabled();
  await book.click();
  await lessonButton.click();
  await expect(page).toHaveURL(/#\/b1\/0$/);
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
  await expect(exercise.locator('.tick')).toHaveClass(/\bon\b/);
  await page.getByRole('button', { name: 'Về trang chủ' }).click();
  await expect(lessonButton).toContainText('100% đã học');
  await lessonButton.click();
  await expect(exercise.locator('.tick')).toHaveClass(/\bon\b/);
  const score = await page.evaluate(() => JSON.parse(localStorage.getItem('hanyu.progress'))?.['b1-1']?.sc?.[0]);
  expect(score).toBe(100);
  expect(pageErrors).toEqual([]);
});

test('supports browser history and existing block links', async ({ page }) => {
  const lessonButton = page.getByRole('button', { name: /Chiếc xe màu xanh/ });
  const lessonHeading = page.getByRole('heading', { name: '蓝色的车' });
  await page.goto('/index.html');
  await lessonButton.click();
  await expect(lessonHeading).toBeVisible();
  await page.goBack();
  await expect(lessonButton).toBeVisible();
  await page.goForward();
  await expect(lessonHeading).toBeVisible();

  await page.goto('/index.html#/b1/0/0');
  await expect(page.locator('#b0')).toBeInViewport();
  await page.goto('/index.html#/b1/999');
  await expect(lessonButton).toBeVisible();
});

test('keeps direct loading and old navigation with the fallback flag', async ({ page }) => {
  await page.goto('/index.html?legacy=1#/b1/0');
  await expect(page.getByRole('heading', { name: '蓝色的车' })).toBeVisible();
  await page.getByRole('button', { name: 'Về trang chủ' }).click();
  await page.getByRole('button', { name: /Chiếc xe màu xanh/ }).click();
  await expect(page.getByRole('heading', { name: '蓝色的车' })).toBeVisible();
  await expect(page).toHaveURL(/index\.html\?legacy=1$/);
});

test('legacy preferences and a host AI SDK do not grant consent', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('hanyu.prefs', JSON.stringify({ py: true, vi: true, recog: true }));
    window.SpeechRecognition = class {
      start() { window.recognitionStarts = (window.recognitionStarts || 0) + 1; }
      stop() {}
    };
    window.claude = { use() { window.legacyAiCalls = (window.legacyAiCalls || 0) + 1; } };
  });
  await page.goto('/index.html');
  await expect(page.getByRole('button', { name: /Chiếc xe màu xanh/ })).toBeVisible();
  expect(await page.evaluate(() => ({
    prompted: Boolean(window.legacyAiCalls),
    recognized: Boolean(startRecog()),
    count: window.recognitionStarts || 0,
  }))).toEqual({ prompted: false, recognized: false, count: 0 });

  expect(await page.evaluate(() => {
    prefs.recognitionConsent = true;
    startRecog()?.stop();
    return window.recognitionStarts;
  })).toBe(1);
});
