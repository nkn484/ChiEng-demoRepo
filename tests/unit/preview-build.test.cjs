const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { test } = require('node:test');

test('preview rebuild omits stale files and only includes the synthetic assets', (t) => {
  const source = join(__dirname, '../..');
  const tmp = mkdtempSync(join(tmpdir(), 'chieng-preview-test-'));
  t.after(() => rmSync(tmp, { recursive: true, force: true }));

  for (const path of ['index.html', 'app', 'lib', 'scripts/build-preview.cjs', 'server/preview-policy.cjs',
    'tests/fixtures/lesson.json', 'tests/fixtures/smoke-tone.mp3']) {
    const parent = join(tmp, path, '..');
    mkdirSync(parent, { recursive: true });
    cpSync(join(source, path), join(tmp, path), { recursive: true });
  }
  const preview = join(tmp, 'dist/preview');
  mkdirSync(preview, { recursive: true });
  writeFileSync(join(preview, 'stale-content.txt'), 'Previous build marker');
  execFileSync(process.execPath, [join(tmp, 'scripts/build-preview.cjs')]);
  assert.equal(existsSync(join(preview, 'stale-content.txt')), false);
  assert.equal(existsSync(join(preview, 'server')), false);
  assert.equal(existsSync(join(preview, 'audio/b1/smoke-tone.mp3')), true);
  assert.match(readFileSync(join(preview, 'index.html'), 'utf8'), /http-equiv="Content-Security-Policy"/);
});
