CREATE OR REPLACE FUNCTION public.pin_public_created_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF current_user IN ('anon', 'authenticated') THEN
    NEW.created_at := now();
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS a_pin_created_at ON public.inquiries;
CREATE TRIGGER a_pin_created_at BEFORE INSERT ON public.inquiries
  FOR EACH ROW EXECUTE FUNCTION public.pin_public_created_at();

DROP TRIGGER IF EXISTS a_pin_created_at ON public.assessments;
CREATE TRIGGER a_pin_created_at BEFORE INSERT ON public.assessments
  FOR EACH ROW EXECUTE FUNCTION public.pin_public_created_at();

DROP TRIGGER IF EXISTS a_pin_created_at ON public.partner_tracking_events;
CREATE TRIGGER a_pin_created_at BEFORE INSERT ON public.partner_tracking_events
  FOR EACH ROW EXECUTE FUNCTION public.pin_public_created_at();

DROP POLICY IF EXISTS "Publicerade ISV-lösningar är läsbara för alla" ON public.isv_solutions;
CREATE POLICY "Publicerade ISV-lösningar är läsbara för alla" ON public.isv_solutions
  FOR SELECT TO anon, authenticated
  USING (is_published = true AND (COALESCE(publish_d365, false) OR COALESCE(publish_businesscentral, false) OR COALESCE(publish_d365guide, false)));

DROP POLICY IF EXISTS "Vendors are publicly readable" ON public.isv_vendors;
CREATE POLICY "Vendors are publicly readable" ON public.isv_vendors
  FOR SELECT TO anon, authenticated
  USING (publication_status = 'published');