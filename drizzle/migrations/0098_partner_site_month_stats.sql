CREATE TABLE public.partner_site_month_stats (
  site text NOT NULL,
  partner_slug text NOT NULL,
  month text NOT NULL CHECK (month ~ '^\d{4}-(0[1-9]|1[0-2])$'),
  profile_views integer NOT NULL DEFAULT 0 CHECK (profile_views >= 0),
  listings integer NOT NULL DEFAULT 0 CHECK (listings >= 0),
  card_views integer NOT NULL DEFAULT 0 CHECK (card_views >= 0),
  comparisons integer NOT NULL DEFAULT 0 CHECK (comparisons >= 0),
  web_clicks integer NOT NULL DEFAULT 0 CHECK (web_clicks >= 0),
  imported_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (site, partner_slug, month)
);
GRANT ALL ON public.partner_site_month_stats TO service_role;
ALTER TABLE public.partner_site_month_stats ENABLE ROW LEVEL SECURITY;