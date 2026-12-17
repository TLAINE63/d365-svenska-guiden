CREATE OR REPLACE FUNCTION public.miljonfragor_validate()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
BEGIN
  IF NEW.status NOT IN ('utkast', 'publicerad', 'arkiverad') THEN
    RAISE EXCEPTION 'Ogiltig status för Miljonfrågan';
  END IF;
  IF NEW.slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' THEN
    RAISE EXCEPTION 'Ogiltig adress för Miljonfrågan';
  END IF;
  IF NEW.status = 'publicerad' THEN
    IF btrim(NEW.question) = '' OR btrim(NEW.answer_a) = '' OR btrim(NEW.answer_b) = ''
       OR btrim(NEW.answer_c) = '' OR btrim(NEW.answer_d) = '' THEN
      RAISE EXCEPTION 'MF_INCOMPLETE: En publicerad Miljonfråga behöver frågeställning och fyra svarsalternativ';
    END IF;
    IF NEW.published_at IS NULL THEN NEW.published_at := now(); END IF;
  END IF;
  IF TG_OP = 'UPDATE' AND NEW.slug IS DISTINCT FROM OLD.slug
     AND (OLD.status <> 'utkast' OR (OLD.published_at IS NOT NULL AND OLD.published_at <= now())) THEN
    RAISE EXCEPTION 'MF_SLUG: Adressen till en publicerad fråga kan inte ändras';
  END IF;
  IF TG_OP = 'UPDATE' AND (
       NEW.question IS DISTINCT FROM OLD.question OR NEW.answer_a IS DISTINCT FROM OLD.answer_a
    OR NEW.answer_b IS DISTINCT FROM OLD.answer_b OR NEW.answer_c IS DISTINCT FROM OLD.answer_c
    OR NEW.answer_d IS DISTINCT FROM OLD.answer_d)
    AND EXISTS (SELECT 1 FROM public.miljonfraga_votes v WHERE v.question_id = OLD.id) THEN
    RAISE EXCEPTION 'MF_LOCKED: Frågan har redan fått röster och kan inte ändras';
  END IF;
  -- En ny länkbild är inte en ändring av frågans innehåll: ändringsdatumet (och därmed sidans datum) behålls.
  IF TG_OP = 'UPDATE'
     AND (to_jsonb(NEW) - 'og_image_url' - 'updated_at') = (to_jsonb(OLD) - 'og_image_url' - 'updated_at') THEN
    NEW.updated_at := OLD.updated_at;
    RETURN NEW;
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END $function$;