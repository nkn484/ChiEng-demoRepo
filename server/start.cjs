const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { createPool, identityConfig, migrationSql, verifyDatabase } = require('./supabase.cjs');
const { createApp } = require('./app.cjs');
const { createIdentityStore } = require('./identity-store.cjs');
const { createProvider } = require('./provider.cjs');

async function start() {
  const { APP_ORIGIN, TRUST_PROXY_IP, PORT = '3000', BIND_ADDRESS = '127.0.0.1' } = process.env;
  const { key, authUrl, publicKey, development } = identityConfig(process.env);
  const pool = createPool(process.env);
  try {
    const store = createIdentityStore(pool, key);
    if (development) await store.migrate(migrationSql());
    else await verifyDatabase(pool);
    const assetRoot = join(__dirname, '../dist/preview');
    readFileSync(join(assetRoot, 'index.html'));
    const app = createApp({
      assetRoot, store, provider: createProvider(authUrl, publicKey),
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
