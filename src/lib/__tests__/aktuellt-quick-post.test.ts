import { describe, expect, it } from "vitest";
import {
  aktuelltCardText,
  aktuelltDisplayTitle,
  aktuelltLead,
  cleanLinkedInQuickText,
  isOwnLinkedInQuickPost,
  linkedInQuickTitle,
  quickPostDescription,
  splitAktuelltParagraphs,
} from "@/lib/aktuellt";

const crmText = `Behöver vi verkligen köpa CRM-system i framtiden?

En Microsoftpartner sa nyligen till mig:
”CRM behöver man inte köpa längre.”

Det fick mig att fundera.`;

const powerBiText = `Miljoner på Power BI. Budgeten fortfarande i Excel.

Lite märkligt, eller hur?

Vi har blivit fantastiskt duktiga på att visualisera vad som redan hänt.
Men när vi ska planera framåt är det ofta samma gamla Excel-filer som gäller.`;

describe("Egna LinkedIn-inlägg", () => {
  it("tar bort författare, gilla-markeringar och kommentarer från rubriken", () => {
    expect(linkedInQuickTitle("Thomas Laine | Cloudahead AB | 51 likes · 13 comments | LinkedIn", crmText))
      .toBe("Behöver vi verkligen köpa CRM-system i framtiden?");
    expect(linkedInQuickTitle("Thomas Laine | Cloudahead AB | 5 likes | LinkedIn", powerBiText))
      .toBe("Miljoner på Power BI. Budgeten fortfarande i Excel.");
  });

  it("känner igen LinkedIns nyare titelformat men ändrar inte vanliga artikelrubriker", () => {
    expect(linkedInQuickTitle("#dynamics365 #crm | Thomas Laine | 13 comments", crmText))
      .toBe("Behöver vi verkligen köpa CRM-system i framtiden?");
    expect(linkedInQuickTitle("En vanlig redaktionell rubrik", crmText)).toBe("En vanlig redaktionell rubrik");
  });

  it("gör tomma rader till stycken och håller ihop enkla radbyten", () => {
    expect(splitAktuelltParagraphs(powerBiText)).toEqual([
      "Miljoner på Power BI. Budgeten fortfarande i Excel.",
      "Lite märkligt, eller hur?",
      "Vi har blivit fantastiskt duktiga på att visualisera vad som redan hänt. Men när vi ska planera framåt är det ofta samma gamla Excel-filer som gäller.",
    ]);
  });

  it("visar kort ingress utan att upprepa rubriken på kortet", () => {
    const article = { title: "Thomas Laine | Cloudahead AB | 51 likes · 13 comments | LinkedIn", description: crmText, source_name: "lnkd.in" };
    expect(aktuelltDisplayTitle(article)).toBe("Behöver vi verkligen köpa CRM-system i framtiden?");
    expect(aktuelltLead(article)).toBe("En Microsoftpartner sa nyligen till mig: ”CRM behöver man inte köpa längre.”");
    expect(aktuelltCardText(article)).toBe("En Microsoftpartner sa nyligen till mig: ”CRM behöver man inte köpa längre.” Det fick mig att fundera.");
  });

  it("tar bort en upprepad rubrik även när ingressen fortsätter i samma stycke", () => {
    const article = { title: "Behöver vi verkligen köpa CRM-system i framtiden?", description: "Behöver vi verkligen köpa CRM-system i framtiden? Microsofts nyheter ger ett intressant svar.", source_name: "Thomas Laine på LinkedIn" };
    expect(aktuelltCardText(article)).toBe("Microsofts nyheter ger ett intressant svar.");
  });

  it("sparar full text men skapar en separat kort beskrivning", () => {
    expect(quickPostDescription(powerBiText)).toBe("Miljoner på Power BI. Budgeten fortfarande i Excel.\n\nLite märkligt, eller hur?");
    expect(powerBiText.length).toBeGreaterThan(quickPostDescription(powerBiText).length);
  });

  it("tar bort avslutande kommentarsmetadata men behåller inlägg och vanliga hashtags", () => {
    expect(cleanLinkedInQuickText("Min text.\n\n#Dynamics365 #CRM | 13 comments on LinkedIn")).toBe("Min text.");
    expect(cleanLinkedInQuickText("Min text.\n\n#Dynamics365 #CRM | 13 kommentarer på LinkedIn")).toBe("Min text.");
    expect(cleanLinkedInQuickText("Min text.\n\n#Dynamics365 #CRM")).toBe("Min text.\n\n#Dynamics365 #CRM");
  });

  it("blandar inte ihop egna inlägg med Microsofts LinkedIn-analyser", () => {
    expect(isOwnLinkedInQuickPost({ title: "Microsoft Ignite", source_name: "LinkedIn / Microsoft Dynamics 365 Community" })).toBe(false);
    expect(isOwnLinkedInQuickPost({ title: "Min text", source_name: "Thomas Laine på LinkedIn" })).toBe(true);
  });
});
