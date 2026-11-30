const assert = require('node:assert/strict');
const { createHash, randomBytes, randomUUID } = require('node:crypto');
const { readFile } = require('node:fs/promises');
const { once } = require('node:events');
const { join } = require('node:path');
const { test } = require('node:test');
const { setTimeout: delay } = require('node:timers/promises');
const { chromium, expect } = require('@playwright/test');
const { Pool } = require('pg');
const { createApp } = require('../../server/app.cjs');
const { createIdentityStore } = require('../../server/identity-store.cjs');
const { createProvider } = require('../../server/provider.cjs');

const origin = 'http://127.0.0.1:58765';
const authUrl = 'http://127.0.0.1:55999';
const mailUrl = 'http://127.0.0.1:58025';
const password = 'Testing-blue-bridge-5';
const newPassword = 'Testing-green-bridge-6';
const randomEmail = () => `${randomUUID()}@example.com`;

async function until(operation) {
  for (let attempt = 0; attempt < 35; attempt++) {
    try {
      const result = await operation();
      if (result) return result;
    } catch {
      // The provider and mail service may need a few seconds to become ready.
    }
    await delay(300);
  }
  throw new Error('Timed out waiting for the test service or email');
}

async function mailCode(email, except) {
  return until(async () => {
    const list = await (await fetch(mailUrl + '/api/v1/search?query=' + encodeURIComponent('to:' + email))).json();
    for (const entry of list.messages) {
      if (entry.ID === except) continue;
      const message = await (await fetch(mailUrl + '/api/v1/message/' + entry.ID)).json();
      const code = /ChiEng code:\s*(\d{6,10})/.exec(message.Text + message.HTML)?.[1];
      if (code) return { id: entry.ID, code };
    }
    return null;
  });
}

async function request(path, { method = 'GET', cookie, payload, requestOrigin = origin } = {}) {
  const response = await fetch(origin + path, {
    method,
    headers: {
      Origin: requestOrigin,
      ...(cookie ? { Cookie: cookie } : {}),
      ...(payload ? { 'Content-Type': 'application/json' } : {}),
    },
    body: payload ? JSON.stringify(payload) : undefined,
  });
  const content = await response.json();
  return { response, content, cookie: response.headers.get('set-cookie')?.split(';', 1)[0] };
}

test('identity through PostgreSQL, Supabase Auth and SMTP', async (t) => {
  const pool = new Pool({ connectionString: 'postgres://postgres:chieng-test-only@127.0.0.1:55439/postgres' });
  t.after(() => pool.end());
  await until(async () => (await fetch(authUrl + '/health')).ok);

  const provider = createProvider(authUrl, 'fixture-only-publishable-key');
  const refresh = provider.refresh;
  let refreshes = 0;
  provider.refresh = async (...args) => {
    refreshes++;
    return refresh(...args);
  };
  const store = createIdentityStore(pool, randomBytes(32));
  await store.migrate(await readFile(join(__dirname, '../../server/migrations/001-identity.sql'), 'utf8'));
  const server = createApp({ assetRoot: join(__dirname, '../../dist/preview'), store, provider, origin });
  server.listen(58765, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise((resolve) => server.close(resolve)));

  async function account(email) {
    const registration = await request('/api/auth/register', { method: 'POST', payload: { email, password } });
    assert.equal(registration.response.status, 202);
    const unconfirmed = await request('/api/auth/sign-in', { method: 'POST', payload: { email, password } });
    assert.equal(unconfirmed.response.status, 401);
    assert.equal(unconfirmed.cookie, undefined);
    const mail = await mailCode(email);
    const result = await request('/api/auth/confirm', { method: 'POST', payload: { email, code: mail.code } });
    assert.equal(result.response.status, 200, JSON.stringify(result.content));
    assert.match(result.response.headers.get('set-cookie'), /HttpOnly; SameSite=Lax/);
    assert.deepEqual(Object.keys(result.content.user).sort(), ['dailyGoal', 'displayName', 'email', 'timeZone']);
    return { ...result, mailId: mail.id };
  }

  const firstEmail = randomEmail();
  const secondEmail = randomEmail();
  const first = await account(firstEmail);
  const second = await account(secondEmail);

  await t.test('guest can learn and confirmed accounts have distinct sessions', async () => {
    const guestPage = await fetch(origin + '/index.html');
    assert.equal(guestPage.status, 200);
    assert.match(guestPage.headers.get('content-security-policy'), /script-src 'self';/);
    assert.match(guestPage.headers.get('content-security-policy'), /frame-ancestors 'none'/);
    assert.equal(guestPage.headers.get('x-frame-options'), 'DENY');
    assert.equal((await fetch(origin + '/data/js/pitch-b1.js')).status, 404);
    const status = await request('/api/auth/status');
    assert.equal(status.response.headers.get('cache-control'), 'no-store');
    assert.equal(status.response.headers.get('cross-origin-resource-policy'), 'same-origin');
    assert.equal((await request('/api/profile')).response.status, 401);
    assert.deepEqual((await request('/api/auth/status')).content, { user: null });
    assert.notEqual(first.cookie, second.cookie);
    assert.equal(first.content.user.email, firstEmail);
    assert.equal(second.content.user.email, secondEmail);
  });

  await t.test('two sessions access their own settings and reject cross-user fields and requests', async () => {
    const firstSettings = { displayName: 'Người học A', timeZone: 'Asia/Ho_Chi_Minh', dailyGoal: 25 };
    const save = await request('/api/profile', { method: 'PATCH', cookie: first.cookie, payload: firstSettings });
    assert.deepEqual(save.content.user, { email: firstEmail, ...firstSettings });
    const readSecond = await request('/api/profile', { cookie: second.cookie });
    assert.equal(readSecond.content.user.email, secondEmail);
    assert.equal(readSecond.content.user.displayName, '');
    const spoof = await request('/api/profile', {
      method: 'PATCH', cookie: second.cookie, payload: { ...firstSettings, userId: firstEmail },
    });
    assert.equal(spoof.response.status, 400);
    const foreign = await request('/api/profile', {
      method: 'PATCH', cookie: second.cookie, payload: firstSettings, requestOrigin: 'https://foreign.example',
    });
    assert.equal(foreign.response.status, 403);
    const targetedRead = await request('/api/profile?email=' + firstEmail, { cookie: second.cookie });
    assert.equal(targetedRead.content.user.email, secondEmail);
  });

  await t.test('parallel requests share one refresh and expired application sessions are denied', async () => {
    const hash = createHash('sha256').update(first.cookie.split('=')[1]).digest('hex');
    await pool.query('UPDATE identity_sessions SET refresh_after = 1 WHERE token_hash = $1', [hash]);
    const responses = await Promise.all(Array.from({ length: 4 }, () => request('/api/profile', { cookie: first.cookie })));
    assert.ok(responses.every((result) => result.response.status === 200));
    assert.equal(refreshes, 1);
    const otherHash = createHash('sha256').update(second.cookie.split('=')[1]).digest('hex');
    await pool.query('UPDATE identity_sessions SET expires_at = 1 WHERE token_hash = $1', [otherHash]);
    const expired = await request('/api/profile', { cookie: second.cookie });
    assert.equal(expired.response.status, 401);
    assert.match(expired.response.headers.get('set-cookie'), /Max-Age=0/);
  });

  await t.test('password recovery changes credentials and invalidates old application sessions', async () => {
    await delay(1100); // Respect the provider's configured per-address email interval.
    const forgot = await request('/api/auth/forgot', { method: 'POST', payload: { email: firstEmail } });
    const unknown = await request('/api/auth/forgot', { method: 'POST', payload: { email: randomEmail() } });
    assert.equal(forgot.response.status, 202);
    assert.equal(unknown.response.status, forgot.response.status);
    assert.deepEqual(unknown.content, forgot.content);
    const mail = await mailCode(firstEmail, first.mailId);
    const wrongPurpose = await request('/api/auth/confirm', {
      method: 'POST', payload: { email: firstEmail, code: mail.code },
    });
    assert.equal(wrongPurpose.response.status, 401);
    assert.equal(wrongPurpose.cookie, undefined);
    const reset = await request('/api/auth/reset', {
      method: 'POST', payload: { email: firstEmail, code: mail.code, password: newPassword },
    });
    assert.equal(reset.response.status, 200, JSON.stringify(reset.content));
    assert.equal((await request('/api/profile', { cookie: first.cookie })).response.status, 401);
    const oldCredential = await request('/api/auth/sign-in', {
      method: 'POST', payload: { email: firstEmail, password },
    });
    assert.equal(oldCredential.response.status, 401);
  });

  await t.test('provider-side change with interrupted finalization still revokes local sessions', async () => {
    const existing = await request('/api/auth/sign-in', {
      method: 'POST', payload: { email: secondEmail, password },
    });
    assert.equal(existing.response.status, 200);
    const forgot = await request('/api/auth/forgot', { method: 'POST', payload: { email: secondEmail } });
    assert.equal(forgot.response.status, 202);
    const mail = await mailCode(secondEmail, second.mailId);
    const finish = store.finishPasswordReset;
    store.finishPasswordReset = async () => { throw new Error('Simulated write interruption'); };
    try {
      const reset = await request('/api/auth/reset', {
        method: 'POST', payload: { email: secondEmail, code: mail.code, password: newPassword },
      });
      assert.equal(reset.response.status, 503);
      assert.equal((await request('/api/profile', { cookie: existing.cookie })).response.status, 401);
      const duringReset = await request('/api/auth/sign-in', {
        method: 'POST', payload: { email: secondEmail, password: newPassword },
      });
      assert.equal(duringReset.response.status, 401);
      await pool.query('UPDATE identity_profiles SET reset_until = 0 WHERE reset_until > 0');
      const afterReset = await request('/api/auth/sign-in', {
        method: 'POST', payload: { email: secondEmail, password: newPassword },
      });
      assert.equal(afterReset.response.status, 200);
    } finally {
      store.finishPasswordReset = finish;
    }
  });

  await t.test('failed sign-in attempts are throttled per normalized email', async () => {
    const email = randomEmail();
    for (let attempt = 0; attempt < 5; attempt++) {
      const result = await request('/api/auth/sign-in', { method: 'POST', payload: { email, password } });
      assert.equal(result.response.status, 401);
    }
    const limited = await request('/api/auth/sign-in', { method: 'POST', payload: { email: email.toUpperCase(), password } });
    assert.equal(limited.response.status, 429);
    assert.ok(Number(limited.response.headers.get('retry-after')) > 0);
  });

  await t.test('the HTTPS policy uses a secure host-bound cookie', async () => {
    const httpsOrigin = 'https://identity.example.com';
    const secureApp = createApp({
      assetRoot: join(__dirname, '../../dist/preview'), store, provider, origin: httpsOrigin,
    });
    secureApp.listen(0, '127.0.0.1');
    await once(secureApp, 'listening');
    try {
      const { port } = secureApp.address();
      const result = await fetch(`http://127.0.0.1:${port}/api/auth/sign-in`, {
        method: 'POST',
        headers: { Origin: httpsOrigin, 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: firstEmail, password: newPassword }),
      });
      assert.equal(result.status, 200);
      assert.match(result.headers.get('strict-transport-security'), /max-age=31536000/);
      assert.match(result.headers.get('set-cookie'), /^__Host-chieng_session=.*; Path=\/; HttpOnly; SameSite=Lax; Max-Age=\d+; Secure$/);
    } finally {
      await new Promise((resolve) => secureApp.close(resolve));
    }
  });

  await t.test('Chromium renders the signed-in profile, saves settings and signs out', async () => {
    const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH;
    const browser = await chromium.launch(executablePath ? { executablePath } : {});
    try {
      const page = await browser.newPage();
      await page.route('**/*', (route) => route.request().url().startsWith(origin + '/') ? route.continue() : route.abort());
      await page.goto(origin);
      await page.getByRole('button', { name: 'Tài khoản', exact: true }).click();
      await page.getByLabel('Email', { exact: true }).fill(firstEmail);
      await page.getByLabel('Mật khẩu', { exact: true }).fill(newPassword);
      await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
      await expect(page.getByRole('heading', { name: 'Hồ sơ của bạn' })).toBeVisible();
      await expect(page.getByLabel('Tên hiển thị')).toHaveValue('Người học A');
      await page.getByLabel('Tên hiển thị').fill('Hồ sơ đã cập nhật');
      await page.getByRole('button', { name: 'Lưu hồ sơ' }).click();
      await expect(page.getByRole('status')).toContainText('Đã lưu hồ sơ');
      const sessionCookie = (await page.context().cookies()).find(({ name }) => name === 'chieng_session');
      assert.equal(sessionCookie.httpOnly, true);
      await page.reload();
      await page.getByRole('button', { name: 'Hồ sơ', exact: true }).click();
      await expect(page.getByLabel('Tên hiển thị')).toHaveValue('Hồ sơ đã cập nhật');
      await page.getByRole('button', { name: 'Đăng xuất' }).click();
      await expect(page.getByRole('status')).toContainText('Đã đăng xuất');
      const replay = await request('/api/profile', { cookie: sessionCookie.name + '=' + sessionCookie.value });
      assert.equal(replay.response.status, 401);
    } finally {
      await browser.close();
    }
  });
});
