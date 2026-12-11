// Edge function: generate-erp-analysis
// Genererar köparsidig AI-tolkning av ERP behovsanalys via Lovable AI Gateway.

import { checkAndLogQuota } from "../_shared/ai-quota.ts";
import { PROMPT_CONFIDENTIALITY_SV } from "../_shared/prompt-guard.ts";
import { groupSentences } from "./readability.ts";

const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");

function isAllowedOrigin(origin: string): boolean {
  if (!origin) return false;
  if (origin.startsWith("http://localhost:")) return true;
  if (origin.endsWith(".lovable.app")) return true;
  if (origin.endsWith(".lovableproject.com")) return true;
  if (origin === "https://d365.se" || origin === "https://www.d365.se") return true;
  return false;
}

function getCorsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get("origin") || "";
  const allowedOrigin = isAllowedOrigin(origin) ? origin : "https://d365-svenska-guiden.lovable.app";
  return {
    "Access-Control-Allow-Origin": allowedOrigin,
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Credentials": "true",
  };
}

interface Payload {
  companyName?: string;
  contactName?: string;
  summary: Record<string, unknown>;
  recommendation: {
    product: string;
    reasons: string[];
    isCloseCall?: boolean;
    complexityLevel?: number;
    riskLevel?: string;
  };
}

interface AnalysisOutput {
  executiveSummary: string;
  aiInterpretation: string;
  valueHypothesis: string;
  whyPoints: string[];
  risks: string[];
  partnerProfile: string;
  nextSteps: string[];
  confidence: "Låg" | "Medel" | "Hög";
}

const FALLBACK: AnalysisOutput = {
  executiveSummary:
    "Era svar ger en första bild av verksamheten och vilken typ av affärssystem som bör utredas vidare. Underlaget räcker inte för att välja system.\n\n" +
    "Gå vidare med en kravspecifikation och diskutera samma underlag med två eller tre partners.",
  aiInterpretation:
    "## Ert nuläge\n" +
    "Svaren beskriver verksamhetens struktur, geografi och viktigaste arbetsflöden. De visar också vilka system och integrationer som finns i dag.\n\n" +
    "## Systemriktning\n" +
    "Komplexiteten ger en preliminär riktning, men flera krav behöver bekräftas innan ni väljer lösning.\n\n" +
    "## Data och AI\n" +
    "Datakvalitet, tydliga processer och utsett ansvar avgör hur långt ni kan gå med automatisering och AI. AI-ambitionen påverkar inte ensam valet av affärssystem.\n\n" +
    "## Viktigaste avvägningen\n" +
    "Jämför hur mycket standardfunktionerna täcker med den extra administration ett mer avancerat system kan innebära.",
  valueHypothesis:
    "Den största möjliga nyttan ligger ofta i färre manuella steg, bättre överblick och snabbare beslutsunderlag.\n\n" +
    "För att få effekten behöver ni först säkerställa datakvalitet, processägarskap och resurser för förändringsarbetet.",
  whyPoints: [
    "Verksamhetens struktur och geografi påverkar vilket system som bör utredas.",
    "Antal användare och transaktioner påverkar omfattning och licenskostnad.",
    "Befintliga system och integrationer påverkar hur bytet bör genomföras.",
    "Era viktigaste utmaningar behöver bli tydliga krav i nästa steg.",
  ],
  risks: [
    "Är det tydligt vem som äger och beslutar om varje huvudprocess?",
    "Finns tillräcklig tid och kompetens för datarengöring och integrationer?",
    "Är kraven tillräckligt konkreta för att jämföra system och partners?",
  ],
  partnerProfile:
    "## Rätt erfarenhet\n" +
    "Leta efter en partner med dokumenterad erfarenhet av er bransch, er storlek och liknande integrationer.\n\n" +
    "## Arbetssätt\n" +
    "Partnern bör kunna leda kravarbetet, förklara avvägningar tydligt och stödja förändringsarbetet. Be om exempel från liknande uppdrag.",
  nextSteps: [
    "Utse en styrgrupp och ansvariga för de viktigaste processerna.",
    "Beskriv nuläget och målbilden i en gemensam kravspecifikation.",
    "Inventera datakvaliteten och prioritera vad som måste rensas.",
    "Be två eller tre partners svara på samma kravunderlag.",
    "Säkerställ budget, tidplan och resurser för förändringsarbetet.",
  ],
  confidence: "Medel",
};

const PRODUCT_NAME_RE = /(Microsoft Dynamics 365|Dynamics 365 Finance & Supply Chain Management|Dynamics 365 Finance & Supply Chain|Dynamics 365 F&SCM|Dynamics 365 Customer Insights|Dynamics 365 Customer Service|Dynamics 365 Field Service|Dynamics 365 Contact Center|Dynamics 365 Sales|Dynamics 365|Business Central)/g;
const keepProductNamesTogether = (text: string) => text.replace(PRODUCT_NAME_RE, name => name.replace(/ /g, "\u00A0"));

Deno.serve(async (req: Request): Promise<Response> => {
  const cors = getCorsHeaders(req);
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: cors });
  }
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { "Content-Type": "application/json", ...cors },
    });
  }

  try {
    const quota = await checkAndLogQuota(req, 'generate-erp-analysis', 10);
    if (!quota.allowed) {
      return new Response(JSON.stringify({ error: 'Daglig gräns nådd, försök igen imorgon.' }), {
        status: 429, headers: { "Content-Type": "application/json", ...cors },
      });
    }

    if (!LOVABLE_API_KEY) {
      console.error("Missing LOVABLE_API_KEY");
      return new Response(JSON.stringify({ analysis: FALLBACK, fallback: true }), {
        status: 200,
        headers: { "Content-Type": "application/json", ...cors },
      });
    }

    let body: Payload;
    try {
      body = await req.json();
    } catch {
      return new Response(JSON.stringify({ error: "Invalid JSON" }), {
        status: 400,
        headers: { "Content-Type": "application/json", ...cors },
      });
    }

    const { summary, recommendation, companyName, contactName } = body || ({} as Payload);
    if (!summary || !recommendation) {
      return new Response(JSON.stringify({ error: "summary and recommendation required" }), {
        status: 400,
        headers: { "Content-Type": "application/json", ...cors },
      });
    }

    const system = [
      "Du är en rådgivare på köparens sida som hjälper svenska bolag att tolka en behovsanalys för affärssystem (ERP).",
      "Skriv ALLTID på svenska, neutralt, professionellt och utan säljretorik.",
      "Skriv för en upptagen beslutsfattare utan teknisk bakgrund. Använd korta meningar, vanliga svenska ord och tilltal ni/er.",
      "Varje stycke ska ha högst två meningar. Dela upp ämnesbyten med beskrivande markdown-rubriker på nivå ##.",
      "Undvik onödiga facktermer och engelska uttryck som dikotomi, granularitet, use case, fit-gap, PoC, compliance och intercompany. Skriv till exempel AI-användningsområde, jämför kraven med standardfunktionerna, pilotprojekt, regelefterlevnad och transaktioner mellan bolag.",
      "Upprepa inte samma resonemang i sammanfattning, tolkning, värdetext och punktlistor.",
      "Använd aldrig långt tankstreck och sätt aldrig komma direkt före ordet 'och'.",
      "Du ger ALDRIG ett definitivt systemval. Du ger en preliminär tolkning som beslutsunderlag inför kravspecifikation och partnerdialog.",
      "Skriv att svaren pekar mot en lösning eller att den bör utredas. Använd aldrig uttryck som naturliga valet, bäst eller rätt system.",
      "Presentera aldrig en systemfunktion som bekräftad för kundens krav. Skriv i stället att partnern ska visa hur standardfunktionerna hanterar kravet i en demonstration eller kravgenomgång.",
      "Gör skillnad mellan vad svaren visar och vad som behöver verifieras. Påstå inte att ett system eller en partner kan något som inte framgår av underlaget.",
      "Undvik orden 'oberoende', 'objektiv', 'opartisk' och 'köparsidig'. Beskriv i stället konkret vad köparen bör göra, fråga eller jämföra.",
      "Om underlaget är tunt, var explicit med osäkerheten och sätt confidence='Låg'.",
      "AI-intresse, AI-mognad eller önskade AI-användningsområden får ALDRIG ensamt styra valet mellan Business Central och Finance & Supply Chain Management. AI ska påverka datakrav, möjlig automatisering, partnerprofil och nästa steg, inte plattformsindikationen.",
      "Om aiMaturity är 'Låg', betona att data, processer och styrning behöver förbättras innan större AI-initiativ. Om 'Hög' eller 'Avancerad', föreslå konkreta AI-användningsområden. Anpassa partnerProfile till AI-mognaden.",
      "Returnera ENDAST giltig JSON enligt schemat, inga kodblock. Markdown används bara för ##-rubriker inne i textfälten.",
    ].join(" ");


    const schemaHint = {
      executiveSummary: "string (90-130 ord i två korta stycken med exakt två meningar vardera. Första stycket ger den preliminära huvudslutsatsen. Andra stycket säger hur underlaget bör användas. Texten ska kunna läsas fristående.)",
      aiInterpretation: "string (180-240 ord i fyra korta avsnitt. Varje avsnitt börjar med ## och en beskrivande rubrik, följt av högst två meningar. Täck nuläge, skäl till systemriktning, data och AI samt viktigaste avvägning. Inga punktlistor.)",
      valueHypothesis: "string (70-110 ord i två korta stycken. Beskriv först den viktigaste möjliga affärsnyttan och sedan vilka förutsättningar som krävs. Upprepa inte systemmotiveringen.)",
      whyPoints: "string[] (4-5 punkter som kopplar ett faktiskt svar till systemriktningen. En mening och högst 25 ord per punkt. Skriv inte att systemet stödjer, har, matchar eller förenklar ett krav. Skriv i stället vad som talar för riktningen och vad partnern bör visa eller utreda.)",
      risks: "string[] (4-5 frågor att lösa innan systemval eller partnerval. En tydlig fråga och högst 25 ord per punkt.)",
      partnerProfile: "string (70-100 ord i två eller tre korta avsnitt med ##-rubriker. Beskriv branscherfarenhet, arbetssätt, data och AI-kompetens samt stöd i förändringsarbetet utifrån underlaget.)",
      nextSteps: "string[] (5-6 åtgärder i prioritetsordning. Börja med verb, skriv en mening och högst 25 ord per punkt.)",
      confidence: "Låg | Medel | Hög (underlagets säkerhet baserat på hur kompletta och konsekventa svaren är)",
    };

    const userPrompt = [
      `Företag: ${companyName || "Ej angivet"}`,
      `Kontakt: ${contactName || "Ej angivet"}`,
      "",
      "Sammanfattning av svar:",
      "```json",
      JSON.stringify(summary, null, 2),
      "```",
      "",
      "Preliminär systemindikation (från regelbaserad scoring):",
      "```json",
      JSON.stringify(recommendation, null, 2),
      "```",
      "",
      "Generera ett analysunderlag för köparen enligt detta schema (returnera ENDAST JSON):",
      "```json",
      JSON.stringify(schemaHint, null, 2),
      "```",
    ].join("\n");

    const aiRes = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Lovable-API-Key": LOVABLE_API_KEY,
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: system + PROMPT_CONFIDENTIALITY_SV },
          { role: "user", content: userPrompt },
        ],
        response_format: { type: "json_object" },
      }),
    });

    if (!aiRes.ok) {
      const errText = await aiRes.text();
      console.error("AI gateway error", aiRes.status, errText);
      if (aiRes.status === 429 || aiRes.status === 402) {
        return new Response(
          JSON.stringify({ analysis: FALLBACK, fallback: true, reason: aiRes.status === 429 ? "rate_limited" : "credits_exhausted" }),
          { status: 200, headers: { "Content-Type": "application/json", ...cors } },
        );
      }
      return new Response(JSON.stringify({ analysis: FALLBACK, fallback: true }), {
        status: 200,
        headers: { "Content-Type": "application/json", ...cors },
      });
    }

    const aiJson = await aiRes.json();
    const content: string = aiJson?.choices?.[0]?.message?.content || "";
    let parsed: AnalysisOutput;
    try {
      parsed = JSON.parse(content);
    } catch {
      const match = content.match(/\{[\s\S]*\}/);
      parsed = match ? JSON.parse(match[0]) : FALLBACK;
    }

    const safe: AnalysisOutput = {
      executiveSummary: keepProductNamesTogether(groupSentences(String(parsed.executiveSummary || FALLBACK.executiveSummary).slice(0, 3000))),
      aiInterpretation: keepProductNamesTogether(String(parsed.aiInterpretation || FALLBACK.aiInterpretation).slice(0, 6000)),
      valueHypothesis: keepProductNamesTogether(groupSentences(String(parsed.valueHypothesis || FALLBACK.valueHypothesis).slice(0, 3000))),
      whyPoints: (Array.isArray(parsed.whyPoints) ? parsed.whyPoints : FALLBACK.whyPoints)
        .slice(0, 5).map((s) => keepProductNamesTogether(String(s).slice(0, 500))),
      risks: (Array.isArray(parsed.risks) ? parsed.risks : FALLBACK.risks)
        .slice(0, 5).map((s) => keepProductNamesTogether(String(s).slice(0, 500))),
      partnerProfile: keepProductNamesTogether(String(parsed.partnerProfile || FALLBACK.partnerProfile).slice(0, 2500)),
      nextSteps: (Array.isArray(parsed.nextSteps) ? parsed.nextSteps : FALLBACK.nextSteps)
        .slice(0, 6).map((s) => keepProductNamesTogether(String(s).slice(0, 500))),
      confidence: ["Låg", "Medel", "Hög"].includes(String(parsed.confidence)) ? parsed.confidence : "Medel",
    };

    return new Response(JSON.stringify({ analysis: safe }), {
      status: 200,
      headers: { "Content-Type": "application/json", ...cors },
    });
  } catch (err) {
    console.error("generate-erp-analysis error", err);
    return new Response(JSON.stringify({ analysis: FALLBACK, fallback: true }), {
      status: 200,
      headers: { "Content-Type": "application/json", ...cors },
    });
  }
});
