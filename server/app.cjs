const { createServer } = require('node:http');
const { createReadStream } = require('node:fs');
const { stat } = require('node:fs/promises');
const { extname, join } = require('node:path');
const { createAccounts } = require('./accounts.cjs');

const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.mp3': 'audio/mpeg',
};

function createApp({ assetRoot, ...identity }) {
  const accounts = createAccounts(identity);
  return createServer({ requestTimeout: 20000, headersTimeout: 10000 }, async (request, response) => {
    let path;
    try {
      path = new URL(request.url, 'http://internal').pathname;
    } catch {
      return response.writeHead(400).end();
    }
    if (path.startsWith('/api/')) return accounts(request, response, path);

    const asset = path === '/' ? '/index.html' : path;
    // Only the explicitly built guest preview may be served by this account runtime.
    const allowed = /^\/(?:index\.html|app\/[a-z-]+\.(?:js|css)|lib\/hanzi-writer\.min\.js|data\/js\/[a-z0-9-]+\.js|audio\/b1\/smoke-tone\.mp3)$/.test(asset);
    if (!['GET', 'HEAD'].includes(request.method) || !allowed) {
      response.writeHead(404).end();
      return;
    }
    try {
      const file = join(assetRoot, asset);
      const info = await stat(file);
      if (!info.isFile()) return response.writeHead(404).end();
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
