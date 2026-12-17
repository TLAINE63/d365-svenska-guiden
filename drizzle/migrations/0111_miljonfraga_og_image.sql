ALTER TABLE public.miljonfragor ADD COLUMN og_image_url text;
COMMENT ON COLUMN public.miljonfragor.og_image_url IS 'Länkbild 1200 x 627 för delning (Open Graph). Skapas i Redaktionen och sparas via manage-miljonfragan.';

CREATE OR REPLACE VIEW public.miljonfragor_public AS
 SELECT q.id,
    q.number,
    q.slug,
    q.question,
    q.answer_a,
    q.answer_b,
    q.answer_c,
    q.answer_d,
    q.category,
    q.published_at,
    q.voting_open,
        CASE
            WHEN q.comment_published THEN q.comment
            ELSE NULL::text
        END AS comment,
    q.related_links,
    q.seo_title,
    q.seo_description,
    q.updated_at,
    i.url AS image_url,
    i.focus_x AS image_focus_x,
    i.focus_y AS image_focus_y,
        CASE
            WHEN q.comment_published THEN q.advice
            ELSE NULL::text
        END AS advice,
    q.next_step,
    q.og_image_url
   FROM (public.miljonfragor q
     LEFT JOIN public.miljonfraga_images i ON ((i.id = q.image_id)))
  WHERE ((q.status = 'publicerad'::text) AND (q.published_at IS NOT NULL) AND (q.published_at <= now()));