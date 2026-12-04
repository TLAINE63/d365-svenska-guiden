import { readToolContext, type ToolEntry } from "@/lib/toolContext";

export function findTool(tool: string): ToolEntry | undefined {
  return readToolContext().find((t) => t.tool === tool);
}

/** Behovsguidens nycklar i klartext. Prefixen skiljer det besökaren uppgett (stated_) från guidens bedömning (engine_). */
export const GUIDE_KEY_LABEL: Record<string, string> = {
  stated_intent: "Vill", stated_subject: "Gäller", stated_scope: "Omfattning", stated_product_interest: "Lösning i åtanke", stated_systems: "Nuläge",
  stated_company_structure: "Bolag", stated_employees: "Anställda", stated_users: "Användare", stated_triggers: "Varför nu", stated_stage: "Angivet stadium",
  stated_timeline: "Tidplan", stated_existing_customer: "Befintlig Dynamics 365-kund",
  engine_recommendation: "Guidens bedömning", engine_strength: "Styrka", engine_alternatives: "Alternativ", engine_complements: "Kompletterande områden",
  engine_action_plan: "Handlingsplan", engine_deepened: "Fördjupning gjord",
};

/** Kort textsammanfattning av ett verktygsresultat, används som förifylld beskrivning (max 1000 tecken). */
export function toolSummary(t: ToolEntry): string {
  const head = [t.label, t.industry && `bransch ${t.industry}`, t.users && `${t.users} användare`].filter(Boolean).join(", ");
  const rows = Object.entries(t.values).map(([k, v]) => `${GUIDE_KEY_LABEL[k] ?? k}: ${v}`).join("; ");
  return `Underlag från ${head}. ${rows}`.slice(0, 1000);
}

