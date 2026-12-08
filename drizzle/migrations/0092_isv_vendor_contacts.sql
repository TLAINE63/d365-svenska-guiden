CREATE TABLE public.isv_vendor_contacts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  vendor_slug text NOT NULL REFERENCES public.isv_vendors(slug) ON UPDATE CASCADE ON DELETE CASCADE,
  contact_name text,
  contact_email text,
  contact_title text,
  contact_linkedin text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT isv_vendor_contacts_has_identity CHECK (coalesce(btrim(contact_name), '') <> '' OR coalesce(btrim(contact_email), '') <> '')
);
CREATE INDEX isv_vendor_contacts_vendor_slug_idx ON public.isv_vendor_contacts (vendor_slug);
CREATE UNIQUE INDEX isv_vendor_contacts_vendor_email_key ON public.isv_vendor_contacts (vendor_slug, lower(contact_email)) WHERE contact_email IS NOT NULL;
GRANT ALL ON public.isv_vendor_contacts TO service_role;
ALTER TABLE public.isv_vendor_contacts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "No public access to isv vendor contacts" ON public.isv_vendor_contacts FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);
CREATE TRIGGER isv_vendor_contacts_updated_at BEFORE UPDATE ON public.isv_vendor_contacts FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();