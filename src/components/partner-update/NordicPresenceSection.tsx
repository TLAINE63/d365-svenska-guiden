import { useState, type Dispatch, type SetStateAction } from "react";
import { Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  ENGLISH_TEXT_FIELDS,
  ENGLISH_TEXT_MAX,
  NORDIC_COUNTRY_LABEL,
  NORDIC_OFFICE_COUNTRIES,
  sanitizeEnglishTexts,
  sanitizeNordicOffices,
  sanitizePublishChoice,
  type EnglishTextField,
  type NordicOfficeCountry,
} from "@/lib/partnerNordic";

/** What the partner states about the Nordic market in the profile link. */
export interface NordicPresenceValue {
  /** The partner's own answer; null until one of the options is chosen. */
  publish: boolean | null;
  /** Comma-separated cities per country, as typed. */
  offices: Record<NordicOfficeCountry, string>;
  english: Record<EnglishTextField, string>;
  /** English fields that still hold an unedited AI suggestion. */
  aiFields: EnglishTextField[];
}

export const EMPTY_NORDIC_PRESENCE: NordicPresenceValue = {
  publish: null,
  offices: { no: "", dk: "", fi: "" },
  english: { description: "", positioning_statement: "" },
  aiFields: [],
};

/** Form state from the partner's stored row. */
export function nordicPresenceFromStored(row: any): NordicPresenceValue {
  const offices = sanitizeNordicOffices(row?.nordic_offices);
  const english = sanitizeEnglishTexts(row?.content_i18n?.en);
  return {
    publish: sanitizePublishChoice(row?.publish_d365guide),
    offices: { no: offices.no.join(", "), dk: offices.dk.join(", "), fi: offices.fi.join(", ") },
    english: { description: english.description ?? "", positioning_statement: english.positioning_statement ?? "" },
    aiFields: english.ai_generated ?? [],
  };
}

/** The three fields the profile-link save expects. */
export function nordicPresenceSubmission(value: NordicPresenceValue) {
  return {
    publish_d365guide: value.publish,
    nordic_offices: sanitizeNordicOffices(value.offices),
    english_texts: sanitizeEnglishTexts({ ...value.english, ai_generated: value.aiFields }),
  };
}

const ENGLISH_LABEL: Record<EnglishTextField, string> = {
  description: "Beskrivning av företaget på engelska",
  positioning_statement: "Positionering på engelska",
};

interface Props {
  token: string | undefined;
  value: NordicPresenceValue;
  onChange: Dispatch<SetStateAction<NordicPresenceValue>>;
  /** The Swedish texts the suggestion is made from. */
  swedish: Record<EnglishTextField, string>;
}

export function NordicPresenceSection({ token, value, onChange, swedish }: Props) {
  const [suggesting, setSuggesting] = useState(false);

  /** Suggests English for empty fields only; text the partner has written is never replaced. */
  const suggest = async () => {
    const texts: Partial<Record<EnglishTextField, string>> = {};
    for (const field of ENGLISH_TEXT_FIELDS) {
      const source = (swedish[field] || "").trim().slice(0, ENGLISH_TEXT_MAX[field]);
      if (source && !value.english[field].trim()) texts[field] = source;
    }
    if (!Object.keys(texts).length) {
      toast.info("Inget att föreslå", {
        description: "Fyll i den svenska texten först, eller töm det engelska fältet om ni vill ha ett nytt förslag.",
      });
      return;
    }
    setSuggesting(true);
    try {
      const { data, error } = await supabase.functions.invoke("translate-partner-text", {
        body: { inviteToken: token, texts },
      });
      if (error) throw error;
      const english = ((data as any)?.english || {}) as Partial<Record<EnglishTextField, string>>;
      const filled = ENGLISH_TEXT_FIELDS.filter((f) => texts[f] && typeof english[f] === "string" && english[f]);
      if (!filled.length) throw new Error("empty");
      // Applied to the current state, so anything typed while the request ran is kept.
      onChange((prev) => {
        const apply = filled.filter((f) => !prev.english[f].trim());
        return {
          ...prev,
          english: { ...prev.english, ...Object.fromEntries(apply.map((f) => [f, english[f] as string])) },
          aiFields: Array.from(new Set([...prev.aiFields, ...apply])),
        };
      });
      toast.success("Engelskt förslag inlagt", { description: "Granska texten och justera den innan ni sparar." });
    } catch {
      toast.error("Kunde inte skapa ett engelskt förslag", { description: "Försök igen om en stund eller skriv texten själva." });
    } finally {
      setSuggesting(false);
    }
  };

  return (
    <div className="space-y-6" data-testid="nordic-presence">
      <fieldset className="space-y-3">
        <legend className="text-sm font-medium leading-none">Kontor i övriga Norden</legend>
        <p className="text-sm text-muted-foreground">
          Ange orter per land, separerade med kommatecken. Lämna tomt där ni saknar kontor.
        </p>
        <div className="grid gap-4 sm:grid-cols-3">
          {NORDIC_OFFICE_COUNTRIES.map((country) => (
            <div key={country} className="space-y-2">
              <Label htmlFor={`nordic_office_${country}`}>{NORDIC_COUNTRY_LABEL[country]}</Label>
              <Input
                id={`nordic_office_${country}`}
                value={value.offices[country]}
                placeholder={country === "no" ? "t.ex. Oslo, Bergen" : country === "dk" ? "t.ex. Köpenhamn, Århus" : "t.ex. Helsingfors"}
                onChange={(e) => onChange({ ...value, offices: { ...value.offices, [country]: e.target.value } })}
              />
            </div>
          ))}
        </div>
      </fieldset>

      <div className="rounded-lg border border-border bg-muted/30 p-4 space-y-4">
        <fieldset className="space-y-3">
          <legend className="text-sm font-medium leading-none">Vill ni även synas på d365guide.com?</legend>
          <p className="text-sm text-muted-foreground">
            d365guide.com är vår engelskspråkiga guide för köpare i Norden. Uppgifterna ni lämnar här används även där, så ni
            behöver inte fylla i dem två gånger.
          </p>
          <div className="flex flex-wrap gap-4">
            {([[true, "Ja"], [false, "Nej"]] as const).map(([choice, label]) => (
              <label key={label} className="flex min-h-11 cursor-pointer items-center gap-2 rounded-md border border-border bg-background px-4 text-sm">
                <input
                  type="radio"
                  name="publish_d365guide"
                  className="h-4 w-4 accent-primary"
                  checked={value.publish === choice}
                  onChange={() => onChange({ ...value, publish: choice })}
                />
                {label}
              </label>
            ))}
          </div>
        </fieldset>

        {value.publish === true && (
          <div className="space-y-4 border-t border-border pt-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1">
                <p className="text-sm font-medium">Texter på engelska</p>
                <p className="max-w-prose text-sm text-muted-foreground">
                  Skriv era egna engelska texter eller låt AI föreslå en översättning av de svenska. Lämnar ni fälten tomma
                  översätts de svenska texterna automatiskt.
                </p>
              </div>
              <Button type="button" variant="outline" size="sm" onClick={suggest} disabled={suggesting}>
                {suggesting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Sparkles className="mr-2 h-4 w-4" />}
                Föreslå engelsk text med AI
              </Button>
            </div>
            {ENGLISH_TEXT_FIELDS.map((field) => (
              <div key={field} className="space-y-2">
                <Label htmlFor={`english_${field}`}>{ENGLISH_LABEL[field]}</Label>
                <Textarea
                  id={`english_${field}`}
                  lang="en"
                  rows={field === "description" ? 5 : 3}
                  maxLength={ENGLISH_TEXT_MAX[field]}
                  value={value.english[field]}
                  onChange={(e) =>
                    onChange({
                      ...value,
                      english: { ...value.english, [field]: e.target.value },
                      // An edited text is the partner's own, no longer an AI suggestion.
                      aiFields: value.aiFields.filter((f) => f !== field),
                    })
                  }
                />
                {value.aiFields.includes(field) && (
                  <p className="text-xs text-muted-foreground">Förslaget är skapat med AI. Granska texten innan ni sparar.</p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
