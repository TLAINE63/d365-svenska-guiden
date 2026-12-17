ALTER TABLE public.miljonfragor ADD COLUMN sort_order integer NOT NULL DEFAULT 2147483647;
WITH ordered AS (SELECT id, row_number() OVER (ORDER BY number, id)::integer AS position FROM public.miljonfragor) UPDATE public.miljonfragor q SET sort_order=o.position FROM ordered o WHERE q.id=o.id;
CREATE INDEX miljonfragor_editor_order_idx ON public.miljonfragor(sort_order, number);
COMMENT ON COLUMN public.miljonfragor.sort_order IS 'Editorial planning order only; never changes public publication order, numbers or URLs.';
CREATE FUNCTION public.miljonfraga_reorder(_ids uuid[]) RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path=public AS $$
BEGIN
 LOCK TABLE public.miljonfragor IN SHARE ROW EXCLUSIVE MODE;
 IF _ids IS NULL OR cardinality(_ids)=0 OR cardinality(_ids)<>(SELECT count(*) FROM public.miljonfragor) OR cardinality(_ids)<>(SELECT count(DISTINCT id) FROM unnest(_ids) id) OR EXISTS(SELECT 1 FROM unnest(_ids) id WHERE NOT EXISTS(SELECT 1 FROM public.miljonfragor q WHERE q.id=id)) THEN
  RAISE EXCEPTION 'MF_ORDER_STALE: Reload the question library';
 END IF;
 UPDATE public.miljonfragor q SET sort_order=o.position::integer FROM unnest(_ids) WITH ORDINALITY AS o(id,position) WHERE q.id=o.id AND q.sort_order IS DISTINCT FROM o.position::integer;
END $$;
REVOKE ALL ON FUNCTION public.miljonfraga_reorder(uuid[]) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.miljonfraga_reorder(uuid[]) TO service_role;