const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { Pool } = require('pg');

const loopback = new Set(['127.0.0.1', 'localhost', '::1', '[::1]']);

function databaseConfig(env) {
  const database = new URL(env.DATABASE_URL);
  const local = loopback.has(database.hostname);
  if (!['postgres:', 'postgresql:'].includes(database.protocol) || !database.hostname ||
      database.searchParams.has('host') || env.NODE_TLS_REJECT_UNAUTHORIZED === '0') {
    throw new Error('Unsafe PostgreSQL or TLS configuration');
  }
  const modes = database.searchParams.getAll('sslmode');
  if (!local && (modes.length !== 1 || modes[0] !== 'verify-full')) {
    throw new Error('Remote PostgreSQL requires sslmode=verify-full');
  }
  return { local, connectionString: database.href };
}

function createPool(env) {
  const { connectionString } = databaseConfig(env);
  const pool = new Pool({ connectionString, connectionTimeoutMillis: 5000, application_name: 'chieng-identity' });
  pool.on('error', () => console.error('PostgreSQL idle connection failed'));
  return pool;
}

function identityConfig(env) {
  const origin = new URL(env.APP_ORIGIN);
  const localWeb = origin.protocol === 'http:' && loopback.has(origin.hostname) &&
    loopback.has(env.BIND_ADDRESS || '127.0.0.1');
  const provider = new URL(env.SUPABASE_URL);
  const key = Buffer.from(env.SESSION_TOKEN_KEY || '', 'base64');
  if (key.length !== 32 || key.toString('base64') !== env.SESSION_TOKEN_KEY ||
      provider.protocol !== 'https:' || provider.origin !== env.SUPABASE_URL.replace(/\/$/, '') ||
      origin.origin !== env.APP_ORIGIN || !(localWeb || origin.protocol === 'https:')) {
    throw new Error('Invalid origin, Supabase URL or session key');
  }
  const publicKey = env.SUPABASE_PUBLISHABLE_KEY || '';
  if (!/^sb_publishable_[A-Za-z0-9_-]+$/.test(publicKey)) {
    let role;
    try {
      const parts = publicKey.split('.');
      if (parts.length === 3) role = JSON.parse(Buffer.from(parts[1], 'base64url')).role;
    } catch { /* The gateway verifies the actual credential. */ }
    if (role !== 'anon') throw new Error('Use a Supabase publishable key or legacy anon key');
  }
  return { key, authUrl: new URL('/auth/v1', provider).href, publicKey,
    development: localWeb && databaseConfig(env).local };
}

function migrationSql() {
  const files = ['001-identity.sql', '002-identity-access.sql', '003-progress.sql'];
  return ['SET LOCAL search_path = public', ...files.map(file =>
    readFileSync(join(__dirname, 'migrations', file), 'utf8'))].join(';\n');
}

async function verifyDatabase(pool) {
  const { rows: [role] } = await pool.query(`SELECT current_user = 'chieng_runtime' AND NOT
    (rolsuper OR rolbypassrls OR rolcreaterole OR rolcreatedb OR rolreplication
     OR has_schema_privilege(current_user, 'public', 'CREATE')
     OR has_database_privilege(current_database(), 'CREATE')
     OR EXISTS (SELECT FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
       WHERE n.nspname = 'auth' AND c.relname IN ('users', 'refresh_tokens')
       AND has_schema_privilege(n.oid, 'USAGE')
       AND (has_any_column_privilege(c.oid, 'SELECT,INSERT,UPDATE,REFERENCES')
         OR has_table_privilege(c.oid, 'DELETE,TRUNCATE,TRIGGER')))
     OR EXISTS (SELECT FROM pg_auth_members WHERE member = r.oid)) AS restricted
    FROM pg_roles r WHERE rolname = current_user`);
  if (!role?.restricted) throw new Error('Database runtime role is missing or privileged');

  const { rows } = await pool.query(`SELECT c.relname, c.relrowsecurity,
    pg_get_userbyid(c.relowner) = current_user AS owns_table,
    has_table_privilege(c.oid, 'SELECT') AND has_table_privilege(c.oid, 'INSERT')
      AS can_write, has_table_privilege(c.oid, 'UPDATE') AS can_update,
    has_table_privilege(c.oid, 'DELETE') AS can_delete,
    has_table_privilege(c.oid, 'TRUNCATE,REFERENCES,TRIGGER') AS excess,
    EXISTS (SELECT FROM pg_policy p WHERE p.polrelid = c.oid AND p.polname = 'chieng_backend'
      AND (current_user::regrole)::oid = ANY(p.polroles)) AS backend_policy,
    EXISTS (SELECT FROM pg_roles r WHERE r.rolname IN ('anon','authenticated','service_role')
      AND (has_table_privilege(r.oid, c.oid, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER')
        OR has_any_column_privilege(r.oid, c.oid, 'SELECT,INSERT,UPDATE,REFERENCES'))) AS exposed
    FROM pg_class c WHERE c.relnamespace = 'public'::regnamespace AND c.relkind = 'r'
      AND c.relname IN ('identity_profiles','identity_sessions','identity_rate_limits','learning_progress','progress_operations')`);
  if (rows.length !== 5 || rows.some(row => !row.relrowsecurity || row.owns_table || !row.can_write ||
      row.can_update !== (row.relname !== 'progress_operations') ||
      row.can_delete !== ['identity_sessions', 'identity_rate_limits'].includes(row.relname) || row.excess || !row.backend_policy || row.exposed)) {
    throw new Error('Identity table privileges or row policies require review');
  }
}

async function verifyAuthSettings(authUrl, publicKey) {
  const response = await fetch(authUrl + '/settings', {
    headers: { apikey: publicKey }, redirect: 'error', signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error('Supabase Auth settings unavailable');
  const settings = await response.json();
  if (settings.external?.email !== true || settings.mailer_autoconfirm !== false ||
      typeof settings.disable_signup !== 'boolean' || settings.saml_enabled === true || Object.entries(settings.external).some(
        ([name, enabled]) => name !== 'email' && enabled === true)) {
    throw new Error('Review email signup, confirmation and enabled sign-in providers');
  }
  return { signupOpen: !settings.disable_signup };
}

module.exports = { createPool, databaseConfig, identityConfig, migrationSql, verifyDatabase, verifyAuthSettings };
