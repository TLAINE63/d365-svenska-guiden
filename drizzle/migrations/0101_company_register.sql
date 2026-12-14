CREATE TABLE public.register_companies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  partner_slug text UNIQUE REFERENCES public.partners(slug) ON UPDATE CASCADE ON DELETE SET NULL,
  vendor_slug text UNIQUE REFERENCES public.isv_vendors(slug) ON UPDATE CASCADE ON DELETE SET NULL,
  is_partner boolean NOT NULL DEFAULT false,
  is_isv boolean NOT NULL DEFAULT false,
  partner_sales_status text NOT NULL DEFAULT 'ej_kontaktad',
  isv_sales_status text NOT NULL DEFAULT 'ej_kontaktad',
  website text,
  note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.register_companies TO service_role;
ALTER TABLE public.register_companies ENABLE ROW LEVEL SECURITY;
CREATE INDEX register_companies_name_idx ON public.register_companies (lower(name));

ALTER TABLE public.wrapped_report_contacts
  ADD COLUMN company_id uuid REFERENCES public.register_companies(id),
  ADD COLUMN title text,
  ADD COLUMN linkedin text,
  ADD COLUMN note text;
CREATE INDEX wrapped_report_contacts_company_id_idx ON public.wrapped_report_contacts (company_id);

-- Dagens mottagare blir kontaktpersoner när adressen saknas i registret.
INSERT INTO public.wrapped_report_contacts (company_name, contact_name, email, audience, partner_slug, vendor_slug)
SELECT company_name, contact_name, email, audience, partner_slug, vendor_slug FROM (
  SELECT p.name company_name, coalesce(btrim(p.admin_contact_name),'') contact_name, lower(btrim(p.admin_contact_email)) email, 'partner' audience, p.slug partner_slug, NULL::text vendor_slug, 1 ord FROM public.partners p
  UNION ALL
  SELECT p.name, coalesce(btrim(p.contact_person),''), lower(btrim(p.email)), 'partner', p.slug, NULL, 2 FROM public.partners p
  UNION ALL
  SELECT coalesce(p.name, v.name, nullif(btrim(s.company),''), 'Okänt företag'), btrim(concat_ws(' ', s.first_name, s.last_name)), lower(btrim(s.email)),
    CASE WHEN s.audience IN ('microsoft','csp') THEN s.audience WHEN s.list='isv' THEN 'isv' ELSE 'partner' END, p.slug, v.slug, 3
  FROM public.newsletter_subscribers s
  LEFT JOIN public.partners p ON p.slug = s.partner_slug
  LEFT JOIN public.isv_vendors v ON v.slug = s.isv_slug
  WHERE s.list IN ('partner','isv')
  UNION ALL
  SELECT p.name, coalesce(btrim(r.contact_name),''), lower(btrim(r.email)), 'partner', p.slug, NULL, 4 FROM public.report_recipients r JOIN public.partners p ON p.slug = r.partner_slug
  UNION ALL
  SELECT v.name, coalesce(btrim(i.contact_name),''), lower(btrim(i.contact_email)), 'isv', NULL, v.slug, 5 FROM public.isv_vendor_internal i JOIN public.isv_vendors v ON v.slug = i.vendor_slug
) src
WHERE email ~ '^[^[:space:]@;,]+@[^[:space:]@;,]+\.[^[:space:]@;,]+$'
ORDER BY ord
ON CONFLICT (email) DO NOTHING;

-- Företag: partners, leverantörer (samma företag när leverantören är kopplad till en partner) och övriga.
INSERT INTO public.register_companies (name, partner_slug, is_partner, website, partner_sales_status)
SELECT p.name, p.slug, true, NULL, CASE WHEN p.agreement_signed THEN 'kund' ELSE 'ej_kontaktad' END FROM public.partners p;

UPDATE public.register_companies c SET vendor_slug = v.slug, is_isv = true,
  isv_sales_status = CASE WHEN v.premium_vendor THEN 'kund' ELSE 'ej_kontaktad' END
FROM (SELECT DISTINCT ON (partner_slug) slug, partner_slug, premium_vendor FROM public.isv_vendors WHERE partner_slug IS NOT NULL ORDER BY partner_slug, premium_vendor DESC, slug) v
WHERE c.partner_slug = v.partner_slug;

INSERT INTO public.register_companies (name, vendor_slug, is_isv, website, isv_sales_status)
SELECT v.name, v.slug, true, v.website, CASE WHEN v.premium_vendor THEN 'kund' ELSE 'ej_kontaktad' END
FROM public.isv_vendors v WHERE NOT EXISTS (SELECT 1 FROM public.register_companies c WHERE c.vendor_slug = v.slug);

INSERT INTO public.register_companies (name, is_partner, is_isv)
SELECT min(btrim(k.company_name)), bool_or(k.audience = 'partner'), bool_or(k.audience = 'isv')
FROM public.wrapped_report_contacts k
WHERE k.partner_slug IS NULL AND k.vendor_slug IS NULL
  AND NOT EXISTS (SELECT 1 FROM public.register_companies c WHERE lower(c.name) = lower(btrim(k.company_name)))
GROUP BY lower(btrim(k.company_name));

UPDATE public.wrapped_report_contacts k SET company_id = c.id FROM public.register_companies c WHERE k.partner_slug IS NOT NULL AND c.partner_slug = k.partner_slug;
UPDATE public.wrapped_report_contacts k SET company_id = c.id FROM public.register_companies c WHERE k.company_id IS NULL AND k.vendor_slug IS NOT NULL AND c.vendor_slug = k.vendor_slug;
UPDATE public.wrapped_report_contacts k SET company_id = (SELECT c.id FROM public.register_companies c WHERE lower(c.name) = lower(btrim(k.company_name)) ORDER BY c.created_at, c.id LIMIT 1) WHERE k.company_id IS NULL;