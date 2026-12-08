-- ============================================================
-- Muralis — Supabase Database Setup (Idempotent & Safe)
-- Run this in your Supabase project's SQL Editor
-- Project: qpvkzdqohxfltmsjcryb
-- ============================================================

-- 1. Create tables
CREATE TABLE IF NOT EXISTS public.boards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL DEFAULT 'Untitled Board',
  subtitle TEXT,
  cover_image_url TEXT,
  mode TEXT NOT NULL DEFAULT 'open' CHECK (mode IN ('open', 'view_only')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.cards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  board_id UUID NOT NULL REFERENCES public.boards(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('text', 'image', 'section')),
  author_name TEXT NOT NULL,
  title TEXT,
  body TEXT,
  image_url TEXT,
  card_color TEXT NOT NULL DEFAULT '#FFFFFF',
  order_index FLOAT8 NOT NULL DEFAULT 0,
  section_label TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.reactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  card_id UUID NOT NULL REFERENCES public.cards(id) ON DELETE CASCADE,
  user_id TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  card_id UUID NOT NULL REFERENCES public.cards(id) ON DELETE CASCADE,
  author_name TEXT NOT NULL,
  user_id TEXT,
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Ensure user_id column exists if tables were already created previously
ALTER TABLE public.reactions ADD COLUMN IF NOT EXISTS user_id TEXT;
ALTER TABLE public.comments ADD COLUMN IF NOT EXISTS user_id TEXT;

-- Set replica identity to full so Realtime DELETE events send old column values
ALTER TABLE public.cards REPLICA IDENTITY FULL;
ALTER TABLE public.reactions REPLICA IDENTITY FULL;
ALTER TABLE public.comments REPLICA IDENTITY FULL;

-- 2. Enable Row Level Security
ALTER TABLE public.boards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.comments ENABLE ROW LEVEL SECURITY;

-- 3. Table RLS Policies (Drop first to allow re-running without error)
DROP POLICY IF EXISTS "Public read boards" ON public.boards;
DROP POLICY IF EXISTS "Public insert boards" ON public.boards;
DROP POLICY IF EXISTS "Public update boards" ON public.boards;
DROP POLICY IF EXISTS "Public delete boards" ON public.boards;

CREATE POLICY "Public read boards" ON public.boards FOR SELECT USING (true);
CREATE POLICY "Public insert boards" ON public.boards FOR INSERT WITH CHECK (true);
CREATE POLICY "Public update boards" ON public.boards FOR UPDATE USING (true);
CREATE POLICY "Public delete boards" ON public.boards FOR DELETE USING (true);

DROP POLICY IF EXISTS "Public read cards" ON public.cards;
DROP POLICY IF EXISTS "Public insert cards" ON public.cards;
DROP POLICY IF EXISTS "Public update cards" ON public.cards;
DROP POLICY IF EXISTS "Public delete cards" ON public.cards;

CREATE POLICY "Public read cards" ON public.cards FOR SELECT USING (true);
CREATE POLICY "Public insert cards" ON public.cards FOR INSERT WITH CHECK (true);
CREATE POLICY "Public update cards" ON public.cards FOR UPDATE USING (true);
CREATE POLICY "Public delete cards" ON public.cards FOR DELETE USING (true);

DROP POLICY IF EXISTS "Public read reactions" ON public.reactions;
DROP POLICY IF EXISTS "Public insert reactions" ON public.reactions;
DROP POLICY IF EXISTS "Public delete reactions" ON public.reactions;

CREATE POLICY "Public read reactions" ON public.reactions FOR SELECT USING (true);
CREATE POLICY "Public insert reactions" ON public.reactions FOR INSERT WITH CHECK (true);
CREATE POLICY "Public delete reactions" ON public.reactions FOR DELETE USING (true);

DROP POLICY IF EXISTS "Public read comments" ON public.comments;
DROP POLICY IF EXISTS "Public insert comments" ON public.comments;
DROP POLICY IF EXISTS "Public delete comments" ON public.comments;

CREATE POLICY "Public read comments" ON public.comments FOR SELECT USING (true);
CREATE POLICY "Public insert comments" ON public.comments FOR INSERT WITH CHECK (true);
CREATE POLICY "Public delete comments" ON public.comments FOR DELETE USING (true);

-- 4. Supabase Storage — board-images bucket
INSERT INTO storage.buckets (id, name, public)
VALUES ('board-images', 'board-images', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Public upload board-images" ON storage.objects;
DROP POLICY IF EXISTS "Public read board-images" ON storage.objects;

CREATE POLICY "Public upload board-images"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'board-images');

CREATE POLICY "Public read board-images"
ON storage.objects FOR SELECT
USING (bucket_id = 'board-images');

-- 5. Realtime publication (safe idempotency block)
DO $$
BEGIN
  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.boards;
  EXCEPTION WHEN duplicate_object THEN NULL;
  END;

  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.cards;
  EXCEPTION WHEN duplicate_object THEN NULL;
  END;

  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.reactions;
  EXCEPTION WHEN duplicate_object THEN NULL;
  END;

  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.comments;
  EXCEPTION WHEN duplicate_object THEN NULL;
  END;
END $$;
