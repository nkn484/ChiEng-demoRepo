-- The application accesses these tables directly over PostgreSQL.
DO $identity_access$
DECLARE
  relation regclass;
  api_role name;
BEGIN
  FOREACH relation IN ARRAY ARRAY['public.identity_profiles'::regclass,
      'public.identity_sessions'::regclass, 'public.identity_rate_limits'::regclass] LOOP
    EXECUTE format('ALTER TABLE %s ENABLE ROW LEVEL SECURITY', relation);
    EXECUTE format('REVOKE ALL PRIVILEGES ON TABLE %s FROM PUBLIC', relation);
    FOR api_role IN SELECT rolname FROM pg_roles
        WHERE rolname IN ('anon', 'authenticated', 'service_role') LOOP
      EXECUTE format('REVOKE ALL PRIVILEGES ON TABLE %s FROM %I', relation, api_role);
    END LOOP;
    IF EXISTS (SELECT FROM pg_roles WHERE rolname = 'chieng_runtime') THEN
      EXECUTE format('DROP POLICY IF EXISTS chieng_backend ON %s', relation);
      EXECUTE format('CREATE POLICY chieng_backend ON %s TO chieng_runtime USING (true) WITH CHECK (true)', relation);
      EXECUTE format('GRANT SELECT, INSERT, UPDATE ON %s TO chieng_runtime', relation);
    END IF;
  END LOOP;
  IF EXISTS (SELECT FROM pg_roles WHERE rolname = 'chieng_runtime') THEN
    GRANT USAGE ON SCHEMA public TO chieng_runtime;
    GRANT DELETE ON public.identity_sessions, public.identity_rate_limits TO chieng_runtime;
  END IF;
END
$identity_access$;
