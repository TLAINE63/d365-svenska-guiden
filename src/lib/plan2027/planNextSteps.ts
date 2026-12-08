/**
 * Möjliga nästa steg för ett initiativ i Min D365-plan (Etapp 4A). Ren logik utan lagring.
 * Stegen pekar bara på verktyg och sidor som redan finns, väljs av initiativets uttryckligt angivna typ och av
 * vad som saknas i initiativet, och är högst tre. Utan angiven typ visas inga steg: ett saknat nästa steg är tillåtet.
 * Ingen rangordning av produkter eller partners och inga rekommendationer.
 */
import type { Artifact, Initiative, PlanItem } from "./model";

export interface PlanNextStep { id: string; label: string; description: string; to: string }

const STEP = {
  guide: { id: "guide", label: "Gör Behovsguiden", description: "Några frågor om er verksamhet ger en första bild av vilka lösningar som kan passa.", to: "/kom-igang/" },
  cost: { id: "cost", label: "Beräkna kostnader", description: "Få en första uppskattning av licenser och införande.", to: "/kostnad/" },
  partners: { id: "partners", label: "Utforska partners", description: "Sök bland partners efter produkt, bransch och storlek.", to: "/valjdynamics365partner/" },
  compare: { id: "compare", label: "Jämför partners i kortlistan", description: "Ställ era sparade partners sida vid sida.", to: "/jamfor-partners/" },
  reqErp: { id: "requirements", label: "Komplettera krav", description: "Bygg en kravspecifikation att utgå från i dialogen med leverantörer.", to: "/kravspecifikation/" },
  reqSales: { id: "requirements", label: "Komplettera krav", description: "Bygg en kravspecifikation för säljstöd att utgå från i dialogen med leverantörer.", to: "/kravspecifikation-sales/" },
  addons: { id: "addons", label: "Utforska tilläggslösningar", description: "Bläddra i katalogen efter behov, produkt och bransch.", to: "/kunskapscenter/dynamics-365-tillagg/" },
  aiExamples: { id: "ai-examples", label: "Se exempel på AI i Dynamics 365", description: "Verifierade exempel på vad som går att göra idag.", to: "/ai/exempel/" },
  ai: { id: "ai", label: "Läs om AI och agenter", description: "En orientering om Copilot och agenter i affärssystem och CRM.", to: "/ai/" },
  existing: { id: "existing", label: "Se vägar för befintliga kunder", description: "Sex vanliga situationer för er som redan använder Dynamics.", to: "/befintlig-kund/" },
  switchGuide: { id: "switch", label: "Gå igenom guiden om partnerbyte", description: "Vad som är bra att reda ut innan ni byter partner.", to: "/guider/byta-dynamics-partner/" },
  competence: { id: "competence", label: "Beskriv kompetensbehovet", description: "Roll, produkt och specialisering, steg för steg.", to: "/kompetens/" },
  knowledge: { id: "knowledge", label: "Läs i Kunskapscenter", description: "Guider och jämförelser för er som orienterar er.", to: "/kunskapscenter/" },
} satisfies Record<string, PlanNextStep>;

export const PLAN_NEXT_STEP_PATHS = [...new Set(Object.values(STEP).map((s) => s.to))];

export function planNextSteps(initiative: Initiative, items: PlanItem[], artifacts: Artifact[]): PlanNextStep[] {
  const own = items.filter((i) => i.initiativeId === initiative.id);
  const products = own.filter((i) => i.kind !== "partner");
  const partners = own.filter((i) => i.kind === "partner");
  const hasArtifact = artifacts.some((a) => a.initiativeIds.includes(initiative.id));
  const shortlisted = new Set(partners.filter((p) => p.shortlisted).map((p) => p.ref)).size;
  const steps: (PlanNextStep | false)[] = (() => {
    switch (initiative.type) {
      case "new_solution":
      case "modernization":
        return [
          products.length === 0 && STEP.guide,
          products.length > 0 && (products.some((p) => p.ref === "sales") ? STEP.reqSales : STEP.reqErp),
          !hasArtifact && STEP.cost,
          shortlisted >= 2 ? STEP.compare : partners.length === 0 && STEP.partners,
        ];
      case "addon": return [products.length === 0 && STEP.addons, partners.length === 0 && STEP.partners, products.length > 0 && STEP.addons];
      case "ai": return [STEP.aiExamples, STEP.ai];
      case "extension": return [STEP.existing, products.length === 0 && STEP.addons];
      case "partner_switch": return [STEP.switchGuide, shortlisted >= 2 ? STEP.compare : STEP.partners];
      case "specialist": return [STEP.competence];
      case "orientation": return [STEP.guide, STEP.knowledge];
      default: return [];
    }
  })();
  const seen = new Set<string>();
  return steps.filter((s): s is PlanNextStep => Boolean(s) && !seen.has((s as PlanNextStep).id) && Boolean(seen.add((s as PlanNextStep).id))).slice(0, 3);
}
