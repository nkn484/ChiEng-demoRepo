CREATE TABLE IF NOT EXISTS public.learning_progress (
  user_id uuid NOT NULL REFERENCES public.identity_profiles ON DELETE CASCADE,
  item_key text NOT NULL,
  done boolean NOT NULL,
  score smallint CHECK (score BETWEEN 0 AND 100),
  version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (user_id, item_key)
);
CREATE TABLE IF NOT EXISTS public.progress_operations (
  user_id uuid NOT NULL REFERENCES public.identity_profiles ON DELETE CASCADE,
  operation_id uuid NOT NULL,
  source text NOT NULL CHECK (source IN ('guest_import','practice')),
  received_at timestamptz NOT NULL DEFAULT now(),
  item_key text NOT NULL,
  done boolean NOT NULL,
  score smallint CHECK (score BETWEEN 0 AND 100),
  PRIMARY KEY (user_id, operation_id)
);

DO $progress$
DECLARE
  relation regclass;
  api_role name;
BEGIN
  FOREACH relation IN ARRAY ARRAY['public.learning_progress'::regclass, 'public.progress_operations'::regclass] LOOP
    EXECUTE format('ALTER TABLE %s ENABLE ROW LEVEL SECURITY', relation);
    EXECUTE format('REVOKE ALL ON %s FROM PUBLIC', relation);
    FOR api_role IN SELECT rolname FROM pg_roles WHERE rolname IN ('anon','authenticated','service_role') LOOP
      EXECUTE format('REVOKE ALL ON %s FROM %I', relation, api_role);
    END LOOP;
    IF EXISTS (SELECT FROM pg_roles WHERE rolname = 'chieng_runtime') THEN
      EXECUTE format('DROP POLICY IF EXISTS chieng_backend ON %s', relation);
      EXECUTE format('CREATE POLICY chieng_backend ON %s TO chieng_runtime USING (true) WITH CHECK (true)', relation);
      EXECUTE format('GRANT SELECT, INSERT ON %s TO chieng_runtime', relation);
    END IF;
  END LOOP;
  IF EXISTS (SELECT FROM pg_roles WHERE rolname = 'chieng_runtime') THEN
    GRANT UPDATE ON public.learning_progress TO chieng_runtime;
  END IF;
END
$progress$;
