import { refreshSession,currentSession } from './modules/api.js';
import { mountPlatform } from './modules/platform.js';
window.__PKG = 1;
if (new URLSearchParams(location.search).get('legacy') === '1') {
  location.replace('/legacy.html' + location.hash);
} else {
  try { await refreshSession(); } catch { /* Reuse only the local identity; server authorization is never cached. */ }
  const {user}=currentSession();window.__CH_USER=user?.id;window.__CH_TIMEZONE=user?.profile?.timezone||'Asia/Ho_Chi_Minh';
  await import('./legacy-runtime.js');
  mountPlatform();
}
