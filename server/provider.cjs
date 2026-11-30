const { AuthClient } = require('@supabase/auth-js');

class ProviderRejection extends Error {}

function createProvider(url, key) {
  function createAuth() {
    return new AuthClient({
      url,
      headers: { apikey: key, Authorization: `Bearer ${key}` },
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
      storageKey: 'chieng-backend-auth',
      fetch: (input, options) => fetch(input, { ...options, redirect: 'error', signal: AbortSignal.timeout(8000) }),
    });
  }

  function checked(result) {
    if (result.error) {
      const status = result.error.status;
      if (status >= 400 && status < 500 && status !== 429) throw new ProviderRejection();
      throw new Error('Identity provider is unavailable');
    }
    return result.data;
  }

  function session(result) {
    const { session: active, user } = checked(result);
    if (!active?.refresh_token || !active.expires_at || !user?.id || !user.email) {
      throw new ProviderRejection();
    }
    return {
      userId: user.id,
      email: user.email,
      refreshToken: active.refresh_token,
      expiresAt: active.expires_at * 1000,
    };
  }

  return {
    async register(email, password) {
      checked(await createAuth().signUp({ email, password }));
    },
    async confirm(email, token) {
      return session(await createAuth().verifyOtp({ email, token, type: 'signup' }));
    },
    async signIn(email, password) {
      return session(await createAuth().signInWithPassword({ email, password }));
    },
    async refresh(refreshToken) {
      return session(await createAuth().refreshSession({ refresh_token: refreshToken }));
    },
    async requestReset(email) {
      checked(await createAuth().resetPasswordForEmail(email));
    },
    async recover(email, token) {
      const auth = createAuth();
      const { user } = checked(await auth.verifyOtp({ email, token, type: 'recovery' }));
      return {
        userId: user.id,
        async changePassword(password) {
          checked(await auth.updateUser({ password }));
        },
        async revokeProviderSessions() {
          const { error } = await auth.signOut({ scope: 'global' });
          if (error) throw new Error('Provider session revocation failed');
        },
      };
    },
  };
}

module.exports = { createProvider, ProviderRejection };
