ALTER TABLE public.isv_vendor_internal
  ADD COLUMN IF NOT EXISTS contact_title text,
  ADD COLUMN IF NOT EXISTS contact_linkedin text,
  ADD COLUMN IF NOT EXISTS logo_candidate_url text,
  ADD COLUMN IF NOT EXISTS logo_source text,
  ADD COLUMN IF NOT EXISTS logo_status text NOT NULL DEFAULT 'saknas';
ALTER TABLE public.isv_vendor_internal
  ADD CONSTRAINT isv_vendor_internal_logo_status_check CHECK (logo_status IN ('saknas','forslag','godkand','avbojd'));
ALTER TABLE public.isv_offers
  ADD COLUMN IF NOT EXISTS company_checked_at timestamptz,
  ADD COLUMN IF NOT EXISTS contact_checked_at timestamptz,
  ADD COLUMN IF NOT EXISTS confirmation_sent_at timestamptz;