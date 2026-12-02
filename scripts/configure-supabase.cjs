const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const baseline = require('../supabase/auth-settings.json');

async function configure({ projectRef, accessToken, apply, request = fetch }) {
  if (process.env.NODE_TLS_REJECT_UNAUTHORIZED === '0') throw new Error('TLS verification is required');
  if (!/^[a-z0-9]{20}$/.test(projectRef || '') || !accessToken) {
    throw new Error('Set SUPABASE_PROJECT_REF and SUPABASE_ACCESS_TOKEN for the staging project');
  }
  const html = readFileSync(join(__dirname, '../supabase/templates/code.html'), 'utf8');
  const desired = { ...baseline, mailer_templates_confirmation_content: html, mailer_templates_recovery_content: html };
  const url = 'https://api.supabase.com/v1/projects/' + projectRef + '/config/auth';
  async function call(method, changes) {
    const res = await request(url, {
      method, headers: { Authorization: 'Bearer ' + accessToken, 'Content-Type': 'application/json' },
      body: changes && JSON.stringify(changes), redirect: 'error', signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) throw new Error('Supabase Management API returned HTTP ' + res.status);
    return res;
  }
  async function diff() {
    const current = await (await call('GET')).json();
    if (!current || !Object.hasOwn(current, 'mailer_autoconfirm')) throw new Error('Unexpected auth configuration');
    return Object.fromEntries(Object.entries(desired).filter(([key, value]) => current[key] !== value));
  }
  const changes = await diff();
  if (apply && Object.keys(changes).length) {
    await call('PATCH', changes);
    if (Object.keys(await diff()).length) throw new Error('Some auth settings still differ after applying');
  }
  return Object.keys(changes);
}

if (require.main === module) {
  const args = process.argv.slice(2);
  const apply = args.length === 1 && args[0] === '--apply';
  if (args.length && !apply) {
    console.error('Use no argument for a read-only comparison or --apply to update the target');
    process.exitCode = 2;
  } else {
    configure({ projectRef: process.env.SUPABASE_PROJECT_REF, accessToken: process.env.SUPABASE_ACCESS_TOKEN, apply })
      .then(fields => console.log(fields.length ? (apply ? 'Applied and verified: ' : 'Differences: ') + fields.join(', ') : 'Auth settings match'))
      .catch(error => {
        const safe = ['Set SUPABASE_PROJECT_REF', 'Supabase Management API returned HTTP ',
          'Unexpected auth configuration', 'Some auth settings still differ', 'TLS verification is required'];
        console.error(safe.some(prefix => error.message.startsWith(prefix)) ? error.message : 'Management API check failed');
        process.exitCode = 1;
      });
  }
}

module.exports = { configure };
