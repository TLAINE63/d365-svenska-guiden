ALTER TABLE public.wrapped_report_contacts
  ALTER COLUMN email DROP NOT NULL,
  ADD COLUMN phone text,
  ADD COLUMN partner_slug text REFERENCES public.partners(slug) ON UPDATE CASCADE ON DELETE SET NULL,
  ADD COLUMN vendor_slug text REFERENCES public.isv_vendors(slug) ON UPDATE CASCADE ON DELETE SET NULL,
  ADD CONSTRAINT wrapped_report_contacts_identity CHECK (btrim(contact_name) <> '' OR email IS NOT NULL);
CREATE UNIQUE INDEX wrapped_report_contacts_name_key ON public.wrapped_report_contacts (lower(company_name), lower(contact_name)) WHERE email IS NULL;
CREATE INDEX wrapped_report_contacts_partner_slug_idx ON public.wrapped_report_contacts (partner_slug);
CREATE INDEX wrapped_report_contacts_vendor_slug_idx ON public.wrapped_report_contacts (vendor_slug);