CREATE TABLE public.market_insight_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  period text NOT NULL,
  period_start date NOT NULL,
  period_end date NOT NULL,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','approved')),
  intro text NOT NULL DEFAULT '',
  comments jsonb NOT NULL DEFAULT '{}'::jsonb,
  html text NOT NULL,
  mail_html text NOT NULL,
  summary jsonb NOT NULL DEFAULT '{}'::jsonb,
  note text NOT NULL DEFAULT '',
  approved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX market_insight_reports_created_idx ON public.market_insight_reports (created_at DESC);
GRANT ALL ON public.market_insight_reports TO service_role;
ALTER TABLE public.market_insight_reports ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.market_insight_reports_lock()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF OLD.status = 'approved' THEN
    RAISE EXCEPTION 'approved_report_locked';
  END IF;
  IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
  IF NEW.status = 'approved' THEN NEW.approved_at := now(); END IF;
  NEW.updated_at := now();
  RETURN NEW;
END $$;
CREATE TRIGGER market_insight_reports_lock BEFORE UPDATE OR DELETE ON public.market_insight_reports
FOR EACH ROW EXECUTE FUNCTION public.market_insight_reports_lock();