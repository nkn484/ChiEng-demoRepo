const { randomBytes } = require('node:crypto');
const { isIP } = require('node:net');
const { ProviderRejection } = require('./provider.cjs');

const { validItem } = require('../app/progress-model.js');
const { ProgressConflict } = require('./identity-store.cjs');
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const sessionLifetime = 7 * 86400;
const quarterHour = 15 * 60 * 1000;
const credentialPaths = new Set([
  '/api/auth/register', '/api/auth/confirm', '/api/auth/sign-in', '/api/auth/forgot', '/api/auth/reset',
]);
const writeMethods = new Map([
  ...[...credentialPaths, '/api/auth/sign-out'].map((path) => [path, 'POST']),
  ['/api/profile', 'PATCH'], ['/api/progress', 'POST'],
]);

class RequestError extends Error {
  constructor(status, message, headers) {
    super(message);
    this.status = status;
    this.headers = headers;
  }
}

const invalid = () => new RequestError(400, 'Dữ liệu không hợp lệ.');
const denied = () => new RequestError(401, 'Thông tin đăng nhập hoặc phiên không hợp lệ.');

function json(response, status, payload, headers) {
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'Cross-Origin-Resource-Policy': 'same-origin',
    ...headers,
  });
  response.end(JSON.stringify(payload));
}

async function readJson(request) {
  if (!/^application\/json(?:\s*;.*)?$/i.test(request.headers['content-type'] || '')) {
    throw new RequestError(415, 'Yêu cầu cần dùng JSON.');
  }
  const limit = 4096;
  if (Number(request.headers['content-length']) > limit) {
    throw new RequestError(413, 'Dữ liệu vượt kích thước cho phép.');
  }
  let raw = '';
  request.setEncoding('utf8');
  for await (const chunk of request.iterator({ destroyOnReturn: false })) {
    raw += chunk;
    if (Buffer.byteLength(raw) > limit) {
      throw new RequestError(413, 'Dữ liệu vượt kích thước cho phép.');
    }
  }
  let data;
  try {
    data = JSON.parse(raw);
  } catch {
    throw invalid();
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw invalid();
  return data;
}

function emailOf(value) {
  if (typeof value !== 'string') throw invalid();
  const email = value.trim().toLowerCase();
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw invalid();
  return email;
}

function passwordOf(value, min = 12) {
  if (typeof value !== 'string' || value.length < min || Buffer.byteLength(value) > 72) throw invalid();
  return value;
}

function codeOf(value) {
  if (typeof value !== 'string' || !/^\d{6,10}$/.test(value)) throw invalid();
  return value;
}

function settingsOf(value) {
  if (Object.keys(value).some((key) => !['displayName', 'timeZone', 'dailyGoal'].includes(key))) throw invalid();
  const { displayName, timeZone, dailyGoal } = value;
  if (typeof displayName !== 'string' || displayName.length > 80 ||
      /[\u0000-\u001f\u007f]/.test(displayName) ||
      typeof timeZone !== 'string' || timeZone.length > 80 ||
      !Number.isInteger(dailyGoal) || dailyGoal < 5 || dailyGoal > 120) throw invalid();
  try {
    new Intl.DateTimeFormat('vi', { timeZone });
  } catch {
    throw invalid();
  }
  return { displayName: displayName.trim(), timeZone, dailyGoal };
}

function createAccounts({ store, provider, origin, trustedProxyIp, now = Date.now }) {
  const secure = origin.startsWith('https:');
  const cookieName = secure ? '__Host-chieng_session' : 'chieng_session';

  function cookie(token, age) {
    return `${cookieName}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${age}${secure ? '; Secure' : ''}`;
  }

  function incomingToken(request) {
    for (const entry of (request.headers.cookie || '').split(';')) {
      const [name, value] = entry.trim().split('=');
      if (name === cookieName && /^[\w-]{43}$/.test(value || '')) return value;
    }
    return null;
  }

  async function throttle(kind, identifier, max) {
    const delay = await store.limit(kind, identifier, now(), quarterHour, max);
    if (delay) {
      throw new RequestError(429, 'Thử lại sau ít phút.', { 'Retry-After': String(delay) });
    }
  }

  async function publicRequest(path, method, request, response, token) {
    if (path === '/api/auth/sign-out') {
      if (token) await store.deleteSession(token);
      return json(response, 200, { ok: true }, { 'Set-Cookie': cookie('', 0) });
    }

    if (path === '/api/profile' || path === '/api/auth/status' || path === '/api/progress') {
      const identity = token && await store.getSession(token, now(), async (refreshToken) => {
        try {
          return await provider.refresh(refreshToken);
        } catch (error) {
          if (error instanceof ProviderRejection) return null;
          throw error;
        }
      });
      if (!identity) {
        const headers = token && path !== '/api/progress' ? { 'Set-Cookie': cookie('', 0) } : undefined;
        if (path === '/api/auth/status') return json(response, 200, { user: null }, headers);
        return json(response, 401, { message: denied().message }, headers);
      }
      if (path === '/api/progress') {
        if (request.headers['x-progress-account'] !== identity.userId) {
          return json(response, 409, { code: 'account_changed', message: 'Tài khoản đồng bộ đã thay đổi.' });
        }
        let operations;
        if (method === 'POST') {
          await throttle('progress:account', identity.userId, 600);
          const data = await readJson(request);
          operations = data.operations;
          if (Object.keys(data).some(key => !['version','operations'].includes(key)) ||
              data.version !== 1 || !Array.isArray(operations) || !operations.length || operations.length > 20 ||
              operations.some(op => !validItem(op) || typeof op.operation_id !== 'string' || !uuid.test(op.operation_id) ||
                (op.source !== undefined && !['guest_import','practice'].includes(op.source)) ||
                Object.keys(op).some(key => !['key','done','score','operation_id','source'].includes(key)))) throw invalid();
        }
        const result = await store.progress(identity.userId, token, operations, now);
        if (!result) throw denied();
        return json(response, 200, result);
      }
      let settings;
      if (method === 'PATCH') {
        const { expectedEmail, ...fields } = await readJson(request);
        // A form opened before another tab switched accounts belongs to the old session.
        if (expectedEmail !== undefined && expectedEmail !== identity.email) {
          throw new RequestError(409, 'Tài khoản đã thay đổi. Hãy mở lại hồ sơ.');
        }
        settings = settingsOf(fields);
      }
      const profile = await store.profile(identity.userId, settings, token, now());
      if (!profile) throw denied();
      return json(response, 200, { accountId: identity.userId, user: { email: identity.email, ...profile } });
    }

    const peer = request.socket.remoteAddress || 'unknown';
    const forwarded = request.headers['x-real-ip'];
    const ip = peer === trustedProxyIp && typeof forwarded === 'string' && isIP(forwarded) ? forwarded : peer;
    await throttle(path + ':ip', ip, 30);
    const data = await readJson(request);
    const email = emailOf(data.email);
    await throttle(path + ':email', email, 5);
    const startedAt = now();

    try {
      if (path === '/api/auth/register') {
        await provider.register(email, passwordOf(data.password));
        return json(response, 202, { ok: true });
      }
      if (path === '/api/auth/forgot') {
        await provider.requestReset(email);
        return json(response, 202, { ok: true });
      }
      if (path === '/api/auth/reset') {
        const code = codeOf(data.code);
        const password = passwordOf(data.password);
        const recovery = await provider.recover(email, code);
        // Commit local revocation before the provider mutates the password. The
        // timed guard covers in-flight sign-ins and a failure after the mutation.
        const deadline = await store.beginPasswordReset(recovery.userId, now());
        if (deadline === null) throw new RequestError(409, 'Đang xử lý một yêu cầu đặt lại mật khẩu.');
        await recovery.changePassword(password);
        try {
          await recovery.revokeProviderSessions();
        } catch {
          console.error('Provider session revocation failed after password reset');
        }
        await store.finishPasswordReset(recovery.userId, deadline, now());
        return json(response, 200, { ok: true });
      }

      const session = path === '/api/auth/confirm'
        ? await provider.confirm(email, codeOf(data.code))
        : await provider.signIn(email, passwordOf(data.password, 1));
      const newToken = randomBytes(32).toString('base64url');
      const expiresAt = now() + sessionLifetime * 1000;
      if (!await store.createSession(newToken, session, expiresAt, startedAt, now())) throw denied();
      if (token) await store.deleteSession(token);
      const profile = await store.profile(session.userId);
      return json(response, 200, { accountId: session.userId, user: { email: session.email, ...profile } }, {
        'Set-Cookie': cookie(newToken, sessionLifetime),
      });
    } catch (error) {
      if (!(error instanceof ProviderRejection)) throw error;
      // Registration and reset-request responses are identical for every account.
      if (path === '/api/auth/register' || path === '/api/auth/forgot') return json(response, 202, { ok: true });
      throw denied();
    }
  }

  return async (request, response, path) => {
    try {
      const method = request.method;
      const readable = ['/api/profile', '/api/auth/status', '/api/progress'].includes(path);
      const writable = writeMethods.get(path);
      if (!readable && !writable) throw new RequestError(404, 'Không tìm thấy.');
      if (!(readable && method === 'GET') && !(writable && method === writable)) {
        throw new RequestError(405, 'Phương thức không hỗ trợ.', {
          Allow: [readable && 'GET', writable].filter(Boolean).join(', '),
        });
      }
      if (method !== 'GET' && request.headers.origin !== origin) {
        throw new RequestError(403, 'Nguồn yêu cầu không hợp lệ.');
      }
      await publicRequest(path, method, request, response, incomingToken(request));
    } catch (error) {
      if (error instanceof ProgressConflict) return json(response, 409, { message: 'Mã thao tác đã dùng cho dữ liệu khác.' });
      if (error instanceof RequestError) return json(response, error.status, { message: error.message }, error.headers);
      console.error('Identity operation failed', { path });
      return json(response, 503, { message: 'Dịch vụ tài khoản tạm thời không khả dụng.' });
    }
  };
}

module.exports = { createAccounts };
