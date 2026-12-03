const { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes } = require('node:crypto');

const tokenHash = (token) => createHash('sha256').update(token).digest('hex');

function createIdentityStore(pool, key) {
  async function transaction(work) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const output = await work(client);
      await client.query('COMMIT');
      return output;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  function encrypt(token, hash) {
    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', key, iv);
    cipher.setAAD(Buffer.from(hash));
    const encrypted = Buffer.concat([cipher.update(token, 'utf8'), cipher.final()]);
    return Buffer.concat([iv, cipher.getAuthTag(), encrypted]).toString('base64');
  }

  function decrypt(token, hash) {
    const buffer = Buffer.from(token, 'base64');
    const decipher = createDecipheriv('aes-256-gcm', key, buffer.subarray(0, 12));
    decipher.setAAD(Buffer.from(hash));
    decipher.setAuthTag(buffer.subarray(12, 28));
    return Buffer.concat([decipher.update(buffer.subarray(28)), decipher.final()]).toString('utf8');
  }

  async function ensureProfile(client, userId) {
    await client.query('INSERT INTO public.identity_profiles (user_id) VALUES ($1) ON CONFLICT DO NOTHING', [userId]);
  }

  return {
    async migrate(sql) {
      await transaction(async (client) => {
        await client.query('SELECT pg_advisory_xact_lock(932608157)');
        await client.query(sql);
      });
    },

    async createSession(token, session, expiresAt, authStartedAt, now) {
      const hash = tokenHash(token);
      return transaction(async (client) => {
        await ensureProfile(client, session.userId);
        const { rows: [profile] } = await client.query(
          'SELECT revoked_before, reset_until FROM public.identity_profiles WHERE user_id = $1 FOR UPDATE',
          [session.userId],
        );
        if (Number(profile.revoked_before) >= authStartedAt || Number(profile.reset_until) > now) return false;
        await client.query(`INSERT INTO public.identity_sessions
          (token_hash, user_id, email, refresh_token, refresh_after, expires_at) VALUES ($1,$2,$3,$4,$5,$6)`,
        [hash, session.userId, session.email, encrypt(session.refreshToken, hash), session.expiresAt, expiresAt]);
        return true;
      });
    },

    async getSession(token, now, refresh) {
      const hash = tokenHash(token);
      const live = (row) => row && Number(row.expires_at) > now;
      const toIdentity = (row) => ({ userId: row.user_id, email: row.email });
      const select = `SELECT user_id, email, refresh_after, expires_at FROM public.identity_sessions WHERE token_hash = $1`;
      const { rows: [active] } = await pool.query(select, [hash]);
      if (!live(active)) return null;
      if (Number(active.refresh_after) > now) return toIdentity(active);

      return transaction(async (client) => {
        const { rows: [row] } = await client.query(`SELECT user_id, email, refresh_token, refresh_after, expires_at
          FROM public.identity_sessions WHERE token_hash = $1 FOR UPDATE`, [hash]);
        if (!live(row)) return null;
        if (Number(row.refresh_after) > now) return toIdentity(row);

        const renewed = await refresh(decrypt(row.refresh_token, hash));
        if (!renewed || renewed.userId !== row.user_id || renewed.expiresAt <= now) {
          await client.query('DELETE FROM public.identity_sessions WHERE token_hash = $1', [hash]);
          return null;
        }
        await client.query(`UPDATE public.identity_sessions SET email = $2, refresh_token = $3, refresh_after = $4
          WHERE token_hash = $1`, [hash, renewed.email, encrypt(renewed.refreshToken, hash), renewed.expiresAt]);
        return { userId: row.user_id, email: renewed.email };
      });
    },

    async deleteSession(token) {
      await pool.query('DELETE FROM public.identity_sessions WHERE token_hash = $1', [tokenHash(token)]);
    },

    async beginPasswordReset(userId, now) {
      const deadline = now + 5 * 60 * 1000;
      return transaction(async (client) => {
        await ensureProfile(client, userId);
        const result = await client.query(`UPDATE public.identity_profiles
          SET revoked_before = GREATEST(revoked_before, $2), reset_until = $3
          WHERE user_id = $1 AND reset_until <= $2`, [userId, now, deadline]);
        if (!result.rowCount) return null;
        await client.query('DELETE FROM public.identity_sessions WHERE user_id = $1', [userId]);
        return deadline;
      });
    },

    async finishPasswordReset(userId, deadline, now) {
      await pool.query(`UPDATE public.identity_profiles SET revoked_before = GREATEST(revoked_before, $3),
        reset_until = 0 WHERE user_id = $1 AND reset_until = $2`, [userId, deadline, now]);
    },

    async profile(userId, settings, token, now) {
      const columns = 'display_name AS "displayName", time_zone AS "timeZone", daily_goal AS "dailyGoal"';
      const sql = settings
        ? `UPDATE public.identity_profiles SET display_name = $2, time_zone = $3, daily_goal = $4
           WHERE user_id = $1 AND EXISTS (
             SELECT 1 FROM public.identity_sessions WHERE token_hash = $5 AND user_id = $1 AND expires_at > $6
           ) RETURNING ${columns}`
        : `SELECT ${columns} FROM public.identity_profiles WHERE user_id = $1`;
      const values = settings ? [userId, settings.displayName, settings.timeZone, settings.dailyGoal, tokenHash(token), now] : [userId];
      const { rows } = await pool.query(sql, values);
      return rows[0];
    },

    async progress(userId, token, operations, now) {
      return transaction(async client => {
        // Use the password reset lock order. Serialize batches for one account across devices.
        if (operations) await client.query('SELECT 1 FROM public.identity_profiles WHERE user_id=$1 FOR UPDATE', [userId]);
        const active = await client.query(`SELECT 1 FROM public.identity_sessions
          WHERE user_id=$1 AND token_hash=$2 AND expires_at>$3 FOR SHARE`, [userId, tokenHash(token), now()]);
        if (!active.rowCount) return null;
        const receipts = [];
        for (const op of operations || []) {
          const values = [userId, op.operation_id, op.key, op.done, op.score, op.source || 'practice'];
          const receipt = await client.query(`INSERT INTO public.progress_operations
            (user_id,operation_id,item_key,done,score,source) VALUES ($1,$2,$3,$4,$5,$6) ON CONFLICT DO NOTHING`, values);
          if (!receipt.rowCount) {
            const match = await client.query(`SELECT 1 FROM public.progress_operations WHERE user_id=$1
              AND operation_id=$2 AND item_key=$3 AND done=$4 AND score IS NOT DISTINCT FROM $5 AND source=$6`, values);
            if (!match.rowCount) throw new ProgressConflict();
            receipts.push({ operation_id: op.operation_id, duplicate: true });
            continue;
          }
          await client.query(`INSERT INTO public.learning_progress AS p (user_id,item_key,done,score)
            VALUES ($1,$2,$3,$4) ON CONFLICT (user_id,item_key) DO UPDATE
            SET done=p.done OR EXCLUDED.done, score=GREATEST(p.score,EXCLUDED.score), version=p.version+1
            WHERE (EXCLUDED.done AND NOT p.done) OR (EXCLUDED.score IS NOT NULL
              AND (p.score IS NULL OR EXCLUDED.score>p.score))`, [userId, op.key, op.done, op.score]);
          receipts.push({ operation_id: op.operation_id, duplicate: false });
        }
        const { rows: items } = await client.query(`SELECT item_key AS key, done, score, version
          FROM public.learning_progress WHERE user_id=$1 ORDER BY item_key`, [userId]);
        const duplicates = receipts.filter(receipt => receipt.duplicate).length;
        return { items, receipts, accepted: receipts.length - duplicates, duplicates };
      });
    },

    async limit(kind, identifier, now, windowMs, max) {
      const hash = createHmac('sha256', key).update(kind + '\0' + identifier).digest('hex');
      const { rows: [row] } = await pool.query(`INSERT INTO public.identity_rate_limits VALUES ($1, $2, 1)
        ON CONFLICT (rate_key) DO UPDATE SET
          attempts = CASE WHEN identity_rate_limits.reset_at <= $3 THEN 1
                          ELSE least(identity_rate_limits.attempts + 1, $4 + 1) END,
          reset_at = CASE WHEN identity_rate_limits.reset_at <= $3 THEN $2 ELSE identity_rate_limits.reset_at END
        RETURNING attempts, reset_at`, [hash, now + windowMs, now, max]);
      return row.attempts > max ? Math.max(1, Math.ceil((Number(row.reset_at) - now) / 1000)) : 0;
    },

    async cleanup(now) {
      await pool.query('DELETE FROM public.identity_sessions WHERE expires_at <= $1', [now]);
      await pool.query('DELETE FROM public.identity_rate_limits WHERE reset_at <= $1', [now]);
    },
  };
}

class ProgressConflict extends Error {}

module.exports = { createIdentityStore, ProgressConflict };
