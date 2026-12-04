CREATE OR REPLACE FUNCTION public.newsletter_confirm_token(_hash text) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE n integer; BEGIN
 UPDATE public.newsletter_subscribers SET status='aktiv',confirmed_at=now(),unsubscribed_at=NULL,confirmation_expires_at=NULL,consent_text_version='nl-2026-11',first_name=coalesce(nullif(first_name,''),pending_details->>'first_name'),company=coalesce(nullif(company,''),pending_details->>'company'),source_page=coalesce(nullif(source_page,''),pending_details->>'source_page'),pending_details=NULL
 WHERE confirmation_token_hash=_hash AND list='kopare' AND confirmation_expires_at>now() AND NOT EXISTS(SELECT 1 FROM public.suppressed_emails s WHERE lower(s.email)=newsletter_subscribers.email AND s.reason IN ('bounce','complaint'));
 GET DIAGNOSTICS n=ROW_COUNT;
 RETURN n=1 OR EXISTS(SELECT 1 FROM public.newsletter_subscribers WHERE confirmation_token_hash=_hash AND status='aktiv');
END $$;
REVOKE ALL ON FUNCTION public.newsletter_confirm_token(text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.newsletter_confirm_token(text) TO service_role;