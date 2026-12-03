-- Migration 035: Persistencia de referral code na organizacao
-- Resolve bug: indicacao se perdia quando cookie destaka_ref nao estava presente no checkout
-- O codigo de indicacao agora e salvo na org no momento do signup (sobrevive ao cookie)

ALTER TABLE public.organizations ADD COLUMN IF NOT EXISTS referred_by_code text;

COMMENT ON COLUMN public.organizations.referred_by_code IS 'Codigo de indicacao usado no signup. Persiste alem do cookie para rastreamento confiavel.';
