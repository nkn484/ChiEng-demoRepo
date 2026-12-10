import { readdir, readFile, stat } from 'node:fs/promises';
import { resolve, relative } from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
async function files(dir) {
  const result = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = resolve(dir, entry.name);
    if (entry.isDirectory()) result.push(...await files(path));
    else if (entry.isFile()) result.push(path);
  }
  return result.sort();
}
const assets = {};
for (const dir of ['audio', 'data/js', 'pics', 'lib']) {
  const paths = await files(resolve(root, dir));
  assets[dir] = { files: paths.length, bytes: 0 };
  for (const path of paths) assets[dir].bytes += (await stat(path)).size;
}
const books = [];
for (const id of ['b1', 'b2', 'b3', 'b4']) {
  const sandbox = { window: {} };
  const path = resolve(root, 'data/js', `${id}.js`);
  vm.runInNewContext(await readFile(path, 'utf8'), sandbox, { timeout: 5000 });
  const lessons = sandbox.window.__HD[id];
  if (!Array.isArray(lessons) || !lessons.length) throw new Error(`Invalid book ${id}`);
  books.push({ id, lessons: lessons.filter(l => l.num).length,
    introductions: lessons.filter(l => !l.num).length,
    blocks: lessons.reduce((sum, lesson) => sum + lesson.blocks.length, 0) });
}
const html = await readFile(resolve(root, 'index.html'), 'utf8');
console.log(JSON.stringify({ entry: relative(root, resolve(root, 'index.html')),
  entryBytes: Buffer.byteLength(html), assets, books,
  storagePrefix: 'hanyu.', note: 'Content inventory only; not a capacity benchmark.' }, null, 2));
