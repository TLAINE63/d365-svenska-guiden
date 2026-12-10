// Presentation rules for the on-screen result of the ERP needs analysis (/ERPbehovsanalys/).
// Pure functions: scoring stays in the page, this only turns its output into readable sections.

export type ErpOutcome =
  | "Business Central"
  | "Business Central med tillägg"
  | "Finance & Supply Chain Management"
  | "Båda bör utvärderas"
  | "För tidigt att avgöra";

export const COMPLEXITY_LABELS = ["", "Grundläggande ERP", "Strukturerat ERP", "Avancerat ERP", "Enterprise ERP"];

export const COMPLEXITY_TEXT: Record<number, { text: string; strengths: string[]; gaps: string[] }> = {
  1: {
    text: "Ni har relativt enkla ERP-behov med begränsad komplexitet i struktur och processer. Det finns goda möjligheter att snabbt få värde av ett modernt affärssystem.",
    strengths: ["Enkel och snabb implementation", "Låg totalkostnad och tydlig nytta", "Lätthanterade processer", "Utrymme att växa i systemet"],
    gaps: ["Begränsat systemstöd idag", "Manuella moment som kan tas bort", "Mer kan standardiseras"],
  },
  2: {
    text: "Ni har måttlig komplexitet med etablerade affärsprocesser. Rätt plattform låter er effektivisera och automatisera utan onödig komplexitet.",
    strengths: ["Etablerade affärsprocesser", "Viss systemerfarenhet", "Tydlig ansvarsfördelning"],
    gaps: ["Integrationer behöver planeras", "Manuell rapportering", "Processer är inte fullt standardiserade"],
  },
  3: {
    text: "Ni har påtaglig komplexitet i struktur eller operativa processer. Projektet kräver noggrann förberedelse och en partner med dokumenterad erfarenhet av liknande uppdrag.",
    strengths: ["Tydliga processkrav", "IT-mognad på plats", "Strukturerad styrmodell"],
    gaps: ["Integrationsbehoven kräver en plan", "Förändringsledning blir viktig", "Partnern behöver kunna er bransch"],
  },
  4: {
    text: "Ni har hög komplexitet med många bolag, globala flöden eller avancerade operativa krav. Partnerval och projektupplägg avgör utfallet.",
    strengths: ["Stor intern IT-kapacitet", "Tydlig global styrmodell", "Väldefinierade systemkrav"],
    gaps: ["Lång implementationstid att planera för", "Kräver partner med erfarenhet av stora program", "Förändringsledning är kritisk"],
  },
};

export function outcomeHeadline(outcome: ErpOutcome): { title: string; lead: string } {
  switch (outcome) {
    case "Business Central":
      return { title: "Era svar pekar mot Business Central", lead: "Behoven ryms i ett standardnära affärssystem för mindre och medelstora bolag. Bekräfta bilden i en förstudie innan ni väljer partner." };
    case "Business Central med tillägg":
      return { title: "Era svar pekar mot Business Central med tillägg", lead: "Kärnan ryms i Business Central, men flera av era behov löses normalt med tilläggslösningar. Ta med dem i kravställningen från start." };
    case "Finance & Supply Chain Management":
      return { title: "Era svar pekar mot Finance & Supply Chain Management", lead: "Struktur, volym eller processdjup talar för Microsofts större affärssystem. Räkna med ett längre projekt och högre krav på partnern." };
    case "Båda bör utvärderas":
      return { title: "Utvärdera både Business Central och Finance & Supply Chain Management", lead: "Svaren väger nästan lika åt båda hållen. Låt en förstudie pröva de behov som skiljer systemen åt innan ni bestämmer er." };
    default:
      return { title: "Det är för tidigt att peka ut ett system", lead: "Underlaget räcker inte för en säker indikation. Komplettera svaren om struktur, flöden och nuvarande system, så blir bilden tydligare." };
  }
}

export const FOCUS_AREAS: Record<"bc" | "fscm", { name: string; items: string[] }> = {
  bc: {
    name: "Business Central",
    items: [
      "Ekonomi och redovisning i molnet",
      "Lagerstyrning och orderhantering",
      "Rapportering med Power BI",
      "Copilot i det dagliga arbetet",
      "Integration med Microsoft 365",
    ],
  },
  fscm: {
    name: "Finance & Supply Chain Management",
    items: [
      "Koncernredovisning för många bolag",
      "Global supply chain och lager på flera platser",
      "Avancerad tillverkning och planering",
      "Prognoser för efterfrågan",
      "Regelefterlevnad i flera länder",
    ],
  },
};

/** Which product columns to show, always Business Central before F&SCM. */
export function focusColumns(outcome: ErpOutcome): ("bc" | "fscm")[] {
  if (outcome === "Båda bör utvärderas") return ["bc", "fscm"];
  if (outcome === "För tidigt att avgöra") return [];
  return outcome === "Finance & Supply Chain Management" ? ["fscm"] : ["bc"];
}

export type DimensionLevel = "Låg" | "Medel" | "Hög";

export function dimensionLevel(score: number, max: number): { level: DimensionLevel; percent: number } {
  const percent = Math.max(0, Math.min(100, Math.round((score / max) * 100)));
  return { level: percent >= 60 ? "Hög" : percent >= 30 ? "Medel" : "Låg", percent };
}

export interface PartnerType { label: string; description: string }

export function partnerTypes(input: {
  /** null when the analysis does not point to one system; no system specialist is then suggested. */
  product: "bc" | "fscm" | null;
  complexityLevel: number;
  riskLevel: string;
  businessModel: string;
  industry: string;
}): PartnerType[] {
  const { product, complexityLevel, riskLevel, businessModel, industry } = input;
  const partners: PartnerType[] = [];
  if (complexityLevel >= 3 || riskLevel === "Hög" || riskLevel === "Medel-hög") {
    partners.push({ label: "Erfarenhet av komplexa införanden", description: "Partner med dokumenterad erfarenhet av många bolag, flera länder eller stora program." });
  }
  if (product === "bc" && complexityLevel <= 2) {
    partners.push({ label: "Business Central-specialist", description: "Partner som är van vid snabba och kostnadseffektiva införanden för växande bolag." });
  }
  if (product === "fscm") {
    partners.push({ label: "Partner för Finance & Supply Chain Management", description: "Partner med certifiering och bevisad kompetens i Finance & Supply Chain Management." });
  }
  if (businessModel === "Produktion") {
    partners.push({ label: "Tillverkningsspecialist", description: "Partner med djup kunskap om planering, produktion och kvalitet i Dynamics 365." });
  }
  if (partners.length === 0 && product === "bc") {
    partners.push({ label: "Business Central-specialist", description: "Partner som är van vid effektiva införanden för medelstora organisationer." });
  }
  if (product === null) {
    partners.push({ label: "Erfarenhet av båda affärssystemen", description: "Partner som levererar både Business Central och Finance & Supply Chain Management och kan pröva valet utan egen slagsida." });
  }
  const modelDescriptions: Record<string, string> = {
    Distribution: "Erfarenhet av lager, logistik, inköp och varuflöden.",
    Konsulttjänster: "Erfarenhet av projektredovisning, resursplanering och konsultverksamhet.",
    "Retail / E-handel": "Erfarenhet av butik, kassa, e-handel och försäljning i flera kanaler.",
  };
  if (businessModel && businessModel !== "Produktion") {
    partners.push({
      label: `Kompetens inom ${businessModel}`,
      description: modelDescriptions[businessModel] || `Partner med erfarenhet av affärsmodellen ${businessModel}.`,
    });
  }
  if (industry) {
    partners.push({ label: `Branscherfarenhet: ${industry}`, description: `Partner med dokumenterade kundcase eller specialisering inom ${industry}.` });
  }
  return partners;
}

export interface NextStep { title: string; text: string; to?: string; cta?: string }

export function nextSteps(outcome: ErpOutcome, hasAddons: boolean): NextStep[] {
  const partnerTo =
    outcome === "Finance & Supply Chain Management" ? "/finance-supply-chain-partners-sverige/"
    : outcome === "Business Central" || outcome === "Business Central med tillägg" ? "/business-central-partners-sverige/"
    : "/valjdynamics365partner/";
  const steps: NextStep[] = [];
  if (outcome === "För tidigt att avgöra") {
    steps.push({ title: "Komplettera underlaget", text: "Gå tillbaka och fyll i stegen om komplexitet, nuvarande system och utmaningar. Då kan analysen ge en tydligare indikation." });
  }
  steps.push({ title: "Förankra bilden internt", text: "Skicka analysen som PDF till er själva och gå igenom den med ekonomi, verksamhet och IT innan ni går vidare." });
  steps.push({ title: "Gör en kravspecifikation", text: "Rangordna kraven så att alla partners svarar på samma underlag.", to: "/kravspecifikation/", cta: "Skapa kravspecifikation" });
  if (hasAddons) {
    steps.push({ title: "Utred tilläggen tidigt", text: "Se vilka tilläggslösningar som finns för de behov som standardsystemet inte täcker.", to: "/tillagg/", cta: "Se tilläggslösningar" });
  }
  steps.push({ title: "Räkna på kostnaden", text: "Få ett spann för licens, införande och förvaltning innan ni begär offerter.", to: "/kostnad/", cta: "Räkna på kostnaden" });
  steps.push({ title: "Jämför partners", text: "Välj två till tre partners med erfarenhet av er bransch och er storlek.", to: partnerTo, cta: "Se partners" });
  return steps;
}

export function timelineNote(timeline: string): string | null {
  switch (timeline) {
    case "Under kommande halvår": return "Med beslut inom ett halvår behöver kravspecifikation och partnerdialog starta nu.";
    case "Inom 6-12 månader": return "Med beslut inom 6–12 månader finns tid för en ordentlig förstudie före partnervalet.";
    case "Under nästa 12-24 månader": return "Med 12–24 månader till beslut kan ni börja med att städa data och dokumentera processer.";
    case "Inga planer just nu": return "Utan beslutad tidplan räcker det att förankra bilden internt och bevaka när nuvarande system behöver bytas.";
    default: return null;
  }
}
