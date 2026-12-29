import { supabase } from "@/integrations/supabase/client";
import type { PartnerDesign } from "@/lib/partnerDesign";

export interface SavedPartnerDesign { partner_slug: string; draft: PartnerDesign; published: PartnerDesign | null; updated_at: string; published_at: string | null }

/** Anropar designhanteringen med redaktionens inloggning. Felet bär serverns svenska text och statuskod. */
export async function callPartnerDesigns<T>(token: string, body: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.functions.invoke("manage-partner-designs", { body, headers: { Authorization: `Bearer ${token}` } });
  if (!error) return data as T;
  const context = (error as { context?: Response }).context;
  let message = "Designen kunde inte hanteras. Försök igen.";
  try { message = (await context?.json())?.error || message; } catch { /* behåll det allmänna felet */ }
  throw Object.assign(new Error(message), { status: context?.status });
}
