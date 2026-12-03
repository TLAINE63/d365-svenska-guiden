ALTER TABLE public.result_summary_requests
  ADD COLUMN IF NOT EXISTS name text,
  ADD COLUMN IF NOT EXISTS company text,
  ADD COLUMN IF NOT EXISTS newsletter_optin boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS consent_text text;