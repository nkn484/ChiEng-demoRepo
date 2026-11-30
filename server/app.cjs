const { createServer } = require('node:http');
const { createReadStream } = require('node:fs');
const { realpath, stat } = require('node:fs/promises');
const { extname, join, resolve } = require('node:path');
const { createAccounts } = require('./accounts.cjs');
const { previewCsp, previewPath } = require('./preview-policy.cjs');

const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.mp3': 'audio/mpeg',
};

function createApp({ assetRoot, ...identity }) {
  const accounts = createAccounts(identity);
  const root = resolve(assetRoot);
  const secure = identity.origin.startsWith('https:');
  return createServer({ requestTimeout: 20000, headersTimeout: 10000 }, async (request, response) => {
    let path;
    try {
      path = new URL(request.url, 'http://internal').pathname;
    } catch {
      return response.writeHead(400).end();
    }
    if (secure) response.setHeader('Strict-Transport-Security', 'max-age=31536000');
    if (path.startsWith('/api/')) return accounts(request, response, path);

    const asset = path === '/' ? 'index.html' : path.slice(1);
    if (!['GET', 'HEAD'].includes(request.method) || !previewPath.test(asset)) {
      response.writeHead(404).end();
      return;
    }
    try {
      const file = join(root, asset);
      if (await realpath(file) !== file) return response.writeHead(404).end();
      const info = await stat(file);
      if (!info.isFile()) return response.writeHead(404).end();
      if (asset === 'index.html') {
        response.setHeader('Content-Security-Policy', previewCsp + "; frame-ancestors 'none'");
        response.setHeader('X-Frame-Options', 'DENY');
        response.setHeader('Permissions-Policy', 'camera=(), microphone=(self), geolocation=()');
        response.setHeader('Cache-Control', 'no-cache');
      }
      response.writeHead(200, {
        'Content-Type': types[extname(asset)],
        'Content-Length': info.size,
        'X-Content-Type-Options': 'nosniff',
        'Referrer-Policy': 'same-origin',
      });
      if (request.method === 'HEAD') return response.end();
      createReadStream(file).on('error', () => response.destroy()).pipe(response);
    } catch {
      response.writeHead(404).end();
    }
  });
}

module.exports = { createApp };
