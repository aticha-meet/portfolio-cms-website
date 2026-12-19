-- Supabase's HTTP roles have no use for the app tables or Prisma history.
-- Local PostgreSQL doesn't have those roles.
ALTER TABLE public."_prisma_migrations" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public."Portfolio", public."Entry", public."_prisma_migrations" FROM PUBLIC;
DO $$
DECLARE
  role_name text;
BEGIN
  FOR role_name IN SELECT rolname FROM pg_roles WHERE rolname IN ('anon', 'authenticated') LOOP
    EXECUTE format('REVOKE ALL ON public."Portfolio", public."Entry", public."_prisma_migrations" FROM %I', role_name);
  END LOOP;
END $$;
