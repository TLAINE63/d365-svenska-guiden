CREATE OR REPLACE FUNCTION public.partner_segment_ranges_validate()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  k text;
  f jsonb;
  old_f jsonb;
  dim text;
  arr jsonb;
  opts text[];
  n_unknown int;
  n_distinct int;
  lo int;
  hi int;
BEGIN
  IF NEW.product_filters IS NULL OR jsonb_typeof(NEW.product_filters) <> 'object' THEN
    RETURN NEW;
  END IF;
  FOR k, f IN SELECT key, value FROM jsonb_each(NEW.product_filters) LOOP
    IF jsonb_typeof(f) <> 'object' THEN CONTINUE; END IF;
    old_f := NULL;
    IF TG_OP = 'UPDATE' THEN old_f := OLD.product_filters -> k; END IF;
    FOREACH dim IN ARRAY ARRAY['companySize', 'revenue'] LOOP
      arr := f -> dim;
      IF arr IS NULL OR jsonb_typeof(arr) = 'null' THEN CONTINUE; END IF;
      -- Only a new or changed selection is checked, so unrelated edits are never blocked.
      IF old_f IS NOT NULL AND (old_f -> dim) IS NOT DISTINCT FROM arr THEN CONTINUE; END IF;
      IF jsonb_typeof(arr) <> 'array' THEN
        RAISE EXCEPTION 'Ogiltigt målgruppsintervall (%, %): värdet måste vara en lista.', k, dim USING ERRCODE = '23514';
      END IF;
      IF dim = 'companySize' THEN
        opts := ARRAY['1-49', '50-99', '100-249', '250-999', '1.000-4.999', '>5.000'];
      ELSE
        opts := ARRAY['1-24 MSEK', '25-99 MSEK', '100-499 MSEK', '500-999 MSEK', '1.000-4.999 MSEK', '>5.000 MSEK'];
      END IF;
      SELECT count(*) FILTER (WHERE array_position(opts, t) IS NULL),
             count(DISTINCT array_position(opts, t)),
             min(array_position(opts, t)),
             max(array_position(opts, t))
        INTO n_unknown, n_distinct, lo, hi
        FROM jsonb_array_elements_text(arr) AS t;
      IF n_unknown > 0 THEN
        RAISE EXCEPTION 'Ogiltigt målgruppsintervall (%, %): okänt intervallvärde.', k, dim USING ERRCODE = '23514';
      END IF;
      IF n_distinct > 0 AND hi - lo + 1 <> n_distinct THEN
        RAISE EXCEPTION 'Ogiltigt målgruppsintervall (%, %): valda intervall måste ligga i rad utan luckor.', k, dim USING ERRCODE = '23514';
      END IF;
    END LOOP;
  END LOOP;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS partners_segment_ranges_validate ON public.partners;
CREATE TRIGGER partners_segment_ranges_validate
BEFORE INSERT OR UPDATE OF product_filters ON public.partners
FOR EACH ROW EXECUTE FUNCTION public.partner_segment_ranges_validate();

DROP TRIGGER IF EXISTS partner_submissions_segment_ranges_validate ON public.partner_submissions;
CREATE TRIGGER partner_submissions_segment_ranges_validate
BEFORE INSERT OR UPDATE OF product_filters ON public.partner_submissions
FOR EACH ROW EXECUTE FUNCTION public.partner_segment_ranges_validate();