CREATE TABLE public.miljonfraga_images (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  url text NOT NULL,
  focus_x integer NOT NULL DEFAULT 50,
  focus_y integer NOT NULL DEFAULT 30,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.miljonfraga_images TO service_role;
ALTER TABLE public.miljonfraga_images ENABLE ROW LEVEL SECURITY;

CREATE SEQUENCE public.miljonfragor_number_seq;
GRANT USAGE, SELECT ON SEQUENCE public.miljonfragor_number_seq TO service_role;

CREATE TABLE public.miljonfragor (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  number integer NOT NULL UNIQUE DEFAULT nextval('public.miljonfragor_number_seq'),
  slug text NOT NULL UNIQUE,
  internal_title text NOT NULL DEFAULT '',
  question text NOT NULL DEFAULT '',
  answer_a text NOT NULL DEFAULT '',
  answer_b text NOT NULL DEFAULT '',
  answer_c text NOT NULL DEFAULT '',
  answer_d text NOT NULL DEFAULT '',
  category text NOT NULL DEFAULT 'erp',
  image_id uuid REFERENCES public.miljonfraga_images(id) ON DELETE RESTRICT,
  status text NOT NULL DEFAULT 'utkast',
  published_at timestamptz,
  voting_open boolean NOT NULL DEFAULT true,
  comment text,
  comment_published boolean NOT NULL DEFAULT false,
  linkedin_text text,
  related_links jsonb NOT NULL DEFAULT '[]'::jsonb,
  seo_title text,
  seo_description text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER SEQUENCE public.miljonfragor_number_seq OWNED BY public.miljonfragor.number;
CREATE INDEX miljonfragor_image_id_idx ON public.miljonfragor (image_id);
CREATE INDEX miljonfragor_public_idx ON public.miljonfragor (status, published_at DESC);
GRANT ALL ON public.miljonfragor TO service_role;
ALTER TABLE public.miljonfragor ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.miljonfraga_votes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  question_id uuid NOT NULL REFERENCES public.miljonfragor(id) ON DELETE CASCADE,
  choice text NOT NULL,
  voter_hash text NOT NULL,
  net_hash text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (question_id, voter_hash)
);
CREATE INDEX miljonfraga_votes_net_idx ON public.miljonfraga_votes (question_id, net_hash);
GRANT ALL ON public.miljonfraga_votes TO service_role;
ALTER TABLE public.miljonfraga_votes ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.miljonfragor_validate() RETURNS trigger
LANGUAGE plpgsql SET search_path = public AS $$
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
  IF TG_OP = 'UPDATE' AND (
       NEW.question IS DISTINCT FROM OLD.question OR NEW.answer_a IS DISTINCT FROM OLD.answer_a
    OR NEW.answer_b IS DISTINCT FROM OLD.answer_b OR NEW.answer_c IS DISTINCT FROM OLD.answer_c
    OR NEW.answer_d IS DISTINCT FROM OLD.answer_d)
    AND EXISTS (SELECT 1 FROM public.miljonfraga_votes v WHERE v.question_id = OLD.id) THEN
    RAISE EXCEPTION 'MF_LOCKED: Frågan har redan fått röster och kan inte ändras';
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END $$;
CREATE TRIGGER miljonfragor_validate BEFORE INSERT OR UPDATE ON public.miljonfragor
  FOR EACH ROW EXECUTE FUNCTION public.miljonfragor_validate();

CREATE OR REPLACE FUNCTION public.miljonfraga_votes_validate() RETURNS trigger
LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.choice NOT IN ('A', 'B', 'C', 'D') THEN
    RAISE EXCEPTION 'Ogiltigt svarsalternativ';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.miljonfragor q
    WHERE q.id = NEW.question_id AND q.status = 'publicerad' AND q.voting_open
      AND q.published_at IS NOT NULL AND q.published_at <= now()
  ) THEN
    RAISE EXCEPTION 'MF_CLOSED: Omröstningen är inte öppen';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER miljonfraga_votes_validate BEFORE INSERT ON public.miljonfraga_votes
  FOR EACH ROW EXECUTE FUNCTION public.miljonfraga_votes_validate();

CREATE TRIGGER miljonfraga_images_updated_at BEFORE UPDATE ON public.miljonfraga_images
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE VIEW public.miljonfragor_public WITH (security_barrier = true) AS
SELECT q.id, q.number, q.slug, q.question, q.answer_a, q.answer_b, q.answer_c, q.answer_d,
       q.category, q.published_at, q.voting_open,
       CASE WHEN q.comment_published THEN q.comment END AS comment,
       q.related_links, q.seo_title, q.seo_description, q.updated_at,
       i.url AS image_url, i.focus_x AS image_focus_x, i.focus_y AS image_focus_y
FROM public.miljonfragor q
LEFT JOIN public.miljonfraga_images i ON i.id = q.image_id
WHERE q.status = 'publicerad' AND q.published_at IS NOT NULL AND q.published_at <= now();
GRANT SELECT ON public.miljonfragor_public TO anon, authenticated, service_role;

-- Antal röster per publicerad fråga (endast totalsumma, aldrig fördelning).
CREATE OR REPLACE FUNCTION public.public_miljonfraga_totals()
RETURNS TABLE(question_id uuid, votes bigint)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT q.id, count(v.id)
  FROM public.miljonfragor q
  LEFT JOIN public.miljonfraga_votes v ON v.question_id = q.id
  WHERE q.status = 'publicerad' AND q.published_at IS NOT NULL AND q.published_at <= now()
  GROUP BY q.id
$$;
REVOKE EXECUTE ON FUNCTION public.public_miljonfraga_totals() FROM public;
GRANT EXECUTE ON FUNCTION public.public_miljonfraga_totals() TO anon, authenticated, service_role;

-- Fördelning per alternativ; anropas bara av serverfunktionerna.
CREATE OR REPLACE FUNCTION public.miljonfraga_vote_counts(_question uuid DEFAULT NULL)
RETURNS TABLE(question_id uuid, choice text, votes bigint)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT v.question_id, v.choice, count(*)
  FROM public.miljonfraga_votes v
  WHERE _question IS NULL OR v.question_id = _question
  GROUP BY v.question_id, v.choice
$$;
REVOKE EXECUTE ON FUNCTION public.miljonfraga_vote_counts(uuid) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.miljonfraga_vote_counts(uuid) TO service_role;

INSERT INTO public.miljonfraga_images (id, name, url, focus_x, focus_y) VALUES
  ('5b0f6a1e-2c7d-4e0a-9a51-3f1d7c2e8a01', 'Djupt fundersam',
   '/__l5e/assets-v1/6a290a01-2cab-4390-a119-8066ded9fe96/miljonfragan-thomas-fundersam.webp', 50, 22);

INSERT INTO public.miljonfragor (slug, internal_title, question, answer_a, answer_b, answer_c, answer_d, category, image_id, status)
VALUES ('samma-affarssystem-dubbelt-sa-dyr-partner', 'Två partners, dubbelt pris',
  'Två partners erbjuder samma affärssystem. Den ena är dubbelt så dyr. Vad undersöker ni först?',
  'Vad som ingår i leveransen', 'Partnerns branscherfarenhet', 'Graden av kundanpassning', 'Totalkostnaden över fem år',
  'partnerval', '5b0f6a1e-2c7d-4e0a-9a51-3f1d7c2e8a01', 'utkast');