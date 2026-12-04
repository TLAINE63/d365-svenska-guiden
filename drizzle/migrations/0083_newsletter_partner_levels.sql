ALTER TABLE public.newsletter_issues ADD COLUMN IF NOT EXISTS partner_levels jsonb NOT NULL DEFAULT '{}'::jsonb;
ALTER TABLE public.newsletter_deliveries ADD COLUMN IF NOT EXISTS level text;
ALTER TABLE public.newsletter_deliveries ADD CONSTRAINT newsletter_deliveries_level_check CHECK (level IS NULL OR level IN ('premium','prov','grund'));