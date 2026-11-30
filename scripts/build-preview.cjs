const fs = require('node:fs');
const path = require('node:path');
const { gzipSync } = require('node:zlib');
const lesson = require('../tests/fixtures/lesson.json');

const root = path.join(__dirname, '..');
const output = path.join(root, 'dist', 'preview');
const entry = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const appAssets = [...entry.matchAll(/(?:src|href)="(app\/[^"]+|lib\/hanzi-writer\.min\.js)"/g)]
  .map((match) => match[1]);

function write(relativePath, content) {
  const target = path.join(output, relativePath);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, content);
}

const files = new Map([
  ['index.html', Buffer.from(entry)],
  ...appAssets.map((asset) => [asset, fs.readFileSync(path.join(root, asset))]),
]);
for (const [asset, content] of files) write(asset, content);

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
for (const [key, data] of Object.entries(sample)) {
  write(`data/js/${key}.js`, `window.__HD[${JSON.stringify(key)}] = ${JSON.stringify(data)};\n`);
}
write('audio/b1/smoke-tone.mp3', fs.readFileSync(path.join(root, 'tests/fixtures/smoke-tone.mp3')));

const sizes = [...files].map(([file, data]) => ({ file, bytes: data.length, gzipBytes: gzipSync(data).length }));
const totals = sizes.reduce((sum, file) => ({
  bytes: sum.bytes + file.bytes,
  gzipBytes: sum.gzipBytes + file.gzipBytes,
}), { bytes: 0, gzipBytes: 0 });

write('bundle-sizes.json', JSON.stringify({ totals, files: sizes }, null, 2) + '\n');
console.log(`Prepared dist/preview with ${totals.bytes} bytes of app assets (${totals.gzipBytes} gzip bytes).`);
