const { createPool, identityConfig, verifyAuthSettings, verifyDatabase } = require('../server/supabase.cjs');

async function check() {
  const config = identityConfig(process.env);
  if (!process.env.APP_ORIGIN.startsWith('https:')) throw new Error('Use the staging HTTPS origin');
  const pool = createPool(process.env);
  try {
    await verifyDatabase(pool);
    console.log('PostgreSQL runtime role, table privileges and RLS OK');
    const { signupOpen } = await verifyAuthSettings(config.authUrl, config.publicKey);
    console.log('Email confirmation OK. Public signup is ' + (signupOpen ? 'open' : 'closed'));
  } finally {
    await pool.end();
  }
}

check().catch(error => {
  // Connection, URL and driver errors can contain secrets. Only expose our own check results.
  const known = ['Database runtime role is missing or privileged', 'Identity table privileges or row policies require review',
    'Review email signup, confirmation and enabled sign-in providers', 'Supabase Auth settings unavailable'];
  console.error(known.includes(error.message) ? error.message : 'Check failed. Verify the backend settings, TLS and connectivity.');
  process.exitCode = 1;
});
