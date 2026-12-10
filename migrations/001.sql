CREATE TABLE IF NOT EXISTS users (
 id text PRIMARY KEY, email text UNIQUE NOT NULL, password text NOT NULL,
 role text NOT NULL DEFAULT 'learner' CHECK(role IN ('learner','editor','reviewer','admin')),
 profile jsonb NOT NULL DEFAULT '{}', created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS sessions (
 id text PRIMARY KEY, user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 csrf text NOT NULL, expires_at timestamptz NOT NULL, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS reset_tokens (
 id text PRIMARY KEY, user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 expires_at timestamptz NOT NULL
);
CREATE TABLE IF NOT EXISTS operations (
 user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE, id text NOT NULL,
 payload jsonb NOT NULL, created_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(user_id,id)
);
CREATE TABLE IF NOT EXISTS progress (
 user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE, lesson_id text NOT NULL,
 state jsonb NOT NULL, updated_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(user_id,lesson_id)
);
CREATE TABLE IF NOT EXISTS attempts (
 id text NOT NULL, user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 content_version text NOT NULL, question_id text NOT NULL, answers jsonb NOT NULL,
 score integer NOT NULL CHECK(score BETWEEN 0 AND 100), seed integer NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(user_id,id)
);
CREATE TABLE IF NOT EXISTS reviews (
 user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE, id text NOT NULL,
 item_id text NOT NULL, grade integer NOT NULL CHECK(grade BETWEEN 0 AND 5),
 reviewed_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(user_id,id)
);
CREATE INDEX IF NOT EXISTS reviews_item ON reviews(user_id,item_id,reviewed_at);
CREATE TABLE IF NOT EXISTS games (
 user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE, id text NOT NULL,
 game text NOT NULL, score integer NOT NULL CHECK(score BETWEEN 0 AND 100),
 created_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(user_id,id)
);
CREATE TABLE IF NOT EXISTS drafts (
 id text PRIMARY KEY, document jsonb NOT NULL, status text NOT NULL DEFAULT 'draft',
 revision integer NOT NULL DEFAULT 1, created_by text REFERENCES users(id) ON DELETE SET NULL,
 updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS publications (
 version text PRIMARY KEY, document jsonb NOT NULL, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS settings (key text PRIMARY KEY, value jsonb NOT NULL);
CREATE TABLE IF NOT EXISTS audit (
 id text PRIMARY KEY, actor text REFERENCES users(id) ON DELETE SET NULL,
 action text NOT NULL, target text NOT NULL, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS events (
 id text PRIMARY KEY, user_id text REFERENCES users(id) ON DELETE CASCADE,
 name text NOT NULL, properties jsonb NOT NULL, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS ai_usage (
 user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE, day date NOT NULL,
 calls integer NOT NULL DEFAULT 0, PRIMARY KEY(user_id,day)
);
CREATE TABLE IF NOT EXISTS exams (
 user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE, id text NOT NULL,
 content_version text NOT NULL, question_ids jsonb NOT NULL, answers jsonb NOT NULL DEFAULT '{}',
 expires_at timestamptz NOT NULL, submitted_at timestamptz, score integer,
 PRIMARY KEY(user_id,id)
);
CREATE TABLE IF NOT EXISTS deletion_tombstones (user_hash text PRIMARY KEY, deleted_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS uploads (
 id text PRIMARY KEY, user_id text REFERENCES users(id) ON DELETE SET NULL,
 object_key text NOT NULL, media_type text NOT NULL, bytes bigint NOT NULL,
 status text NOT NULL DEFAULT 'pending', created_at timestamptz NOT NULL DEFAULT now()
);
