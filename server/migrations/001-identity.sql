CREATE TABLE IF NOT EXISTS identity_profiles (
  user_id uuid PRIMARY KEY,
  display_name varchar(80) NOT NULL DEFAULT '',
  time_zone varchar(80) NOT NULL DEFAULT 'Asia/Ho_Chi_Minh',
  daily_goal integer NOT NULL DEFAULT 10 CHECK (daily_goal BETWEEN 5 AND 120),
  revoked_before bigint NOT NULL DEFAULT 0
);

ALTER TABLE identity_profiles ADD COLUMN IF NOT EXISTS reset_until bigint NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS identity_sessions (
  token_hash text PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES identity_profiles(user_id) ON DELETE CASCADE,
  email text NOT NULL,
  refresh_token text NOT NULL,
  refresh_after bigint NOT NULL,
  expires_at bigint NOT NULL
);
CREATE INDEX IF NOT EXISTS identity_sessions_user ON identity_sessions(user_id);
CREATE INDEX IF NOT EXISTS identity_sessions_expiry ON identity_sessions(expires_at);

CREATE TABLE IF NOT EXISTS identity_rate_limits (
  rate_key text PRIMARY KEY,
  reset_at bigint NOT NULL,
  attempts integer NOT NULL CHECK (attempts > 0)
);
CREATE INDEX IF NOT EXISTS identity_rate_limits_expiry ON identity_rate_limits(reset_at);
