ALTER TABLE public.newsletter_issues
  ADD COLUMN IF NOT EXISTS partner_badges jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS lead_texts jsonb NOT NULL DEFAULT '{}'::jsonb;