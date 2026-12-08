CREATE TABLE public.isv_offers (
  vendor_slug text PRIMARY KEY REFERENCES public.isv_vendors(slug) ON UPDATE CASCADE ON DELETE CASCADE,
  token text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  revoked_at timestamptz,
  sent_at timestamptz,
  note text,
  first_viewed_at timestamptz,
  last_viewed_at timestamptz,
  view_count integer NOT NULL DEFAULT 0,
  pdf_downloaded_at timestamptz,
  order_started_at timestamptz,
  ordered_at timestamptz,
  order_id uuid
);
GRANT ALL ON public.isv_offers TO service_role;
ALTER TABLE public.isv_offers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "No public access to isv offers" ON public.isv_offers FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);
CREATE TRIGGER isv_offers_updated_at BEFORE UPDATE ON public.isv_offers FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();