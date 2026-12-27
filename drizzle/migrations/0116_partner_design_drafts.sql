CREATE TABLE public.partner_profile_designs (partner_slug text PRIMARY KEY, draft jsonb NOT NULL, published jsonb, updated_at timestamptz NOT NULL DEFAULT now(), published_at timestamptz);
GRANT ALL ON public.partner_profile_designs TO service_role;
REVOKE ALL ON public.partner_profile_designs FROM anon, authenticated;
ALTER TABLE public.partner_profile_designs ENABLE ROW LEVEL SECURITY;
CREATE FUNCTION public.public_partner_profile_designs() RETURNS TABLE(partner_slug text, theme jsonb, reviewed_at timestamptz) LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$ SELECT d.partner_slug, d.published, d.published_at FROM public.partner_profile_designs d JOIN public.partners p ON p.slug=d.partner_slug WHERE d.published IS NOT NULL AND p.is_featured=true ORDER BY d.partner_slug $$;
REVOKE ALL ON FUNCTION public.public_partner_profile_designs() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.public_partner_profile_designs() TO anon, authenticated, service_role;