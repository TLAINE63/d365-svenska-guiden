CREATE TABLE public.wrapped_report_contacts (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 company_name text NOT NULL,
 contact_name text NOT NULL DEFAULT '',
 email text NOT NULL,
 audience text NOT NULL DEFAULT 'other' CHECK (audience IN ('partner','isv','microsoft','csp','other')),
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE (email)
);
GRANT ALL ON public.wrapped_report_contacts TO service_role;
ALTER TABLE public.wrapped_report_contacts ENABLE ROW LEVEL SECURITY;
COMMENT ON TABLE public.wrapped_report_contacts IS 'Private Wrapped address book, accessed only via role-checked report actions; no public profile, CRM pipeline or newsletter subscription.';