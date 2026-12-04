CREATE TABLE public.signal_settings (
  id text PRIMARY KEY DEFAULT 'current' CHECK (id = 'current'),
  points jsonb NOT NULL DEFAULT '{}'::jsonb,
  recency jsonb NOT NULL DEFAULT '[]'::jsonb,
  completion_since date NOT NULL DEFAULT DATE '2026-12-04',
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.signal_settings TO service_role;
ALTER TABLE public.signal_settings ENABLE ROW LEVEL SECURITY;
COMMENT ON TABLE public.signal_settings IS 'Signalpoäng, aktualitetsviktning och aktiveringsdatum (köpresan Del G). Endast service role; redigeras via manage-page-stages.';