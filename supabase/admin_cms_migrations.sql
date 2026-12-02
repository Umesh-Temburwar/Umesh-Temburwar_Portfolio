-- ==============================================================================
-- Admin CMS Additions (Version History + Supabase 'assets' Storage Bucket)
-- Run AFTER supabase/schema.sql inside Supabase Dashboard -> SQL Editor.
-- ==============================================================================

-- 1. portfolio_revisions — Version History / Rollback Snapshots
CREATE TABLE IF NOT EXISTS public.portfolio_revisions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  label TEXT NOT NULL DEFAULT 'Manual Publish',
  created_by TEXT NOT NULL DEFAULT 'admin',
  data JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_portfolio_revisions_created_at
  ON public.portfolio_revisions (created_at DESC);

ALTER TABLE public.portfolio_revisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.portfolio_revisions FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Read portfolio revisions" ON public.portfolio_revisions;
CREATE POLICY "Read portfolio revisions"
  ON public.portfolio_revisions
  FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Insert portfolio revisions" ON public.portfolio_revisions;
CREATE POLICY "Insert portfolio revisions"
  ON public.portfolio_revisions
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

DROP POLICY IF EXISTS "Delete portfolio revisions" ON public.portfolio_revisions;
CREATE POLICY "Delete portfolio revisions"
  ON public.portfolio_revisions
  FOR DELETE
  TO anon, authenticated
  USING (true);

GRANT SELECT, INSERT, DELETE ON TABLE public.portfolio_revisions TO anon, authenticated, service_role;

-- 2. 'assets' Storage Bucket (used by Profile Photo, Project Cover & Certificate PDF uploads)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'assets',
  'assets',
  true,
  10485760,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml', 'image/gif', 'application/pdf']::text[]
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "Public read assets bucket" ON storage.objects;
CREATE POLICY "Public read assets bucket"
  ON storage.objects
  FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'assets');

DROP POLICY IF EXISTS "Allow upload to assets bucket" ON storage.objects;
CREATE POLICY "Allow upload to assets bucket"
  ON storage.objects
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (bucket_id = 'assets');

DROP POLICY IF EXISTS "Allow update in assets bucket" ON storage.objects;
CREATE POLICY "Allow update in assets bucket"
  ON storage.objects
  FOR UPDATE
  TO anon, authenticated
  USING (bucket_id = 'assets')
  WITH CHECK (bucket_id = 'assets');

DROP POLICY IF EXISTS "Allow delete from assets bucket" ON storage.objects;
CREATE POLICY "Allow delete from assets bucket"
  ON storage.objects
  FOR DELETE
  TO anon, authenticated
  USING (bucket_id = 'assets');
