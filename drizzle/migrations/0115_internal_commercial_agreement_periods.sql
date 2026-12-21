ALTER TABLE public.partners ADD COLUMN IF NOT EXISTS annual_end_date date;
ALTER TABLE public.isv_vendor_internal ADD COLUMN IF NOT EXISTS presence_agreement_signed boolean NOT NULL DEFAULT false, ADD COLUMN IF NOT EXISTS presence_annual_fee numeric, ADD COLUMN IF NOT EXISTS presence_start_date date, ADD COLUMN IF NOT EXISTS presence_end_date date, ADD COLUMN IF NOT EXISTS presence_extra_products integer NOT NULL DEFAULT 0, ADD COLUMN IF NOT EXISTS presence_notes text;
CREATE OR REPLACE FUNCTION public.validate_commercial_period() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
 IF TG_TABLE_NAME = 'partners' THEN
  IF NEW.annual_end_date IS NOT NULL AND (NEW.annual_start_date IS NULL OR NEW.annual_end_date < NEW.annual_start_date) THEN RAISE EXCEPTION 'Årsperiodens slutdatum måste vara samma dag eller senare än startdatum'; END IF;
 ELSE
  IF NEW.presence_extra_products < 0 THEN RAISE EXCEPTION 'Antalet extra produkter måste vara minst noll'; END IF;
  IF NEW.presence_annual_fee < 0 THEN RAISE EXCEPTION 'Årsavgiften måste vara minst noll'; END IF;
  IF NEW.presence_end_date IS NOT NULL AND (NEW.presence_start_date IS NULL OR NEW.presence_end_date < NEW.presence_start_date) THEN RAISE EXCEPTION 'Avtalets slutdatum måste vara samma dag eller senare än startdatum'; END IF;
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER partners_commercial_period BEFORE INSERT OR UPDATE ON public.partners FOR EACH ROW EXECUTE FUNCTION public.validate_commercial_period();
CREATE TRIGGER isv_commercial_period BEFORE INSERT OR UPDATE ON public.isv_vendor_internal FOR EACH ROW EXECUTE FUNCTION public.validate_commercial_period();