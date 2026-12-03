-- Migration 034: Competitors: migrar de profile_id (gmb_profiles) para organization_id
-- Cada cliente tem seus proprios concorrentes baseados na sua localizacao e especialidade

-- 1. Adicionar organization_id (nullable primeiro para backfill)
ALTER TABLE public.competitors
  ADD COLUMN IF NOT EXISTS organization_id uuid REFERENCES public.organizations(id) ON DELETE CASCADE;

-- 2. Backfill via gmb_profiles → professionals → organizations
UPDATE public.competitors c
SET organization_id = p.organization_id
FROM public.gmb_profiles gp
JOIN public.professionals p ON p.user_id = gp.user_id
WHERE c.profile_id = gp.id
  AND c.organization_id IS NULL;

-- 3. Adicionar colunas que o codigo usa mas sem migration formal
ALTER TABLE public.competitors
  ADD COLUMN IF NOT EXISTS photo_count    integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS has_website    boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS categories     jsonb   NOT NULL DEFAULT '[]',
  ADD COLUMN IF NOT EXISTS benchmark_data jsonb;

-- 4. Nova unique constraint por organization_id + place_id
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'competitors_org_place_unique'
      AND conrelid = 'public.competitors'::regclass
  ) THEN
    ALTER TABLE public.competitors
      ADD CONSTRAINT competitors_org_place_unique UNIQUE (organization_id, place_id);
  END IF;
END $$;

-- 5. Indice para queries por organization_id
CREATE INDEX IF NOT EXISTS idx_competitors_organization_id
  ON public.competitors(organization_id);

-- 6. Criar tabela competitor_snapshots (referenciada no codigo mas sem migration)
CREATE TABLE IF NOT EXISTS public.competitor_snapshots (
  id              uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid        NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  competitor_id   uuid        REFERENCES public.competitors(id) ON DELETE SET NULL,
  name            text        NOT NULL,
  review_count    integer     NOT NULL DEFAULT 0,
  avg_rating      numeric(3,1),
  snapshot_date   date        NOT NULL,
  is_self         boolean     NOT NULL DEFAULT false,
  created_at      timestamptz NOT NULL DEFAULT now(),
  UNIQUE (organization_id, snapshot_date, is_self, name)
);

CREATE INDEX IF NOT EXISTS idx_competitor_snapshots_org_date
  ON public.competitor_snapshots(organization_id, snapshot_date DESC);

ALTER TABLE public.competitor_snapshots ENABLE ROW LEVEL SECURITY;
