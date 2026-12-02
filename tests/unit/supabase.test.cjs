const assert = require('node:assert/strict');
const { test } = require('node:test');
const { configure } = require('../../scripts/configure-supabase.cjs');
const { databaseConfig, identityConfig } = require('../../server/supabase.cjs');

const env = {
  SESSION_TOKEN_KEY: Buffer.alloc(32, 11).toString('base64'),
  SUPABASE_URL: 'https://fixture.supabase.co', SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_fixture',
  APP_ORIGIN: 'https://staging.example.test', DATABASE_URL: 'postgres://fixture.example.test/db?sslmode=verify-full',
};

test('deployment accepts public Auth keys, verified remote PostgreSQL and canonical origins', () => {
  assert.equal(identityConfig(env).development, false);
  assert.equal(databaseConfig(env).local, false);
  for (const role of ['anon', 'service_role']) {
    const key = 'fixture.' + Buffer.from(JSON.stringify({ role })).toString('base64url') + '.fixture';
    const parse = () => identityConfig({ ...env, SUPABASE_PUBLISHABLE_KEY: key });
    if (role === 'anon') assert.equal(parse().publicKey, key);
    else assert.throws(parse);
  }
  for (const overrides of [
    { SUPABASE_PUBLISHABLE_KEY: 'sb_secret_fixture' }, { SUPABASE_URL: env.SUPABASE_URL + '/other' },
    { APP_ORIGIN: 'http://staging.example.test' }, { SESSION_TOKEN_KEY: '' },
  ]) assert.throws(() => identityConfig({ ...env, ...overrides }));
  for (const url of ['postgres://db.test/db', 'postgres://db.test/db?sslmode=require',
    'postgres://localhost/db?host=db.test', env.DATABASE_URL + '&sslmode=disable']) {
    assert.throws(() => databaseConfig({ DATABASE_URL: url }));
  }
});

test('managed Auth configuration compares first, applies only known differences and verifies the result', async () => {
  const current = { mailer_autoconfirm: true, smtp_host: 'keep.example.test', custom_option: 42 };
  const methods = [];
  const options = {
    projectRef: 'abcdefghijklmnopqrst', accessToken: 'fixture',
    request: async (url, init) => {
      assert.equal(url, 'https://api.supabase.com/v1/projects/abcdefghijklmnopqrst/config/auth');
      assert.equal(init.redirect, 'error');
      methods.push(init.method);
      if (init.method === 'PATCH') {
        const patch = JSON.parse(init.body);
        assert.equal(patch.disable_signup, true);
        assert.equal(patch.mailer_otp_length, 8);
        assert.match(patch.mailer_templates_recovery_content, /{{ .Token }}/);
        assert.ok(!Object.hasOwn(patch, 'smtp_host') && !Object.hasOwn(patch, 'custom_option'));
        Object.assign(current, patch);
      }
      return Response.json(current);
    },
  };
  const fields = await configure(options);
  assert.ok(fields.includes('mailer_autoconfirm'));
  assert.deepEqual(methods, ['GET']);
  await configure({ ...options, apply: true });
  assert.deepEqual(await configure({ ...options, apply: true }), []);
  assert.deepEqual(methods, ['GET', 'GET', 'PATCH', 'GET', 'GET']);
});
