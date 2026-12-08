CREATE OR REPLACE FUNCTION public.newsletter_sync_contact()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE j jsonb=to_jsonb(NEW); c text;
BEGIN
 IF TG_TABLE_NAME='partners' THEN
 PERFORM public.newsletter_register_contact(j->>'admin_contact_email','partner',j->>'slug',j->>'name',NULL);
 PERFORM public.newsletter_register_contact(j->>'email','partner',j->>'slug',j->>'name',NULL);
 PERFORM public.newsletter_register_contact(j->>'invoice_email','partner',j->>'slug',j->>'name',NULL);
 ELSIF TG_TABLE_NAME IN ('isv_vendor_internal','isv_vendor_contacts') THEN
 SELECT name INTO c FROM public.isv_vendors WHERE slug=j->>'vendor_slug';
 PERFORM public.newsletter_register_contact(j->>'contact_email','isv',j->>'vendor_slug',c,j->>'contact_name');
 ELSE
 IF j->>'vendor_slug' IS NOT NULL THEN PERFORM public.newsletter_register_contact(j->>'email','isv',j->>'vendor_slug',j->>'vendor_name',NULL); END IF;
 END IF;
 RETURN NEW;
END $function$;
CREATE TRIGGER newsletter_isv_extra_contact AFTER INSERT OR UPDATE OF contact_email ON public.isv_vendor_contacts FOR EACH ROW EXECUTE FUNCTION public.newsletter_sync_contact();