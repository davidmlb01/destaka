-- =============================================================================
-- DESTAKA — Migration 037: Suporte a video no pipeline Instagram-to-GBP
-- Adiciona video_url em instagram_posts e posts para passar videos ao Zernio
-- =============================================================================

-- instagram_posts: armazena videoUrl do scraper Apify
ALTER TABLE public.instagram_posts
  ADD COLUMN IF NOT EXISTS video_url TEXT;

COMMENT ON COLUMN public.instagram_posts.video_url IS
  'URL do video do post Instagram (tipo Video). Persistido no Supabase Storage para nao expirar.';

-- posts: armazena video_url para o scheduled-post-publisher passar ao Zernio
ALTER TABLE public.posts
  ADD COLUMN IF NOT EXISTS video_url TEXT;

COMMENT ON COLUMN public.posts.video_url IS
  'URL do video para publicacao no GBP via Zernio. Prioridade sobre photo_suggestion quando presente.';
