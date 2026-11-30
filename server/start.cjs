const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { Pool } = require('pg');
const { createApp } = require('./app.cjs');
const { createIdentityStore } = require('./identity-store.cjs');
const { createProvider } = require('./provider.cjs');

async function start() {
  const {
    DATABASE_URL, SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, SESSION_TOKEN_KEY,
    APP_ORIGIN, TRUST_PROXY_IP, PORT = '3000', BIND_ADDRESS = '127.0.0.1',
  } = process.env;
  if (![DATABASE_URL, SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, SESSION_TOKEN_KEY, APP_ORIGIN].every(Boolean)) {
    throw new Error('Required identity configuration is missing');
  }
  const key = Buffer.from(SESSION_TOKEN_KEY, 'base64');
  const origin = new URL(APP_ORIGIN);
  const loopback = ['127.0.0.1', 'localhost', '::1', '[::1]'];
  const local = origin.protocol === 'http:' && loopback.includes(origin.hostname) && loopback.includes(BIND_ADDRESS);
  const database = new URL(DATABASE_URL);
  const sslModes = database.searchParams.getAll('sslmode');
  if (!['postgres:', 'postgresql:'].includes(database.protocol) || !database.hostname ||
      database.searchParams.has('host') || process.env.NODE_TLS_REJECT_UNAUTHORIZED === '0') {
    throw new Error('Unsafe PostgreSQL or TLS configuration');
  }
  if (!loopback.includes(database.hostname) && (sslModes.length !== 1 || sslModes[0] !== 'verify-full')) {
    throw new Error('Remote PostgreSQL requires sslmode=verify-full');
  }
  if (key.length !== 32 || new URL(SUPABASE_URL).protocol !== 'https:' ||
      origin.origin !== APP_ORIGIN || !(local || origin.protocol === 'https:')) {
    throw new Error('Identity configuration is invalid');
  }

  const pool = new Pool({ connectionString: DATABASE_URL, connectionTimeoutMillis: 5000 });
  pool.on('error', () => console.error('PostgreSQL idle connection failed'));
  try {
    const store = createIdentityStore(pool, key);
    // The migration lock prevents two instances from applying schema changes at once.
    await store.migrate(readFileSync(join(__dirname, 'migrations/001-identity.sql'), 'utf8'));
    const assetRoot = join(__dirname, '../dist/preview');
    readFileSync(join(assetRoot, 'index.html'));
    const app = createApp({
      assetRoot, store, provider: createProvider(new URL('/auth/v1', SUPABASE_URL).href, SUPABASE_PUBLISHABLE_KEY),
      origin: APP_ORIGIN, trustedProxyIp: TRUST_PROXY_IP,
    });
    const cleanup = () => store.cleanup(Date.now()).catch(() => console.error('Identity cleanup failed'));
    await cleanup();
    const timer = setInterval(cleanup, 3600000).unref();
    app.on('error', () => {
      console.error('Account runtime could not listen');
      clearInterval(timer);
      pool.end().finally(() => { process.exitCode = 1; });
    });
    app.listen(Number(PORT), BIND_ADDRESS, () => console.log('ChiEng account runtime ready'));
    for (const signal of ['SIGTERM', 'SIGINT']) {
      process.once(signal, () => {
        clearInterval(timer);
        app.close(() => pool.end());
      });
    }
  } catch (error) {
    await pool.end();
    throw error;
  }
}

start().catch(() => {
  console.error('Account runtime failed to initialize. Check identity settings, PostgreSQL and the preview build.');
  process.exitCode = 1;
});
