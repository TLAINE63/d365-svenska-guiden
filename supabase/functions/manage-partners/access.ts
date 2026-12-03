// Allow-list: new database fields stay private until explicitly approved here.
export const EDITOR_PARTNER_FIELDS = [
  "id", "slug", "name", "description", "logo_url", "website", "email",
  "phone", "address", "applications", "industries", "is_featured",
  "created_at", "updated_at", "geography", "secondary_industries",
  "product_filters", "contact_person", "logo_dark_bg", "customer_examples",
  "industry_apps", "office_cities", "map_url", "contact_photo_url",
  "youtube_video_id", "platform_capabilities", "ai_summary",
  "ai_summary_generated_at", "industry_pitches", "published_at",
  "description_ai_generated", "description_generated_at", "positioning_statement",
  "delivery_profile", "team_size_sweden", "implementations_done", "not_a_fit",
  "implementations_per_app", "ai_profile", "product_profiles", "extended_content",
  "extended_content_updated_at", "partner_size_tier", "partner_size_tier_needs_review",
  "profile_level", "observed_products", "observed_industries", "observed_locations",
  "observed_updated_at", "hide_basic_card", "observed_company_sizes",
  "observed_revenue", "observed_delivery_geo", "extended_summary", "ai_summary_full",
  "best_fit_for", "ai_tags", "extended_competencies", "extended_competency_evidence",
  "team_size_per_app", "key_differentiators", "key_differentiators_source",
  "public_profile_summary", "public_focus_tags", "public_topics_12m",
  "public_profile_sources", "public_profile_updated_at", "information_status",
  "information_verified_at", "partner_updated_at",
] as const;

export function partnerReadColumns(role: unknown): string {
  return role === "admin" ? "*" : EDITOR_PARTNER_FIELDS.join(",");
}

export function partnerActionAllowed(role: unknown, action: unknown, partner?: object): boolean {
  if (role === "admin") return true;
  if (role !== "editor") return false;
  if (action === "get-full" || action === "get-one") return true;
  if (action !== "update" || !partner) return false;
  return Object.keys(partner).every((field) =>
    (EDITOR_PARTNER_FIELDS as readonly string[]).includes(field),
  );
}