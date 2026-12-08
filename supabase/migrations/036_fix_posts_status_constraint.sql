-- Fix: posts_status_check constraint missing 'pending', 'scheduled', 'failed'
-- Bug: post-generator e instagram-sync usam esses status mas o constraint bloqueava
-- Resultado: post-generator falhava silenciosamente toda segunda-feira

ALTER TABLE public.posts DROP CONSTRAINT IF EXISTS posts_status_check;
ALTER TABLE public.posts DROP CONSTRAINT IF EXISTS gmb_posts_status_check;

ALTER TABLE public.posts ADD CONSTRAINT posts_status_check
  CHECK (status IN ('draft', 'pending', 'scheduled', 'published', 'approved', 'rejected', 'failed'));
