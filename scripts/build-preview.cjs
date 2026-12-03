const fs = require('node:fs');
const path = require('node:path');
const { gzipSync } = require('node:zlib');
const { previewCsp, previewPath } = require('../server/preview-policy.cjs');
const lesson = require('../tests/fixtures/lesson.json');

const root = fs.realpathSync(path.join(__dirname, '..'));
const dist = path.join(root, 'dist');
const output = path.join(dist, 'preview');
const entry = fs.readFileSync(path.join(root, 'index.html'), 'utf8')
  .replace('name="chieng-progress-edition" content="demo-v1"', 'name="chieng-progress-edition" content="sample-v1"')
  .replace(/^<link [^\n]*href="https:\/\/fonts\.(?:googleapis|gstatic)\.com[^"]*"[^\n]*>\n/gm, '')
  .replace(
    '<meta charset="utf-8">',
    `<meta charset="utf-8">\n<meta http-equiv="Content-Security-Policy" content="${previewCsp}">`,
  );
const appAssets = [...entry.matchAll(/(?:src|href)="(app\/[^"]+|lib\/hanzi-writer\.min\.js)"/g)]
  .map((match) => match[1]);

function write(directory, relativePath, content) {
  const target = path.join(directory, relativePath);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, content);
}

const files = new Map([
  ['index.html', Buffer.from(entry)],
  ...appAssets.map((asset) => {
    const source = path.join(root, asset);
    if (!previewPath.test(asset) || fs.realpathSync(source) !== source) {
      throw new Error('Unexpected preview source: ' + asset);
    }
    return [asset, fs.readFileSync(source)];
  }),
]);
const sample = {
  b1: lesson,
  b2: null,
  b3: null,
  b4: null,
  'b1-chars': {},
  'b1-tts': { m: {} },
  'games-b1': {},
  hsk: { vocab: [] },
  'hsk-idx': {},
  'hsk-tts': {},
};
const sizes = [...files].map(([file, data]) => ({ file, bytes: data.length, gzipBytes: gzipSync(data).length }));
const totals = sizes.reduce((sum, file) => ({
  bytes: sum.bytes + file.bytes,
  gzipBytes: sum.gzipBytes + file.gzipBytes,
}), { bytes: 0, gzipBytes: 0 });

fs.mkdirSync(dist, { recursive: true });
if (!fs.lstatSync(dist).isDirectory()) throw new Error('Expected a local dist directory');
const staging = fs.mkdtempSync(path.join(dist, 'preview-build-'));
try {
  for (const [asset, content] of files) write(staging, asset, content);
  for (const [key, data] of Object.entries(sample)) {
    write(staging, `data/js/${key}.js`, `window.__HD[${JSON.stringify(key)}] = ${JSON.stringify(data)};\n`);
  }
  write(staging, 'audio/b1/smoke-tone.mp3', fs.readFileSync(path.join(root, 'tests/fixtures/smoke-tone.mp3')));
  write(staging, 'bundle-sizes.json', JSON.stringify({ totals, files: sizes }, null, 2) + '\n');
  fs.rmSync(output, { recursive: true, force: true });
  fs.renameSync(staging, output);
} finally {
  fs.rmSync(staging, { recursive: true, force: true });
}
console.log(`Prepared dist/preview with ${totals.bytes} bytes of app assets (${totals.gzipBytes} gzip bytes).`);
