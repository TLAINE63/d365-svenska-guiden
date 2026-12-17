ALTER TABLE public.partners
  ADD COLUMN publish_d365guide boolean,
  ADD COLUMN nordic_offices jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN content_i18n jsonb NOT NULL DEFAULT '{}'::jsonb;

COMMENT ON COLUMN public.partners.publish_d365guide IS 'Partner''s own answer in the profile link: also show on d365guide.com. NULL = not answered yet.';
COMMENT ON COLUMN public.partners.nordic_offices IS 'Office cities per Nordic country outside Sweden, e.g. {"no":["Oslo"],"dk":[],"fi":[]}. Swedish cities stay in office_cities.';
COMMENT ON COLUMN public.partners.content_i18n IS 'Partner-entered texts per language. en: {description, positioning_statement, ai_generated: [fields saved as unedited AI suggestion]}.';

CREATE OR REPLACE VIEW public.partners_public AS
 SELECT id, slug, name, description, logo_url, logo_dark_bg, website, email, contact_person, contact_photo_url, phone,
    applications, industries, secondary_industries, geography, product_filters, industry_apps, is_featured, customer_examples,
    office_cities, map_url, youtube_video_id, created_at, updated_at, industry_pitches, agreement_signed, related_party,
    positioning_statement, delivery_profile, team_size_sweden, implementations_done, not_a_fit, implementations_per_app,
    ai_summary, ai_summary_generated_at, ai_profile, extended_content, extended_content_updated_at, partner_size_tier,
    partner_size_tier_needs_review, ai_summary_full, best_fit_for, ai_tags, extended_competencies, team_size_per_app,
    key_differentiators, key_differentiators_source, public_profile_summary, public_focus_tags, public_topics_12m,
    public_profile_sources, public_profile_updated_at, information_status, information_verified_at,
    publish_d365guide, nordic_offices, content_i18n
   FROM partners
  WHERE is_featured = true;

CREATE OR REPLACE VIEW public.partners_basic_public AS
 SELECT id, slug, name, website, observed_products, observed_industries, observed_locations, observed_updated_at,
    observed_company_sizes, observed_revenue, observed_delivery_geo, extended_content, extended_content_updated_at,
    extended_summary, profile_level, created_at, updated_at, information_status, information_verified_at,
    publish_d365guide, nordic_offices, content_i18n
   FROM partners
  WHERE COALESCE(is_featured, false) = false AND COALESCE(hide_basic_card, false) = false AND (COALESCE(observed_products, '{}'::jsonb) <> '{}'::jsonb OR COALESCE(observed_industries, '{}'::jsonb) <> '{}'::jsonb OR COALESCE(array_length(observed_locations, 1), 0) > 0);