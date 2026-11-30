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

test('leaving a lesson while permission is pending cancels recognition and releases a late mic grant', async ({ page }) => {
  await page.addInitScript(() => {
    window.speechEvents = [];
    window.SpeechRecognition = class {
      start() { window.speechEvents.push('start'); }
      abort() { window.speechEvents.push('abort'); this.onend?.(); }
      stop() { this.onend?.(); }
    };
    navigator.mediaDevices.getUserMedia = () => new Promise(resolve => {
      window.grantTestMic = () => {
        const stream = new AudioContext().createMediaStreamDestination().stream;
        window.testTrack = stream.getAudioTracks()[0];
        resolve(stream);
      };
    });
  });
  await page.goto('/index.html#/b1/0');
  await expect(page.locator('#b0')).toBeVisible();
  await page.evaluate(() => {
    prefs.recognitionConsent = true;
    document.querySelector('#b0').append(recorderUI(() => {}));
  });
  await page.getByRole('button', { name: 'Bấm để nói' }).click();
  await expect.poll(() => page.evaluate(() => typeof window.grantTestMic)).toBe('function');
  await page.getByRole('button', { name: 'Về trang chủ' }).click();
  expect(await page.evaluate(() => window.speechEvents)).toEqual(['start', 'abort']);
  await page.evaluate(() => window.grantTestMic());
  await expect.poll(() => page.evaluate(() => ({ track: window.testTrack.readyState, busy: MIC.busy })))
    .toEqual({ track: 'ended', busy: false });
});

test('a denied microphone request ends recognition and offers the recording fallback', async ({ page }) => {
  await page.addInitScript(() => {
    window.activeTestRecognition = false;
    window.SpeechRecognition = class {
      start() { window.activeTestRecognition = true; }
      stop() { window.activeTestRecognition = false; this.onend?.(); }
    };
    navigator.mediaDevices.getUserMedia = async () => { throw new DOMException('Fixture', 'NotAllowedError'); };
  });
  await page.goto('/index.html#/b1/0');
  await expect(page.locator('#b0')).toBeVisible();
  await page.evaluate(() => {
    prefs.recognitionConsent = true;
    document.querySelector('#b0').append(recorderUI(() => {}));
  });
  await page.getByRole('button', { name: 'Bấm để nói' }).click();
  await expect(page.locator('.rstat')).toContainText('Micro đang bị chặn');
  await expect(page.getByRole('button', { name: 'Ghi âm bằng máy' })).toBeVisible();
  expect(await page.evaluate(() => MIC.busy || window.activeTestRecognition)).toBe(false);
});

test('leaving a role-play between turns prevents the next microphone request', async ({ page }) => {
  await page.goto('/index.html#/b1/0');
  await expect(page.locator('#b0')).toBeVisible();
  await page.evaluate(() => {
    const pane = document.createElement('section');
    document.querySelector('#b0').append(pane);
    paneRole(pane, { roleD: [[{ s: 'A', zh: '你好' }, { s: 'B', zh: '你好' }]], report() {} });
    say = () => new Promise(resolve => { window.endPartnerTurn = resolve; });
    window.micRequests = 0;
    navigator.mediaDevices.getUserMedia = async () => {
      window.micRequests++;
      throw new DOMException('Fixture', 'NotAllowedError');
    };
    const start = pane.querySelector('[data-k=go]');
    const run = start.onclick;
    start.onclick = () => { window.rolePlayDone = run(); };
  });
  await page.getByRole('button', { name: 'Bắt đầu nhập vai' }).click();
  await expect.poll(() => page.evaluate(() => typeof window.endPartnerTurn)).toBe('function');
  await page.getByRole('button', { name: 'Về trang chủ' }).click();
  await page.evaluate(async () => { window.endPartnerTurn(); await window.rolePlayDone; });
  expect(await page.evaluate(() => window.micRequests)).toBe(0);
});

test('pagehide releases a granted microphone while the audio context is still resuming', async ({ page }) => {
  await page.goto('/index.html#/b1/0');
  await expect(page.locator('#b0')).toBeVisible();
  await page.evaluate(() => {
    const stream = new AudioContext().createMediaStreamDestination().stream;
    window.testTrack = stream.getAudioTracks()[0];
    navigator.mediaDevices.getUserMedia = async () => stream;
    AC().resume = () => {
      window.waitingForAudio = true;
      return new Promise(() => {});
    };
    window.captureDone = recordLive();
  });
  await expect.poll(() => page.evaluate(() => window.waitingForAudio)).toBe(true);
  await page.evaluate(async () => {
    window.dispatchEvent(new PageTransitionEvent('pagehide'));
    await window.captureDone;
  });
  expect(await page.evaluate(() => ({ track: window.testTrack.readyState, busy: MIC.busy })))
    .toEqual({ track: 'ended', busy: false });
});

test('one-time dictation respects a declined prompt and ignores late results after leaving', async ({ page }) => {
  await page.addInitScript(() => {
    window.SpeechRecognition = class {
      start() { window.dictation = this; }
      abort() { window.dictationAborted = true; this.onend?.(); }
    };
  });
  await page.goto('/index.html#/b1/0');
  await expect(page.locator('#b0')).toBeVisible();
  await page.evaluate(() => {
    window.testTranscript = '';
    document.querySelector('#b0').append(dictateBtn(text => { window.testTranscript = text; }));
  });
  const dictate = page.getByRole('button', { name: 'Nói để nhập' });
  page.once('dialog', dialog => dialog.dismiss());
  await dictate.click();
  expect(await page.evaluate(() => Boolean(window.dictation))).toBe(false);
  page.once('dialog', dialog => dialog.accept());
  await dictate.click();
  await page.getByRole('button', { name: 'Về trang chủ' }).click();
  expect(await page.evaluate(() => {
    window.dictation.onresult({ results: [[{ transcript: 'fixture' }]] });
    return { aborted: window.dictationAborted, transcript: window.testTranscript, savedConsent: recogOn() };
  })).toEqual({ aborted: true, transcript: '', savedConsent: false });
});
