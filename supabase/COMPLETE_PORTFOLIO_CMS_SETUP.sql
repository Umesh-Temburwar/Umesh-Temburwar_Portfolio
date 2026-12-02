-- ==============================================================================
-- COMPLETE PORTFOLIO CMS & RESUME STUDIO SUPABASE SETUP (IDEMPOTENT)
-- Project: Umesh Temburwar Portfolio + Career Workspace
-- Safe to run multiple times inside Supabase Dashboard -> SQL Editor -> New Query
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.portfolio_content (
  id TEXT PRIMARY KEY,
  data JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.portfolio_content ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read portfolio_content" ON public.portfolio_content;
CREATE POLICY "Public read portfolio_content"
  ON public.portfolio_content FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Admin upsert portfolio_content" ON public.portfolio_content;
CREATE POLICY "Admin upsert portfolio_content"
  ON public.portfolio_content FOR ALL
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.portfolio_content TO anon, authenticated, service_role;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'portfolio_content'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.portfolio_content;
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS public.portfolio_revisions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  label TEXT NOT NULL DEFAULT 'Manual snapshot',
  created_by TEXT NOT NULL DEFAULT 'admin',
  data JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.portfolio_revisions
  ADD COLUMN IF NOT EXISTS label TEXT NOT NULL DEFAULT 'Manual snapshot',
  ADD COLUMN IF NOT EXISTS created_by TEXT NOT NULL DEFAULT 'admin',
  ADD COLUMN IF NOT EXISTS data JSONB NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

CREATE INDEX IF NOT EXISTS idx_portfolio_revisions_created_at
  ON public.portfolio_revisions (created_at DESC);

ALTER TABLE public.portfolio_revisions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Read portfolio revisions" ON public.portfolio_revisions;
CREATE POLICY "Read portfolio revisions"
  ON public.portfolio_revisions FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Insert portfolio revisions" ON public.portfolio_revisions;
CREATE POLICY "Insert portfolio revisions"
  ON public.portfolio_revisions FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

DROP POLICY IF EXISTS "Delete portfolio revisions" ON public.portfolio_revisions;
CREATE POLICY "Delete portfolio revisions"
  ON public.portfolio_revisions FOR DELETE
  TO anon, authenticated
  USING (true);

GRANT SELECT, INSERT, DELETE ON TABLE public.portfolio_revisions TO anon, authenticated, service_role;

CREATE TABLE IF NOT EXISTS public.contact_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  subject TEXT NOT NULL DEFAULT '',
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'unread' CHECK (status IN ('unread', 'read')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_contact_messages_created_at
  ON public.contact_messages (created_at DESC);

ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public insert contact_messages" ON public.contact_messages;
CREATE POLICY "Public insert contact_messages"
  ON public.contact_messages FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

DROP POLICY IF EXISTS "Admin manage contact_messages" ON public.contact_messages;
CREATE POLICY "Admin manage contact_messages"
  ON public.contact_messages FOR ALL
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.contact_messages TO anon, authenticated, service_role;

CREATE TABLE IF NOT EXISTS public.resumes (
  id TEXT PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  role_name TEXT NOT NULL,
  full_name TEXT NOT NULL,
  headline TEXT NOT NULL,
  is_custom BOOLEAN NOT NULL DEFAULT FALSE,
  data JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_resumes_updated_at
  ON public.resumes (updated_at DESC);

CREATE OR REPLACE FUNCTION public.set_resumes_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_resumes_updated_at ON public.resumes;
CREATE TRIGGER trg_resumes_updated_at
  BEFORE UPDATE ON public.resumes
  FOR EACH ROW
  EXECUTE FUNCTION public.set_resumes_updated_at();

ALTER TABLE public.resumes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Personal dev resumes access" ON public.resumes;
CREATE POLICY "Personal dev resumes access"
  ON public.resumes FOR ALL
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.resumes TO anon, authenticated, service_role;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'assets',
  'assets',
  true,
  10485760,
  ARRAY[
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/svg+xml',
    'image/gif',
    'application/pdf'
  ]
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "Public read assets" ON storage.objects;
CREATE POLICY "Public read assets"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'assets');

DROP POLICY IF EXISTS "Admin upload assets" ON storage.objects;
CREATE POLICY "Admin upload assets"
  ON storage.objects FOR INSERT
  TO anon, authenticated
  WITH CHECK (bucket_id = 'assets');

DROP POLICY IF EXISTS "Admin update assets" ON storage.objects;
CREATE POLICY "Admin update assets"
  ON storage.objects FOR UPDATE
  TO anon, authenticated
  USING (bucket_id = 'assets')
  WITH CHECK (bucket_id = 'assets');

DROP POLICY IF EXISTS "Admin delete assets" ON storage.objects;
CREATE POLICY "Admin delete assets"
  ON storage.objects FOR DELETE
  TO anon, authenticated
  USING (bucket_id = 'assets');
